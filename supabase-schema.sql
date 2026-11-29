-- =============================================================================
-- VillagePulse — Complete Supabase Schema Migration
-- Idempotent: safe to run multiple times in Supabase SQL Editor
-- Apply this schema to the Supabase project configured in your environment.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- 1. PROFILES (linked to auth.users)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL DEFAULT '',
  role          TEXT NOT NULL DEFAULT 'Citizen'
                  CHECK (role IN ('District Planner','Block Officer','Panchayat Secretary','Field Surveyor','Citizen')),
  organization  TEXT NOT NULL DEFAULT '',
  block         TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role, organization, block)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'Citizen'),
    COALESCE(NEW.raw_user_meta_data->>'organization', ''),
    COALESCE(NEW.raw_user_meta_data->>'block', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- =============================================================================
-- 2. SURVEYS (Village Development Indicators)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.surveys (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  village_name    TEXT NOT NULL,
  district        TEXT NOT NULL DEFAULT '',
  period_label    TEXT NOT NULL DEFAULT '',
  survey_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  notes           TEXT DEFAULT '',
  metrics         JSONB NOT NULL DEFAULT '{}'::JSONB,
  rdi_score       NUMERIC(5,2),
  completeness    NUMERIC(5,2) DEFAULT 0,
  is_complete     BOOLEAN DEFAULT FALSE,
  created_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS surveys_village_date_idx ON public.surveys (village_name, survey_date DESC);
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS district     TEXT NOT NULL DEFAULT '';
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS period_label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS survey_date  DATE NOT NULL DEFAULT CURRENT_DATE;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS notes        TEXT DEFAULT '';
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS metrics      JSONB NOT NULL DEFAULT '{}'::JSONB;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS rdi_score    NUMERIC(5,2);
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS completeness NUMERIC(5,2) DEFAULT 0;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS is_complete  BOOLEAN DEFAULT FALSE;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS created_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS surveys_created_by_idx   ON public.surveys (created_by);
CREATE INDEX IF NOT EXISTS surveys_district_idx     ON public.surveys (district);

ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "surveys_select_authenticated" ON public.surveys;
CREATE POLICY "surveys_select_authenticated"
  ON public.surveys FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "surveys_insert_own" ON public.surveys;
CREATE POLICY "surveys_insert_own"
  ON public.surveys FOR INSERT
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "surveys_update_own" ON public.surveys;
CREATE POLICY "surveys_update_own"
  ON public.surveys FOR UPDATE
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "surveys_delete_own" ON public.surveys;
CREATE POLICY "surveys_delete_own"
  ON public.surveys FOR DELETE
  USING (auth.uid() = created_by);

-- =============================================================================
-- 3. ISSUES (Citizen Complaints)
-- =============================================================================
CREATE SEQUENCE IF NOT EXISTS issues_seq START 1000;

CREATE TABLE IF NOT EXISTS public.issues (
  id              TEXT PRIMARY KEY DEFAULT ('VP-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('issues_seq')::TEXT, 4, '0')),
  village         TEXT NOT NULL,
  district        TEXT NOT NULL DEFAULT '',
  category        TEXT NOT NULL
                    CHECK (category IN ('water','roads','healthcare','education','sanitation','infrastructure')),
  title           TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  ward            TEXT NOT NULL DEFAULT '',
  priority        TEXT NOT NULL DEFAULT 'Medium'
                    CHECK (priority IN ('High','Medium','Low')),
  status          TEXT NOT NULL DEFAULT 'Submitted'
                    CHECK (status IN ('Submitted','Verified','Assigned','In Progress','Resolved')),
  reporter_name   TEXT NOT NULL DEFAULT 'Anonymous',
  reporter_phone  TEXT DEFAULT '',
  photo_url       TEXT DEFAULT '',
  latitude        DOUBLE PRECISION,
  longitude       DOUBLE PRECISION,
  assigned_to     TEXT DEFAULT '',
  resolution_note TEXT DEFAULT '',
  created_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS issues_village_idx    ON public.issues (village);
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS district        TEXT NOT NULL DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS description     TEXT NOT NULL DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS ward            TEXT NOT NULL DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS priority        TEXT NOT NULL DEFAULT 'Medium';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS status          TEXT NOT NULL DEFAULT 'Submitted';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS reporter_name   TEXT NOT NULL DEFAULT 'Anonymous';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS reporter_phone  TEXT DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS photo_url       TEXT DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS latitude        DOUBLE PRECISION;
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS longitude       DOUBLE PRECISION;
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS assigned_to     TEXT DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS resolution_note TEXT DEFAULT '';
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS created_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS issues_category_idx   ON public.issues (category);
CREATE INDEX IF NOT EXISTS issues_status_idx     ON public.issues (status);
CREATE INDEX IF NOT EXISTS issues_created_at_idx ON public.issues (created_at DESC);
CREATE INDEX IF NOT EXISTS issues_created_by_idx ON public.issues (created_by);

ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

-- Citizens (anon or authenticated) can submit & track complaints
DROP POLICY IF EXISTS "issues_insert_anyone" ON public.issues;
CREATE POLICY "issues_insert_anyone"
  ON public.issues FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

-- Public read so citizens can track VP-YYYY-XXXX & view status without login
DROP POLICY IF EXISTS "issues_select_public" ON public.issues;
CREATE POLICY "issues_select_public"
  ON public.issues FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Officers (non-Citizen roles) ONLY can update/verify/resolve issues; citizens cannot edit after submission
DROP POLICY IF EXISTS "issues_update_admin_or_own" ON public.issues;
DROP POLICY IF EXISTS "issues_update_officers_only" ON public.issues;
CREATE POLICY "issues_update_officers_only"
  ON public.issues FOR UPDATE
  TO authenticated
  USING (
    COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'Citizen') != 'Citizen'
  )
  WITH CHECK (
    COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'Citizen') != 'Citizen'
  );

-- =============================================================================
-- 4. ISSUE TIMELINE
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.issue_timeline (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  issue_id    TEXT NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  action      TEXT NOT NULL,
  note        TEXT DEFAULT '',
  actor_name  TEXT DEFAULT 'System',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS issue_timeline_issue_idx ON public.issue_timeline (issue_id, created_at DESC);

ALTER TABLE public.issue_timeline ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "timeline_select_public" ON public.issue_timeline;
CREATE POLICY "timeline_select_public"
  ON public.issue_timeline FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "timeline_insert_anyone" ON public.issue_timeline;
CREATE POLICY "timeline_insert_anyone"
  ON public.issue_timeline FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

-- =============================================================================
-- 5. UPDATED_AT TRIGGERS
-- =============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS surveys_updated_at ON public.surveys;
CREATE TRIGGER surveys_updated_at
  BEFORE UPDATE ON public.surveys
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

DROP TRIGGER IF EXISTS issues_updated_at ON public.issues;
CREATE TRIGGER issues_updated_at
  BEFORE UPDATE ON public.issues
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- =============================================================================
-- 6. STORAGE BUCKET & RLS FOR CITIZEN EVIDENCE PHOTOS (`issue-photos`)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('issue-photos', 'issue-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "issue_photos_public_insert" ON storage.objects;
CREATE POLICY "issue_photos_public_insert"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'issue-photos');

DROP POLICY IF EXISTS "issue_photos_public_select" ON storage.objects;
CREATE POLICY "issue_photos_public_select"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'issue-photos');

-- =============================================================================
-- 7. REALTIME PUBLICATION
-- =============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'surveys'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.surveys;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'issues'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.issues;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'issue_timeline'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.issue_timeline;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
