package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"regexp"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	mw "placeiq-backend/middleware"
)

// GeneratePrepPlanHandler handles POST /api/prep-plan/generate
// Uses Gemini Flash 2.0 to build a week-by-week preparation roadmap.
func GeneratePrepPlanHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			TargetCompany string   `json:"target_company"`
			PrepWeeks     int      `json:"prep_weeks"`
			DailyHours    int      `json:"daily_hours"`
			CurrentSkills []string `json:"current_skills"`
			FocusAreas    []string `json:"focus_areas"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		if req.TargetCompany == "" || req.PrepWeeks == 0 {
			writeError(w, "target_company and prep_weeks are required", http.StatusBadRequest)
			return
		}

		userID, _ := r.Context().Value(mw.ContextUserID).(string)

		// Fetch user profile for personalisation
		var college, department string
		var cgpa float64
		db.QueryRow(r.Context(), `
			SELECT college, COALESCE(department,''), COALESCE(cgpa,0)
			FROM users WHERE id = $1
		`, userID).Scan(&college, &department, &cgpa)

		// Resolve company ID (optional)
		var companyIDPtr *uuid.UUID
		var companyID uuid.UUID
		if err := db.QueryRow(r.Context(), `
			SELECT id FROM companies WHERE name = $1
		`, req.TargetCompany).Scan(&companyID); err == nil {
			companyIDPtr = &companyID
		}

		// Build Gemini prompt
		prompt := buildPrepPlanPrompt(req.TargetCompany, college, department, cgpa,
			req.PrepWeeks, req.DailyHours, req.CurrentSkills, req.FocusAreas)

		planJSON, err := callGeminiAPI(prompt)
		if err != nil {
			log.Printf("Gemini error: %v", err)
			// Fall back to a minimal static plan
			planJSON = `{"weeks":[{"week":1,"theme":"Foundations","topics":["Arrays","Strings"],"milestone":"Solve 20 easy problems","success_criteria":"Complete all LeetCode easy arrays"}]}`
		}

		// Persist the plan
		var planID uuid.UUID
		focusAreas := req.FocusAreas
		if len(focusAreas) == 0 {
			focusAreas = []string{"DSA", "System Design", "Behavioral"}
		}

		var rawPlan json.RawMessage = json.RawMessage(planJSON)
		err = db.QueryRow(r.Context(), `
			INSERT INTO prep_plans (user_id, target_company_id, prep_weeks, daily_hours, focus_areas, milestones)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id
		`, userID, companyIDPtr, req.PrepWeeks, req.DailyHours, focusAreas, rawPlan).Scan(&planID)

		if err != nil {
			log.Printf("prep plan insert error: %v", err)
			writeError(w, "failed to save prep plan", http.StatusInternalServerError)
			return
		}

		// Return the parsed plan
		var planData interface{}
		json.Unmarshal([]byte(planJSON), &planData)

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"plan_id": planID,
			"plan":    planData,
		})
	}
}

// GetPrepPlanHandler handles GET /api/prep-plan
// Returns the most recent prep plan for the authenticated user.
func GetPrepPlanHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, _ := r.Context().Value(mw.ContextUserID).(string)

		var planID uuid.UUID
		var prepWeeks, dailyHours, completionPct int
		var focusAreas []string
		var milestones json.RawMessage

		err := db.QueryRow(r.Context(), `
			SELECT id, prep_weeks, daily_hours, focus_areas, milestones, completion_percentage
			FROM prep_plans
			WHERE user_id = $1
			ORDER BY created_at DESC
			LIMIT 1
		`, userID).Scan(&planID, &prepWeeks, &dailyHours, &focusAreas, &milestones, &completionPct)

		if err != nil {
			writeError(w, "no prep plan found", http.StatusNotFound)
			return
		}

		var planData interface{}
		json.Unmarshal(milestones, &planData)

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"plan_id":               planID,
			"prep_weeks":            prepWeeks,
			"daily_hours":           dailyHours,
			"focus_areas":           focusAreas,
			"plan":                  planData,
			"completion_percentage": completionPct,
		})
	}
}

// ─── Gemini API helper ───────────────────────────────────────────────────────

// callGeminiAPI sends a prompt to Gemini Flash 2.0 and returns the text response.
func callGeminiAPI(prompt string) (string, error) {
	apiKey := os.Getenv("GEMINI_API_KEY")
	if apiKey == "" {
		return "", fmt.Errorf("GEMINI_API_KEY not set")
	}

	url := fmt.Sprintf(
		"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=%s",
		apiKey,
	)

	payload := map[string]interface{}{
		"contents": []map[string]interface{}{
			{
				"parts": []map[string]string{
					{"text": prompt},
				},
			},
		},
		"generationConfig": map[string]interface{}{
			"temperature":     0.4,
			"maxOutputTokens": 2048,
		},
	}

	body, _ := json.Marshal(payload)

	resp, err := http.Post(url, "application/json", bytes.NewBuffer(body))
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)

	// Gemini response shape: candidates[0].content.parts[0].text
	var result map[string]interface{}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return "", err
	}

	candidates, ok := result["candidates"].([]interface{})
	if !ok || len(candidates) == 0 {
		return "", fmt.Errorf("no candidates in Gemini response: %s", string(respBody))
	}
	candidate := candidates[0].(map[string]interface{})
	content := candidate["content"].(map[string]interface{})
	parts := content["parts"].([]interface{})
	text := parts[0].(map[string]interface{})["text"].(string)

	// Strip markdown code fences Gemini sometimes wraps JSON in (```json ... ```)
	text = stripCodeFences(text)
	return text, nil
}

// stripCodeFences removes markdown code fences from Gemini output.
var reFence = regexp.MustCompile("(?s)```(?:json)?\\s*(.*?)\\s*```")

func stripCodeFences(s string) string {
	if m := reFence.FindStringSubmatch(s); len(m) > 1 {
		return strings.TrimSpace(m[1])
	}
	return strings.TrimSpace(s)
}

// buildPrepPlanPrompt constructs the Gemini prompt for prep plan generation.
func buildPrepPlanPrompt(company, college, dept string, cgpa float64,
	weeks, dailyHours int, skills, focusAreas []string) string {

	return fmt.Sprintf(`You are an expert placement coach. Create a detailed week-by-week preparation plan.

Student Profile:
- College: %s
- Department: %s
- CGPA: %.2f
- Target Company: %s
- Available Time: %d weeks, %d hours/day
- Current Skills: %v
- Focus Areas: %v

Generate a realistic plan. Respond ONLY with valid JSON in this exact format:
{
  "weeks": [
    {
      "week": 1,
      "theme": "Foundation Building",
      "topics": ["Arrays", "Strings"],
      "daily_tasks": {
        "monday": "Solve 5 array problems on LeetCode",
        "tuesday": "Study string manipulation techniques",
        "wednesday": "Mock test on arrays",
        "thursday": "Review weak areas",
        "friday": "System design intro video",
        "saturday": "Mixed practice",
        "sunday": "Weekly revision"
      },
      "resources": [
        {
          "name": "LeetCode Easy Arrays",
          "type": "practice",
          "duration_hours": 2,
          "link": "https://leetcode.com/tag/array/"
        }
      ],
      "milestone": "Solve 20 easy DSA problems",
      "success_criteria": "Complete all array/string LeetCode easys with optimal solutions"
    }
  ]
}

Generate exactly %d weeks. Keep tasks specific and achievable.`,
		college, dept, cgpa, company, weeks, dailyHours, skills, focusAreas, weeks)
}
