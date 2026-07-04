package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
	"placeiq-backend/models"
)

// RegisterHandler handles POST /api/auth/register.
// It validates input, hashes the password with bcrypt, and inserts a new user row.
func RegisterHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req models.RegisterRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		// Validate required fields
		if req.Email == "" || req.Password == "" || req.College == "" || req.BatchYear == 0 {
			writeError(w, "email, password, college, and batch_year are required", http.StatusBadRequest)
			return
		}

		if len(req.Password) < 8 {
			writeError(w, "password must be at least 8 characters", http.StatusBadRequest)
			return
		}

		// Hash the password
		hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		if err != nil {
			log.Printf("bcrypt error: %v", err)
			writeError(w, "internal server error", http.StatusInternalServerError)
			return
		}

		var userID string
		err = db.QueryRow(r.Context(), `
			INSERT INTO users (email, password_hash, college, department, cgpa, batch_year)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id
		`, req.Email, string(hash), req.College, req.Department, req.CGPA, req.BatchYear).Scan(&userID)

		if err != nil {
			// Likely a unique-constraint violation on email
			writeError(w, "email already registered", http.StatusConflict)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(map[string]string{
			"message": "registered successfully",
			"user_id": userID,
		})
	}
}

// LoginHandler handles POST /api/auth/login.
// It verifies credentials and returns JWT access + refresh tokens.
func LoginHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req models.LoginRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		if req.Email == "" || req.Password == "" {
			writeError(w, "email and password are required", http.StatusBadRequest)
			return
		}

		var (
			userID       string
			email        string
			passwordHash string
			college      string
			department   string
			cgpa         float64
			batchYear    int
		)

		err := db.QueryRow(r.Context(), `
			SELECT id, email, password_hash, college, COALESCE(department,''), COALESCE(cgpa,0), batch_year
			FROM users WHERE email = $1
		`, req.Email).Scan(&userID, &email, &passwordHash, &college, &department, &cgpa, &batchYear)

		if err != nil {
			// Don't reveal whether the email exists
			writeError(w, "invalid credentials", http.StatusUnauthorized)
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(req.Password)); err != nil {
			writeError(w, "invalid credentials", http.StatusUnauthorized)
			return
		}

		accessToken, refreshToken, expiresIn, err := generateTokens(userID, jwtSecret())
		if err != nil {
			log.Printf("token generation error: %v", err)
			writeError(w, "internal server error", http.StatusInternalServerError)
			return
		}

		resp := models.AuthResponse{
			AccessToken:  accessToken,
			RefreshToken: refreshToken,
			ExpiresIn:    expiresIn,
			User: models.User{
				Email:      email,
				College:    college,
				Department: department,
				CGPA:       cgpa,
				BatchYear:  batchYear,
			},
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}
}

// RefreshTokenHandler handles POST /api/auth/refresh.
// Accepts {"refresh_token": "..."} and returns a new access token.
func RefreshTokenHandler(_ *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var body map[string]string
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		refreshToken := body["refresh_token"]
		if refreshToken == "" {
			writeError(w, "refresh_token is required", http.StatusBadRequest)
			return
		}

		claims := &jwt.RegisteredClaims{}
		_, err := jwt.ParseWithClaims(refreshToken, claims, func(t *jwt.Token) (interface{}, error) {
			return []byte(jwtSecret()), nil
		})

		if err != nil {
			writeError(w, "invalid or expired refresh token", http.StatusUnauthorized)
			return
		}

		// Issue a fresh access token only (refresh token stays the same)
		accessToken, _, expiresIn, err := generateTokens(claims.Subject, jwtSecret())
		if err != nil {
			writeError(w, "internal server error", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"access_token": accessToken,
			"expires_in":   expiresIn,
		})
	}
}

// ─── helpers ────────────────────────────────────────────────────────────────

// jwtSecret reads the JWT_SECRET env var at call-time so it's always current.
func jwtSecret() string {
	s := os.Getenv("JWT_SECRET")
	if s == "" {
		return "changeme-in-production-please"
	}
	return s
}

// generateTokens produces a short-lived access token (15 min) and a
// long-lived refresh token (7 days), both signed with HS256.
func generateTokens(userID, secret string) (accessToken, refreshToken string, expiresIn int, err error) {
	// Access token – 15 minutes
	access := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
		Subject:   userID,
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(15 * time.Minute)),
		IssuedAt:  jwt.NewNumericDate(time.Now()),
	})
	accessToken, err = access.SignedString([]byte(secret))
	if err != nil {
		return
	}

	// Refresh token – 7 days
	refresh := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
		Subject:   userID,
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(7 * 24 * time.Hour)),
		IssuedAt:  jwt.NewNumericDate(time.Now()),
	})
	refreshToken, err = refresh.SignedString([]byte(secret))
	expiresIn = 900 // 15 * 60 seconds
	return
}

// writeError writes a JSON error response with the given status code.
func writeError(w http.ResponseWriter, msg string, status int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(models.ErrorResponse{Error: msg})
}
