-- ============================================================
-- FIXED Migration — Run this in Supabase SQL Editor
-- Dashboard → SQL Editor → New Query → Paste & Run
-- 
-- NOTE: RLS is NOT enabled because the server uses the
-- publishable/anon key (same as other tables in this project).
-- ============================================================

-- 1. MARK COMPONENTS TABLE
CREATE TABLE IF NOT EXISTS mark_components (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id  UUID REFERENCES subjects(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL,
  name        TEXT NOT NULL,
  max_marks   INTEGER NOT NULL CHECK (max_marks > 0),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- 2. MARK ENTRIES TABLE
CREATE TABLE IF NOT EXISTS mark_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id  UUID REFERENCES mark_components(id) ON DELETE CASCADE,
  subject_id    UUID REFERENCES subjects(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL,
  obtained      INTEGER CHECK (obtained >= 0),
  created_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE (component_id, user_id)
);

-- 3. PROFILES TABLE (mobile number & IST notification preferences)
CREATE TABLE IF NOT EXISTS profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone                 TEXT,
  timezone              TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  notify_before_mins    INTEGER NOT NULL DEFAULT 10 CHECK (notify_before_mins BETWEEN 1 AND 120),
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- Auto-create profile row on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, phone)
  VALUES (
    NEW.id,
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'phone'), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
