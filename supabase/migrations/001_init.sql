-- 001_init.sql: Israeli Driving Theory Prep Database Schema

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'admin')) DEFAULT 'student',
  status TEXT NOT NULL CHECK (status IN ('invited', 'pending', 'active', 'deactivated')) DEFAULT 'pending',
  current_streak INT NOT NULL DEFAULT 0,
  longest_streak INT NOT NULL DEFAULT 0,
  last_practiced_date DATE,
  daily_goal INT NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. QUESTIONS TABLE
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gov_id TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_index INT NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. USER ANSWERS TABLE
CREATE TABLE IF NOT EXISTS public.user_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  selected_index INT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('topic', 'simulation', 'mistakes')),
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. MISTAKE BANK TABLE
CREATE TABLE IF NOT EXISTS public.mistake_bank (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  wrong_count INT NOT NULL DEFAULT 1,
  last_wrong_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, question_id)
);

-- 5. SIMULATIONS TABLE
CREATE TABLE IF NOT EXISTS public.simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  score INT NOT NULL,
  total_questions INT NOT NULL DEFAULT 30,
  passed BOOLEAN NOT NULL,
  duration_seconds INT NOT NULL,
  answers_snapshot JSONB NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_questions_category ON public.questions(category);
CREATE INDEX IF NOT EXISTS idx_questions_is_active ON public.questions(is_active);
CREATE INDEX IF NOT EXISTS idx_user_answers_user ON public.user_answers(user_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_answered_at ON public.user_answers(user_id, answered_at);
CREATE INDEX IF NOT EXISTS idx_mistake_bank_user ON public.mistake_bank(user_id);
CREATE INDEX IF NOT EXISTS idx_simulations_user ON public.simulations(user_id);

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulations ENABLE ROW LEVEL SECURITY;

-- POLICIES: USERS
CREATE POLICY "Users can read own profile or admins read all"
  ON public.users FOR SELECT
  USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "Users can update own non-role profile or admins update all"
  ON public.users FOR UPDATE
  USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "Admins can insert or delete users"
  ON public.users FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

-- POLICIES: QUESTIONS
CREATE POLICY "Anyone authenticated can read active questions, admins read all"
  ON public.questions FOR SELECT
  USING (is_active = true OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "Admins can insert, update, delete questions"
  ON public.questions FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

-- POLICIES: USER ANSWERS
CREATE POLICY "Users can manage own answers or admins view all"
  ON public.user_answers FOR ALL
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

-- POLICIES: MISTAKE BANK
CREATE POLICY "Users can manage own mistake bank"
  ON public.mistake_bank FOR ALL
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

-- POLICIES: SIMULATIONS
CREATE POLICY "Users can manage own simulations"
  ON public.simulations FOR ALL
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  ));

-- FUNCTION & TRIGGER: Auto create/sync user on auth sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  init_admin_email TEXT;
  existing_user RECORD;
  user_role TEXT := 'student';
  user_status TEXT := 'pending';
BEGIN
  init_admin_email := current_setting('app.initial_admin_email', true);
  
  SELECT * INTO existing_user FROM public.users WHERE email = NEW.email;

  IF existing_user IS NOT NULL THEN
    IF existing_user.status = 'invited' THEN
      UPDATE public.users 
      SET id = NEW.id, status = 'active', last_active_at = NOW()
      WHERE email = NEW.email;
    ELSE
      UPDATE public.users SET last_active_at = NOW() WHERE email = NEW.email;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.email IS NOT NULL AND NEW.email = init_admin_email THEN
    user_role := 'admin';
    user_status := 'active';
  END IF;

  INSERT INTO public.users (id, email, role, status)
  VALUES (NEW.id, NEW.email, user_role, user_status)
  ON CONFLICT (email) DO UPDATE
  SET id = NEW.id, last_active_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- TRIGGER ON AUTH.USERS
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

