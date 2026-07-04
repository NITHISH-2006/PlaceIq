# PlaceIQ Backend

Go 1.22 REST API for the PlaceIQ campus placement intelligence platform.

## Quick Start

```bash
cp .env.example .env
# Fill in DATABASE_URL, JWT_SECRET, GROQ_API_KEY, GEMINI_API_KEY

go mod tidy
go run main.go
```

Server starts on `http://localhost:8000`.

## API Routes

### Auth (public)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register new student |
| POST | `/api/auth/login` | Login, returns JWT tokens |
| POST | `/api/auth/refresh` | Refresh access token |

### Companies (JWT required)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/companies` | List all (supports `?search=`) |
| GET | `/api/companies/{id}` | Single company |
| GET | `/api/companies/{id}/history` | Placement stats + questions |

### Reports (JWT required)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/reports/submit` | Submit anonymous placement report |
| GET | `/api/reports/{id}` | View report |

### Interviews (JWT required)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/interview/start` | Start AI mock interview (Groq) |
| POST | `/api/interview/{id}/submit-answer` | Submit answer, get feedback |

### Analytics (JWT required)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/analytics/dashboard` | User dashboard stats |
| GET | `/api/analytics/company/{id}` | Company analytics |

### Prep Plans (JWT required)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/prep-plan/generate` | Generate AI prep plan (Gemini) |
| GET | `/api/prep-plan` | Get current prep plan |

## Deployment (Render)

1. Push repo to GitHub
2. Connect to Render → New Web Service
3. Select `render.yaml` for config
4. Add env vars in Render dashboard
5. Deploy
