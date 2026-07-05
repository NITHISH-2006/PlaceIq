package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	mw "placeiq-backend/middleware"
)

// StartInterviewHandler handles POST /api/interview/start
// Creates a new interview session and returns the first question.
func StartInterviewHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			CompanyName string `json:"company_name"`
			TargetRole  string `json:"target_role"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		userID, _ := r.Context().Value(mw.ContextUserID).(string)

		// ── Resolve company ───────────────────────────────────────────────
		var companyID uuid.UUID
		var companyIDPtr *uuid.UUID
		err := db.QueryRow(r.Context(), `
			SELECT id FROM companies WHERE name = $1
		`, req.CompanyName).Scan(&companyID)
		if err == nil {
			companyIDPtr = &companyID
		}

		// ── Pull recent questions for context ─────────────────────────────
		var recentQs []string
		if companyIDPtr != nil {
			rows, qErr := db.Query(r.Context(), `
				SELECT question_text FROM questions
				WHERE company_id = $1
				ORDER BY RANDOM() LIMIT 5
			`, companyID)
			if qErr == nil {
				defer rows.Close()
				for rows.Next() {
					var q string
					rows.Scan(&q)
					recentQs = append(recentQs, q)
				}
			}
		}

		// ── Create session record ─────────────────────────────────────────
		sessionID := uuid.New()
		db.Exec(r.Context(), `
			INSERT INTO interview_sessions (id, user_id, company_id, question_count, messages)
			VALUES ($1, $2, $3, 0, '[]'::jsonb)
		`, sessionID, userID, companyIDPtr)

		// ── Generate first question via Groq ──────────────────────────────
		systemPrompt := buildInterviewSystemPrompt(req.CompanyName, req.TargetRole, recentQs)
		firstQ, aiErr := callGroqAPI(systemPrompt,
			"Please start the interview. Introduce yourself briefly (1 sentence) then ask your first question.")
		if aiErr != nil {
			log.Printf("Groq error: %v", aiErr)
			firstQ = "Welcome! Let's start with a classic: Can you walk me through how you would reverse a linked list?"
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"session_id":     sessionID,
			"first_question": firstQ,
			"company":        req.CompanyName,
		})
	}
}

// SubmitAnswerHandler handles POST /api/interview/{id}/submit-answer
// Sends the user's answer to Groq and returns structured feedback + next question.
func SubmitAnswerHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		sessionID := chi.URLParam(r, "id")

		var req struct {
			Answer string `json:"answer"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeError(w, "invalid JSON body", http.StatusBadRequest)
			return
		}

		if req.Answer == "" {
			writeError(w, "answer is required", http.StatusBadRequest)
			return
		}

		// Evaluate the answer
		systemPrompt := `You are an expert technical interviewer.
Evaluate the candidate's answer below.
Respond ONLY with valid JSON in this format:
{
  "score": <number 1-10>,
  "feedback": {
    "positive": ["<strength1>", "<strength2>"],
    "improve": ["<area1>", "<area2>"],
    "insight": "<one sentence insight>"
  },
  "next_question": "<your next interview question>"
}`

		aiResp, err := callGroqAPI(systemPrompt, "Candidate's answer: "+req.Answer)
		if err != nil {
			log.Printf("Groq error: %v", err)
			aiResp = `{"score":5,"feedback":{"positive":["Provided an answer"],"improve":["Be more specific"],"insight":"Average response"},"next_question":"Tell me about a challenging project you worked on."}`
		}

		// Increment question count
		db.Exec(r.Context(), `
			UPDATE interview_sessions SET question_count = question_count + 1 WHERE id = $1
		`, sessionID)

		// Try to parse Groq JSON response
		var feedback map[string]interface{}
		if jsonErr := json.Unmarshal([]byte(aiResp), &feedback); jsonErr != nil {
			// Return raw string if not valid JSON
			feedback = map[string]interface{}{"raw": aiResp}
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(feedback)
	}
}

// ─── Groq API helpers ────────────────────────────────────────────────────────

// callGroqAPI sends a system + user message to Groq and returns the assistant reply.
func callGroqAPI(systemPrompt, userMessage string) (string, error) {
	apiKey := os.Getenv("GROQ_API_KEY")

	payload := map[string]interface{}{
		"model": "llama-3.1-8b-instant",
		"messages": []map[string]string{
			{"role": "system", "content": systemPrompt},
			{"role": "user", "content": userMessage},
		},
		"max_tokens":  1024,
		"temperature": 0.3,
	}

	body, _ := json.Marshal(payload)

	req, err := http.NewRequest("POST",
		"https://api.groq.com/openai/v1/chat/completions",
		bytes.NewBuffer(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+apiKey)

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)

	var result map[string]interface{}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return "", err
	}

	// Navigate: choices[0].message.content
	choices, ok := result["choices"].([]interface{})
	if !ok || len(choices) == 0 {
		return "", fmt.Errorf("no choices in Groq response: %s", string(respBody))
	}
	choice, _ := choices[0].(map[string]interface{})
	message, _ := choice["message"].(map[string]interface{})
	content, _ := message["content"].(string)
	if content == "" {
		return "", fmt.Errorf("empty content in Groq response")
	}
	return content, nil
}

// buildInterviewSystemPrompt constructs the system prompt for an interview session.
func buildInterviewSystemPrompt(company, role string, recentQuestions []string) string {
	prompt := `You are an expert technical interviewer with 15+ years of experience.
Your job is to conduct a realistic mock placement interview.

Rules:
- Ask ONE question at a time
- After each answer, give feedback then ask the next question
- Cover: DSA (30%), System Design (20%), Behavioral (30%), Technical Depth (20%)
- Keep the interview realistic (4-5 questions total)

Company: ` + company + `
Target Role: ` + role

	if len(recentQuestions) > 0 {
		prompt += "\n\nRecent questions asked at this company:"
		for i, q := range recentQuestions {
			prompt += "\n" + string(rune('1'+i)) + ". " + q
		}
	}

	return prompt
}
