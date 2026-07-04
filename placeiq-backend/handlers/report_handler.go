package handlers

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	mw "placeiq-backend/middleware"
	"placeiq-backend/models"
)

// SubmitReportHandler handles POST /api/reports/submit.
// Reports are stored anonymously — no user_id is stored in the reports table.
func SubmitReportHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req models.SubmitReportRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		if req.CompanyName == "" || req.Result == "" {
			writeError(w, "company_name and result are required", http.StatusBadRequest)
			return
		}

		// ── Look up or create the company ─────────────────────────────────
		var companyID uuid.UUID
		err := db.QueryRow(r.Context(), `
			SELECT id FROM companies WHERE name = $1
		`, req.CompanyName).Scan(&companyID)

		if err != nil {
			// Company doesn't exist yet — create a skeleton entry
			companyID = uuid.New()
			_, insertErr := db.Exec(r.Context(), `
				INSERT INTO companies (id, name, type, location, website)
				VALUES ($1, $2, 'unknown', '', '')
				ON CONFLICT (name) DO NOTHING
			`, companyID, req.CompanyName)
			if insertErr != nil {
				// Race condition: another request created it — re-fetch
				db.QueryRow(r.Context(), `SELECT id FROM companies WHERE name = $1`, req.CompanyName).Scan(&companyID)
			}
		}

		// ── Build a dedup hash ─────────────────────────────────────────────
		// Hash is based on: user-agent + company + month/year of visit
		// This prevents the exact same person submitting the same report twice.
		hashInput := fmt.Sprintf("%s|%s|%d-%d",
			r.Header.Get("User-Agent"), req.CompanyName, req.VisitMonth, req.VisitYear)
		h := sha256.Sum256([]byte(hashInput))
		submissionHash := hex.EncodeToString(h[:])

		// ── Fetch user college/batch from JWT context ──────────────────────
		userID, _ := r.Context().Value(mw.ContextUserID).(string)
		var userCollege string
		var userBatch int
		db.QueryRow(r.Context(), `
			SELECT college, batch_year FROM users WHERE id = $1
		`, userID).Scan(&userCollege, &userBatch)

		// ── Insert the report ─────────────────────────────────────────────
		var reportID uuid.UUID
		err = db.QueryRow(r.Context(), `
			INSERT INTO placement_reports (
				company_id, college, batch_year, department,
				visit_month, visit_year,
				salary_lpa, job_role, cgpa_student, num_rounds, result, submission_hash
			) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
			RETURNING id
		`, companyID, userCollege, userBatch, "",
			req.VisitMonth, req.VisitYear,
			req.SalaryLPA, req.JobRole, req.CGPAStudent,
			req.NumRounds, req.Result, submissionHash).Scan(&reportID)

		if err != nil {
			writeError(w, "duplicate submission or database error", http.StatusConflict)
			return
		}

		// ── Persist individual interview questions ────────────────────────
		for _, round := range req.RoundsDetails {
			for _, qText := range round.Questions {
				if qText == "" {
					continue
				}
				db.Exec(r.Context(), `
					INSERT INTO questions (company_id, round_type, topic, question_text, difficulty)
					VALUES ($1, $2, '', $3, $4)
				`, companyID, round.RoundType, qText, round.DifficultyLevel)
			}
		}

		// ── Update the company's rolling avg salary ───────────────────────
		db.Exec(r.Context(), `
			UPDATE companies
			SET avg_salary_lpa = (
				SELECT ROUND(AVG(salary_lpa)::NUMERIC, 2)
				FROM placement_reports
				WHERE company_id = $1 AND salary_lpa > 0
			),
			updated_at = $2
			WHERE id = $1
		`, companyID, time.Now())

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"message":   "report submitted successfully",
			"report_id": reportID,
		})
	}
}

// GetReportHandler handles GET /api/reports/{id}
func GetReportHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")

		var report models.PlacementReport
		err := db.QueryRow(r.Context(), `
			SELECT id, company_id, college, batch_year,
			       COALESCE(department,''), COALESCE(visit_month,0), COALESCE(visit_year,0),
			       COALESCE(salary_lpa,0), COALESCE(job_role,''),
			       COALESCE(cgpa_student,0), COALESCE(num_rounds,0), result, created_at
			FROM placement_reports WHERE id = $1
		`, id).Scan(
			&report.ID, &report.CompanyID, &report.College, &report.BatchYear,
			&report.Department, &report.VisitMonth, &report.VisitYear,
			&report.SalaryLPA, &report.JobRole,
			&report.CGPAStudent, &report.NumRounds, &report.Result, &report.CreatedAt,
		)

		if err != nil {
			writeError(w, "report not found", http.StatusNotFound)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(report)
	}
}
