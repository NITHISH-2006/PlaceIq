package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
	"github.com/joho/godotenv"

	"placeiq-backend/config"
	"placeiq-backend/db"
	"placeiq-backend/handlers"
	mw "placeiq-backend/middleware"
)

func main() {
	// Load .env file (ignore error in production where env vars are injected)
	if err := godotenv.Load(); err != nil {
		log.Println("⚠  No .env file found, reading from environment")
	}

	cfg := config.LoadConfig()

	// ── Database ────────────────────────────────────────────────────────────
	pool, err := db.Connect(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("❌ Database connection failed: %v", err)
	}
	defer pool.Close()

	// Verify connectivity
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("❌ Database ping failed: %v", err)
	}
	log.Println("✅ Database connected")

	// ── Router ──────────────────────────────────────────────────────────────
	r := chi.NewRouter()

	// Built-in Chi middleware
	r.Use(chimw.RequestID)
	r.Use(chimw.Recoverer)
	r.Use(chimw.Timeout(30 * time.Second))

	// Custom middleware (order matters: CORS → Logger)
	r.Use(mw.CORSMiddleware)
	r.Use(mw.Logger)

	// ── Health check (no auth required) ─────────────────────────────────────
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `{"status":"ok","service":"placeiq-backend"}`)
	})

	// ── Public auth routes ───────────────────────────────────────────────────
	r.Post("/api/auth/register", handlers.RegisterHandler(pool))
	r.Post("/api/auth/login", handlers.LoginHandler(pool))
	r.Post("/api/auth/refresh", handlers.RefreshTokenHandler(pool))

	// ── Protected routes ─────────────────────────────────────────────────────
	r.Group(func(r chi.Router) {
		// All routes inside this group require a valid JWT
		r.Use(mw.JWTMiddleware(cfg.JWTSecret))

		// Companies
		r.Get("/api/companies", handlers.ListCompaniesHandler(pool))
		r.Get("/api/companies/{id}", handlers.GetCompanyHandler(pool))
		r.Get("/api/companies/{id}/history", handlers.GetCompanyHistoryHandler(pool))

		// Placement reports (anonymous submission)
		r.Post("/api/reports/submit", handlers.SubmitReportHandler(pool))
		r.Get("/api/reports/{id}", handlers.GetReportHandler(pool))

		// AI mock interviews (Groq)
		r.Post("/api/interview/start", handlers.StartInterviewHandler(pool))
		r.Post("/api/interview/{id}/submit-answer", handlers.SubmitAnswerHandler(pool))

		// Analytics & dashboard
		r.Get("/api/analytics/dashboard", handlers.GetDashboardHandler(pool))
		r.Get("/api/analytics/company/{id}", handlers.GetCompanyAnalyticsHandler(pool))

		// Prep plans (Gemini)
		r.Post("/api/prep-plan/generate", handlers.GeneratePrepPlanHandler(pool))
		r.Get("/api/prep-plan", handlers.GetPrepPlanHandler(pool))
	})

	// ── Server with graceful shutdown ────────────────────────────────────────
	port := cfg.Port
	if port == "" {
		port = "8000"
	}

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Start in a goroutine so we can listen for SIGINT/SIGTERM
	go func() {
		log.Printf("🚀 PlaceIQ backend listening on :%s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("🛑 Shutting down server...")
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("Shutdown error: %v", err)
	}
	log.Println("✅ Server stopped cleanly")
}
