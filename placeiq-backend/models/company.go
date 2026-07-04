package models

import (
	"time"

	"github.com/google/uuid"
)

// Company represents a recruiting company in the system.
type Company struct {
	ID            uuid.UUID `json:"id"`
	Name          string    `json:"name"`
	Type          string    `json:"type"` // 'product', 'service', 'startup', 'unknown'
	Location      string    `json:"location"`
	Website       string    `json:"website"`
	AvgSalaryLPA  float64   `json:"avg_salary_lpa"`
	PlacementRate float64   `json:"placement_rate"`
	CreatedAt     time.Time `json:"created_at"`
}

// CompanyHistory aggregates placement data for a single company.
type CompanyHistory struct {
	Company             Company             `json:"company"`
	PlacementStats      PlacementStats      `json:"placement_stats"`
	CommonQuestions     []Question          `json:"common_questions"`
	SalaryDistribution  SalaryDistribution  `json:"salary_distribution"`
}

// PlacementStats summarises placement performance for a company.
type PlacementStats struct {
	TotalReports  int     `json:"total_reports"`
	OfferRate     float64 `json:"offer_rate"`     // percentage 0-100
	AvgSalary     float64 `json:"avg_salary"`     // LPA
	AvgCGPACutoff float64 `json:"avg_cgpa_cutoff"`
	NumRounds     int     `json:"num_rounds"`
}

// SalaryDistribution holds statistical salary info for a company.
type SalaryDistribution struct {
	Min    float64 `json:"min"`
	Max    float64 `json:"max"`
	Median float64 `json:"median"`
	Mean   float64 `json:"mean"`
}

// Question is a single interview question linked to a company.
type Question struct {
	ID           uuid.UUID `json:"id"`
	CompanyID    uuid.UUID `json:"company_id"`
	RoundType    string    `json:"round_type"`
	Topic        string    `json:"topic"`
	Difficulty   int       `json:"difficulty"` // 1-5
	QuestionText string    `json:"question_text"`
	Upvotes      int       `json:"upvotes"`
}
