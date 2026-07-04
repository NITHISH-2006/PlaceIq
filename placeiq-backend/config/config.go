package config

import "os"

// Config holds all application configuration loaded from environment variables.
type Config struct {
	DatabaseURL  string
	JWTSecret    string
	GroqAPIKey   string
	GeminiAPIKey string
	Environment  string
	Port         string
}

// LoadConfig reads environment variables and returns a populated Config struct.
// Call this after godotenv.Load() in main.go.
func LoadConfig() *Config {
	return &Config{
		DatabaseURL:  os.Getenv("DATABASE_URL"),
		JWTSecret:    os.Getenv("JWT_SECRET"),
		GroqAPIKey:   os.Getenv("GROQ_API_KEY"),
		GeminiAPIKey: os.Getenv("GEMINI_API_KEY"),
		Environment:  os.Getenv("ENVIRONMENT"),
		Port:         os.Getenv("PORT"),
	}
}
