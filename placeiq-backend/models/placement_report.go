package models

import (
	"time"

	"github.com/google/uuid"
)

// PlacementReport is an anonymous crowdsourced placement experience.
type PlacementReport struct {
	ID          uuid.UUID `json:"id"`
	CompanyID   uuid.UUID `json:"company_id"`
	College     string    `json:"college"`
	BatchYear   int       `json:"batch_year"`
	Department  string    `json:"department"`
	VisitMonth  int       `json:"visit_month"`
	VisitYear   int       `json:"visit_year"`
	SalaryLPA   float64   `json:"salary_lpa"`
	JobRole     string    `json:"job_role"`
	CGPAStudent float64   `json:"cgpa_student"`
	NumRounds   int       `json:"num_rounds"`
	Result      string    `json:"result"` // 'offered', 'rejected', 'waitlisted'
	CreatedAt   time.Time `json:"created_at"`
}

// SubmitReportRequest is the payload for POST /api/reports/submit.
type SubmitReportRequest struct {
	CompanyName   string       `json:"company_name"`
	VisitMonth    int          `json:"visit_month"`
	VisitYear     int          `json:"visit_year"`
	SalaryLPA     float64      `json:"salary_lpa"`
	JobRole       string       `json:"job_role"`
	CGPAStudent   float64      `json:"cgpa_student"`
	NumRounds     int          `json:"num_rounds"`
	Result        string       `json:"result"`
	RoundsDetails []RoundDetail `json:"rounds_details"`
}

// RoundDetail describes a single interview round within a report.
type RoundDetail struct {
	RoundType       string   `json:"round_type"`
	DifficultyLevel int      `json:"difficulty_level"`
	Questions       []string `json:"questions"`
}
