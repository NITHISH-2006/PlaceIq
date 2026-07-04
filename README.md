# PlaceIQ – Campus Placement Intelligence Platform

AI-powered platform that turns your college's placement history into personalized preparation — powered by real crowdsourced data, Groq AI interviews, and Gemini-generated prep plans.

## Repository Structure

```
placeiq-backend/    Go 1.22 REST API (Chi router, pgx, JWT)
placeiq-frontend/   React 18 SPA (Vite, Tailwind CSS, React Router v6)
```

## Features

| Feature | Status |
|---------|--------|
| JWT Auth (register / login / refresh) | ✅ |
| Anonymous placement report submission | ✅ |
| Company intelligence hub + FTS search | ✅ |
| AI mock interview (Groq Llama 3.1-8B) | ✅ |
| Personalised prep plan (Gemini Flash 2.0) | ✅ |
| Dashboard with analytics | ✅ |
| Mobile-responsive UI (Tailwind) | ✅ |

## Quick Start

### 1. Database (Supabase)

1. Go to [supabase.com](https://supabase.com) → New project
2. SQL Editor → paste `placeiq-backend/db/schema.sql` → Run
3. Copy the **connection string** (Project Settings → Database → Connection string → URI)

### 2. Backend

```bash
cd placeiq-backend
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, GROQ_API_KEY, GEMINI_API_KEY

go mod tidy
go run main.go
# → Server on http://localhost:8000
```

### 3. Frontend

```bash
cd placeiq-frontend
npm install
cp .env.example .env.local
# VITE_API_URL=http://localhost:8000

npm run dev
# → App on http://localhost:3000
```

## API Keys

| Key | Where to get |
|-----|-------------|
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) (free tier) |
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) (free tier) |
| `JWT_SECRET` | Any 32+ char random string |

## Deployment

### Backend → Render

```bash
# Push to GitHub, then:
# Render dashboard → New Web Service → Connect repo
# Uses render.yaml automatically
# Add env vars in Render dashboard
```

### Frontend → Vercel

```bash
# Push to GitHub, then:
# Vercel dashboard → Import project
# Set VITE_API_URL = https://your-render-url.onrender.com
# Uses vercel.json automatically
```

## Tech Stack

- **Backend**: Go 1.22 + Chi + pgx + golang-jwt + bcrypt
- **Frontend**: React 18 + Vite + Tailwind CSS + React Router v6
- **Database**: PostgreSQL (Supabase free tier)
- **AI**: Groq Llama 3.1-8B (interviews) + Gemini Flash 2.0 (prep plans)
- **Deploy**: Render (API) + Vercel (frontend) + Supabase (DB)

## License

MIT
