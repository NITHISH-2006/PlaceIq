package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"placeiq-backend/models"
)

// ListCompaniesHandler handles GET /api/companies
// Supports optional ?search= query parameter for full-text search.
func ListCompaniesHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		search := r.URL.Query().Get("search")

		var rows pgx.Rows
		var err error

		if search != "" {
			rows, err = db.Query(r.Context(), `
				SELECT id, name, COALESCE(type,''), COALESCE(location,''),
				       COALESCE(website,''), COALESCE(avg_salary_lpa,0),
				       COALESCE(placement_rate,0), created_at
				FROM companies
				WHERE to_tsvector('english', name) @@ plainto_tsquery('english', $1)
				ORDER BY avg_salary_lpa DESC NULLS LAST
				LIMIT 50
			`, search)
		} else {
			rows, err = db.Query(r.Context(), `
				SELECT id, name, COALESCE(type,''), COALESCE(location,''),
				       COALESCE(website,''), COALESCE(avg_salary_lpa,0),
				       COALESCE(placement_rate,0), created_at
				FROM companies
				ORDER BY avg_salary_lpa DESC NULLS LAST
				LIMIT 100
			`)
		}

		if err != nil {
			writeError(w, "failed to query companies", http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		companies := make([]models.Company, 0)
		for rows.Next() {
			var c models.Company
			if err := rows.Scan(&c.ID, &c.Name, &c.Type, &c.Location,
				&c.Website, &c.AvgSalaryLPA, &c.PlacementRate, &c.CreatedAt); err != nil {
				writeError(w, "failed to read companies", http.StatusInternalServerError)
				return
			}
			companies = append(companies, c)
		}
		if err := rows.Err(); err != nil {
			writeError(w, "database error", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(companies)
	}
}

// GetCompanyHandler handles GET /api/companies/{id}
func GetCompanyHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")

		var c models.Company
		err := db.QueryRow(r.Context(), `
			SELECT id, name, COALESCE(type,''), COALESCE(location,''),
			       COALESCE(website,''), COALESCE(avg_salary_lpa,0),
			       COALESCE(placement_rate,0), created_at
			FROM companies WHERE id = $1
		`, id).Scan(&c.ID, &c.Name, &c.Type, &c.Location,
			&c.Website, &c.AvgSalaryLPA, &c.PlacementRate, &c.CreatedAt)

		if err != nil {
			writeError(w, "company not found", http.StatusNotFound)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(c)
	}
}

// GetCompanyHistoryHandler handles GET /api/companies/{id}/history
func GetCompanyHistoryHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")

		var c models.Company
		err := db.QueryRow(r.Context(), `
			SELECT id, name, COALESCE(type,''), COALESCE(location,''),
			       COALESCE(website,''), COALESCE(avg_salary_lpa,0),
			       COALESCE(placement_rate,0), created_at
			FROM companies WHERE id = $1
		`, id).Scan(&c.ID, &c.Name, &c.Type, &c.Location,
			&c.Website, &c.AvgSalaryLPA, &c.PlacementRate, &c.CreatedAt)
		if err != nil {
			writeError(w, "company not found", http.StatusNotFound)
			return
		}

		// Placement stats
		var stats models.PlacementStats
		db.QueryRow(r.Context(), `
			SELECT
				COUNT(*),
				COALESCE(ROUND(
					CAST(COUNT(CASE WHEN result = 'offered' THEN 1 END) AS NUMERIC)
					/ NULLIF(COUNT(*), 0) * 100, 2
				), 0),
				COALESCE(ROUND(AVG(salary_lpa)::NUMERIC, 2), 0),
				COALESCE(ROUND(AVG(cgpa_student)::NUMERIC, 2), 0),
				COALESCE(ROUND(AVG(num_rounds)::NUMERIC, 0), 0)
			FROM placement_reports
			WHERE company_id = $1
		`, id).Scan(
			&stats.TotalReports, &stats.OfferRate,
			&stats.AvgSalary, &stats.AvgCGPACutoff, &stats.NumRounds,
		)

		// Salary distribution
		var dist models.SalaryDistribution
		db.QueryRow(r.Context(), `
			SELECT
				COALESCE(MIN(salary_lpa),0),
				COALESCE(MAX(salary_lpa),0),
				COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary_lpa), 0),
				COALESCE(AVG(salary_lpa),0)
			FROM placement_reports
			WHERE company_id = $1 AND salary_lpa > 0
		`, id).Scan(&dist.Min, &dist.Max, &dist.Median, &dist.Mean)

		// Top questions
		questions := make([]models.Question, 0)
		qRows, qErr := db.Query(r.Context(), `
			SELECT id, company_id, COALESCE(round_type,''), COALESCE(topic,''),
			       COALESCE(difficulty,1), COALESCE(question_text,''), upvotes
			FROM questions
			WHERE company_id = $1
			ORDER BY upvotes DESC, difficulty DESC
			LIMIT 10
		`, id)
		if qErr == nil {
			defer qRows.Close()
			for qRows.Next() {
				var q models.Question
				qRows.Scan(&q.ID, &q.CompanyID, &q.RoundType, &q.Topic,
					&q.Difficulty, &q.QuestionText, &q.Upvotes)
				questions = append(questions, q)
			}
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(models.CompanyHistory{
			Company:            c,
			PlacementStats:     stats,
			CommonQuestions:    questions,
			SalaryDistribution: dist,
		})
	}
}
