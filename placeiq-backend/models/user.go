package models

import (
	"time"

	"github.com/google/uuid"
)

// User represents a registered student.
type User struct {
	ID         uuid.UUID `json:"id"`
	Email      string    `json:"email"`
	College    string    `json:"college"`
	Department string    `json:"department,omitempty"`
	CGPA       float64   `json:"cgpa,omitempty"`
	BatchYear  int       `json:"batch_year"`
	CreatedAt  time.Time `json:"created_at"`
}

// RegisterRequest is the payload for POST /api/auth/register.
type RegisterRequest struct {
	Email      string  `json:"email"`
	Password   string  `json:"password"`
	College    string  `json:"college"`
	Department string  `json:"department"`
	CGPA       float64 `json:"cgpa"`
	BatchYear  int     `json:"batch_year"`
}

// LoginRequest is the payload for POST /api/auth/login.
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// AuthResponse is returned after a successful login.
type AuthResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	ExpiresIn    int    `json:"expires_in"` // seconds
	User         User   `json:"user"`
}
