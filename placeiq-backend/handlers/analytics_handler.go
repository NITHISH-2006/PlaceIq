package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	mw "placeiq-backend/middleware"
)

// GetDashboardHandler handles GET /api/analytics/dashboard
// Returns personalised stats for the logged-in user's college and batch year.
func GetDashboardHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, _ := r.Context().Value(mw.ContextUserID).(string)

		// Fetch the user's college and batch year for scoped stats
		var college string
		var batchYear int
		db.QueryRow(r.Context(), `
			SELECT college, batch_year FROM users WHERE id = $1
		`, userID).Scan(&college, &batchYear)

		// ── Total unique companies that visited ───────────────────────────
		var companiesVisited int
		db.QueryRow(r.Context(), `
			SELECT COUNT(DISTINCT company_id)
			FROM placement_reports
			WHERE college = $1
		`, college).Scan(&companiesVisited)

		// ── Average salary for the user's college ─────────────────────────
		var avgSalary float64
		db.QueryRow(r.Context(), `
			SELECT COALESCE(ROUND(AVG(salary_lpa)::NUMERIC, 2), 0)
			FROM placement_reports
			WHERE college = $1 AND salary_lpa > 0
		`, college).Scan(&avgSalary)

		// ── Number of mock interviews by this user ────────────────────────
		var mockInterviews int
		db.QueryRow(r.Context(), `
			SELECT COUNT(*) FROM interview_sessions WHERE user_id = $1
		`, userID).Scan(&mockInterviews)

		// ── Prep plan completion ───────────────────────────────────────────
		var prepProgress int
		db.QueryRow(r.Context(), `
			SELECT COALESCE(completion_percentage, 0)
			FROM prep_plans WHERE user_id = $1
			ORDER BY created_at DESC LIMIT 1
		`, userID).Scan(&prepProgress)

		// ── Recent companies (top 5 by avg salary) ────────────────────────
		type CompanySnippet struct {
			Name   string  `json:"name"`
			Salary float64 `json:"salary"`
		}
		recentCompanies := make([]CompanySnippet, 0)
		rcRows, err := db.Query(r.Context(), `
			SELECT c.name, COALESCE(ROUND(AVG(pr.salary_lpa)::NUMERIC,2),0)
			FROM placement_reports pr
			JOIN companies c ON c.id = pr.company_id
			WHERE pr.college = $1
			GROUP BY c.name
			ORDER BY AVG(pr.salary_lpa) DESC NULLS LAST
			LIMIT 5
		`, college)
		if err == nil {
			defer rcRows.Close()
			for rcRows.Next() {
				var s CompanySnippet
				rcRows.Scan(&s.Name, &s.Salary)
				recentCompanies = append(recentCompanies, s)
			}
		}

		// ── Top target companies (highest placement rate) ─────────────────
		type TargetCompany struct {
			Name          string  `json:"name"`
			PlacementRate float64 `json:"placement_rate"`
		}
		targetCompanies := make([]TargetCompany, 0)
		tcRows, err2 := db.Query(r.Context(), `
			SELECT name, COALESCE(placement_rate, 0)
			FROM companies
			ORDER BY placement_rate DESC NULLS LAST
			LIMIT 5
		`)
		if err2 == nil {
			defer tcRows.Close()
			for tcRows.Next() {
				var t TargetCompany
				tcRows.Scan(&t.Name, &t.PlacementRate)
				targetCompanies = append(targetCompanies, t)
			}
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"companies_visited":  companiesVisited,
			"avg_salary":         avgSalary,
			"mock_interviews":    mockInterviews,
			"prep_progress":      prepProgress,
			"recent_companies":   recentCompanies,
			"target_companies":   targetCompanies,
		})
	}
}

// GetCompanyAnalyticsHandler handles GET /api/analytics/company/{id}
// Returns detailed analytics for a single company across all colleges.
func GetCompanyAnalyticsHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		companyID := chi.URLParam(r, "id")

		// Salary by year
		type YearlyStat struct {
			Year      int     `json:"year"`
			AvgSalary float64 `json:"avg_salary"`
			Count     int     `json:"count"`
		}
		yearlyStats := make([]YearlyStat, 0)
		rows, err := db.Query(r.Context(), `
			SELECT visit_year, ROUND(AVG(salary_lpa)::NUMERIC,2), COUNT(*)
			FROM placement_reports
			WHERE company_id = $1 AND visit_year IS NOT NULL
			GROUP BY visit_year
			ORDER BY visit_year DESC
			LIMIT 5
		`, companyID)
		if err == nil {
			defer rows.Close()
			for rows.Next() {
				var ys YearlyStat
				rows.Scan(&ys.Year, &ys.AvgSalary, &ys.Count)
				yearlyStats = append(yearlyStats, ys)
			}
		}

		// Department breakdown
		type DeptStat struct {
			Department string  `json:"department"`
			Count      int     `json:"count"`
			OfferRate  float64 `json:"offer_rate"`
		}
		deptStats := make([]DeptStat, 0)
		dRows, dErr := db.Query(r.Context(), `
			SELECT COALESCE(department,'Unknown'),
			       COUNT(*),
			       ROUND(
			           COUNT(CASE WHEN result='offered' THEN 1 END)::NUMERIC
			           / NULLIF(COUNT(*),0) * 100, 1
			       )
			FROM placement_reports
			WHERE company_id = $1
			GROUP BY department
			ORDER BY COUNT(*) DESC
		`, companyID)
		if dErr == nil {
			defer dRows.Close()
			for dRows.Next() {
				var ds DeptStat
				dRows.Scan(&ds.Department, &ds.Count, &ds.OfferRate)
				deptStats = append(deptStats, ds)
			}
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"yearly_stats": yearlyStats,
			"dept_stats":   deptStats,
		})
	}
}
