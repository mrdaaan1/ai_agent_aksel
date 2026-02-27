-- =====================================================
-- SQL Schema for AI Startup Accelerator
-- Выполните этот скрипт в Supabase SQL Editor
-- =====================================================

-- 1. Таблица профилей пользователей
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  selected_model TEXT DEFAULT 'google/gemini-2.5-flash',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

-- RLS (Row Level Security) для profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 2. Таблица артефактов
CREATE TABLE IF NOT EXISTS artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id INTEGER NOT NULL,
  task_title TEXT NOT NULL,
  content TEXT NOT NULL,
  project_name TEXT DEFAULT 'Мой проект',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ,

  -- Уникальный индекс: один артефакт на задачу на пользователя
  UNIQUE(user_id, task_id)
);

-- RLS для artifacts
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own artifacts"
  ON artifacts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own artifacts"
  ON artifacts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own artifacts"
  ON artifacts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own artifacts"
  ON artifacts FOR DELETE
  USING (auth.uid() = user_id);

-- 3. Таблица состояния приложения
CREATE TABLE IF NOT EXISTS app_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  state JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

-- RLS для app_states
ALTER TABLE app_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own app state"
  ON app_states FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own app state"
  ON app_states FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own app state"
  ON app_states FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- Индексы для оптимизации запросов
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_artifacts_user_id ON artifacts(user_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_task_id ON artifacts(task_id);
CREATE INDEX IF NOT EXISTS idx_app_states_user_id ON app_states(user_id);

-- =====================================================
-- 4. Таблица доступных LLM моделей
-- =====================================================

CREATE TABLE IF NOT EXISTS available_models (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS для available_models (все могут читать)
ALTER TABLE available_models ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view available models"
  ON available_models FOR SELECT
  USING (is_active = TRUE);

-- Заполняем таблицу моделями
INSERT INTO available_models (id, name, provider, is_active, sort_order) VALUES
  ('google/gemini-2.5-flash', 'Gemini 2.5 Flash', 'Google', TRUE, 1),
  ('google/gemini-2.5-pro-preview', 'Gemini 2.5 Pro', 'Google', TRUE, 2),
  ('openai/gpt-4o', 'GPT-4o', 'OpenAI', TRUE, 3),
  ('openai/gpt-4o-mini', 'GPT-4o Mini', 'OpenAI', TRUE, 4),
  ('anthropic/claude-3.5-sonnet', 'Claude 3.5 Sonnet', 'Anthropic', TRUE, 5),
  ('anthropic/claude-3-haiku', 'Claude 3 Haiku', 'Anthropic', TRUE, 6),
  ('meta-llama/llama-3.1-70b-instruct', 'Llama 3.1 70B', 'Meta', TRUE, 7),
  ('deepseek/deepseek-chat', 'DeepSeek Chat', 'DeepSeek', TRUE, 8)
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- Функция для автоматического создания профиля
-- при регистрации пользователя
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, created_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Триггер для автоматического создания профиля
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- Настройки авторизации Supabase
-- =====================================================
-- В настройках Supabase (Authentication -> Settings):
-- 1. Отключите "Confirm email" для упрощенной регистрации
-- 2. Установите Site URL на ваш домен
-- 3. Добавьте Redirect URLs если нужно
