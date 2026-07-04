-- PlaceIQ Database Schema
-- Run this in Supabase SQL editor (or any PostgreSQL 14+ instance)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email        VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  college      VARCHAR(255) NOT NULL,
  department   VARCHAR(100),
  cgpa         DECIMAL(3,2),
  batch_year   INTEGER NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- COMPANIES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS companies (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name           VARCHAR(255) UNIQUE NOT NULL,
  type           VARCHAR(50),          -- 'product', 'service', 'startup', 'unknown'
  location       VARCHAR(255),
  website        VARCHAR(255),
  avg_salary_lpa DECIMAL(5,2),
  placement_rate DECIMAL(3,1),         -- percentage 0-100
  created_at     TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- PLACEMENT REPORTS  (ANONYMOUS — no user_id stored here)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS placement_reports (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  college         VARCHAR(255) NOT NULL,
  batch_year      INTEGER NOT NULL,
  department      VARCHAR(100),
  visit_month     INTEGER,              -- 1-12
  visit_year      INTEGER,
  salary_lpa      DECIMAL(5,2),
  job_role        VARCHAR(255),
  cgpa_student    DECIMAL(3,2),
  num_rounds      INTEGER,
  result          VARCHAR(50),          -- 'offered', 'rejected', 'waitlisted'
  submission_hash VARCHAR(255) UNIQUE,  -- dedup: sha256(user-agent|company|month-year)
  created_at      TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- INTERVIEW ROUNDS  (breakdown of each placement report)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS interview_rounds (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id        UUID NOT NULL REFERENCES placement_reports(id) ON DELETE CASCADE,
  round_number     INTEGER,
  round_type       VARCHAR(100),        -- 'aptitude','technical','coding','system_design','hr'
  difficulty_level INTEGER,             -- 1-5
  created_at       TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- QUESTIONS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS questions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id        UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  round_type        VARCHAR(100),
  topic             VARCHAR(100),       -- 'arrays','dp','os','databases','system_design','behavioral'
  difficulty        INTEGER,            -- 1-5
  question_text     TEXT,
  question_category VARCHAR(100),
  upvotes           INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- INTERVIEW SESSIONS  (AI mock interviews)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS interview_sessions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id     UUID REFERENCES companies(id) ON DELETE SET NULL,
  question_count INTEGER DEFAULT 0,
  score          DECIMAL(3,1),          -- out of 10
  feedback       TEXT,
  messages       JSONB DEFAULT '[]',    -- conversation history
  created_at     TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- PREP PLANS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prep_plans (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_company_id     UUID REFERENCES companies(id) ON DELETE SET NULL,
  prep_weeks            INTEGER,
  daily_hours           INTEGER,
  focus_areas           TEXT[],          -- e.g. ARRAY['DSA','System Design']
  milestones            JSONB,           -- AI-generated week-by-week JSON
  completion_percentage INTEGER DEFAULT 0,
  created_at            TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- ANALYTICS CACHE  (pre-computed aggregates for dashboard performance)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS analytics_cache (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id   UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  metric_type  VARCHAR(100),            -- 'salary_avg','placement_rate','question_freq'
  metric_value DECIMAL(10,2),
  cached_at    TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_placement_reports_company  ON placement_reports(company_id);
CREATE INDEX IF NOT EXISTS idx_placement_reports_batch    ON placement_reports(batch_year, college);
CREATE INDEX IF NOT EXISTS idx_questions_company          ON questions(company_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user    ON interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_prep_plans_user            ON prep_plans(user_id);

-- Full-text search indexes
CREATE INDEX IF NOT EXISTS idx_companies_fts  ON companies  USING gin(to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_questions_fts  ON questions  USING gin(to_tsvector('english', question_text));

-- ─────────────────────────────────────────────────────────────────────────────
-- SEED DATA  (optional — remove before production)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO companies (name, type, location, website, avg_salary_lpa, placement_rate)
VALUES
  ('Google',        'product', 'Bangalore, India',  'https://google.com',         45.0, 8.5),
  ('Microsoft',     'product', 'Hyderabad, India',  'https://microsoft.com',      38.0, 12.0),
  ('Amazon',        'product', 'Hyderabad, India',  'https://amazon.jobs',        32.0, 18.5),
  ('Infosys',       'service', 'Bengaluru, India',  'https://infosys.com',         6.5, 72.0),
  ('TCS',           'service', 'Mumbai, India',     'https://tcs.com',             7.0, 75.0),
  ('Wipro',         'service', 'Bengaluru, India',  'https://wipro.com',           6.0, 70.0),
  ('Flipkart',      'product', 'Bengaluru, India',  'https://flipkart.com',       30.0, 10.0),
  ('Razorpay',      'startup', 'Bengaluru, India',  'https://razorpay.com',       28.0, 6.0),
  ('Zepto',         'startup', 'Mumbai, India',     'https://zeptonow.com',       22.0, 4.5),
  ('PhonePe',       'product', 'Bengaluru, India',  'https://phonepe.com',        26.0, 7.0)
ON CONFLICT (name) DO NOTHING;
