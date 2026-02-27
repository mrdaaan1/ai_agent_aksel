# AI Startup Accelerator

ИИ-агент для обучения технологическому предпринимательству. Помогает пользователям пройти путь от идеи до прототипа стартапа с помощью сократического диалога и методологии дизайн-мышления.

## Архитектура проекта

```
├── App.tsx                    # Главный компонент приложения
├── index.tsx                  # Точка входа
├── types.ts                   # TypeScript типы
├── constants.tsx              # Константы и данные заданий
├── vite.config.ts             # Конфигурация Vite
│
├── components/
│   ├── AuthPage.tsx           # Страница авторизации
│   ├── Header.tsx             # Шапка приложения
│   ├── Quiz.tsx               # Начальная анкета
│   ├── ChatInterface.tsx      # Интерфейс чата с ИИ
│   ├── SidebarArtifacts.tsx   # Боковая панель с прогрессом
│   ├── ArtifactsView.tsx      # Просмотр артефактов
│   ├── PrototypeView.tsx      # Генератор прототипа
│   ├── ToolsView.tsx          # База инструментов
│   ├── VideoContentView.tsx   # Видеоконтент
│   └── ...                    # Другие компоненты
│
├── services/
│   ├── openRouterService.ts   # Сервис для работы с LLM (OpenRouter)
│   ├── geminiService.ts       # Сервис для работы с Gemini напрямую
│   └── supabaseService.ts     # Сервис для БД и авторизации (Supabase)
│
├── Dockerfile                 # Docker образ для продакшена
├── docker-compose.yml         # Docker Compose конфигурация
├── nginx.conf                 # Nginx конфигурация
└── dokploy.yml                # Dokploy конфигурация
```

## Технологический стек

- **Frontend**: React 19 + TypeScript + Vite
- **LLM API**: OpenRouter (поддержка множества моделей) + Google Gemini
- **Backend/БД**: Supabase (PostgreSQL + Auth)
- **Container**: Docker + Nginx
- **Deployment**: Dokploy

## Поддерживаемые LLM модели

Через OpenRouter API доступны:
- Google Gemini 2.0 Flash / 2.5 Pro
- OpenAI GPT-4o / GPT-4o Mini
- Anthropic Claude 3.5 Sonnet / Claude 3 Haiku
- Meta Llama 3.1 70B
- DeepSeek Chat

## Установка и запуск

### 1. Установка зависимостей

```bash
npm install
```

### 2. Настройка переменных окружения

Скопируйте `.env.example` в `.env` и заполните:

```env
# OpenRouter API
VITE_OPENROUTER_API_KEY=ваш_ключ_openrouter

# Supabase
VITE_SUPABASE_URL=https://ваш-проект.supabase.co
VITE_SUPABASE_ANON_KEY=ваш_anon_ключ_supabase

# Выбор LLM модели
VITE_LLM_MODEL=google/gemini-2.0-flash-exp
```

### 3. Настройка Supabase

1. Создайте проект на [supabase.com](https://supabase.com)
2. Перейдите в Settings → API и скопируйте:
   - Project URL → `VITE_SUPABASE_URL`
   - anon public key → `VITE_SUPABASE_ANON_KEY`
3. Выполните SQL скрипт из файла `supabase-schema.sql` в SQL Editor
4. В Authentication → Settings отключите "Confirm email" для упрощенной регистрации

### 4. Запуск

```bash
npm run dev
```

## Структура базы данных

### Таблица `profiles`
Профили пользователей:
- `id` (UUID) - связь с auth.users
- `name` (TEXT) - имя пользователя
- `email` (TEXT) - email
- `avatar_url` (TEXT) - URL аватара
- `created_at`, `updated_at` (TIMESTAMPTZ)

### Таблица `artifacts`
Артефакты (результаты заданий):
- `id` (UUID) - уникальный идентификатор
- `user_id` (UUID) - владелец
- `task_id` (INTEGER) - номер задания
- `task_title` (TEXT) - название задания
- `content` (TEXT) - содержимое артефакта
- `project_name` (TEXT) - название проекта
- `created_at`, `updated_at` (TIMESTAMPTZ)

### Таблица `app_states`
Состояние приложения пользователя:
- `id` (UUID)
- `user_id` (UUID) - уникальный для каждого пользователя
- `state` (JSONB) - полное состояние приложения
- `created_at`, `updated_at` (TIMESTAMPTZ)

## Функциональность

### Авторизация
- Регистрация по email/пароль (без подтверждения почты)
- Вход в аккаунт
- Автосохранение прогресса в БД

### Работа с ИИ
- Сократический диалог для проработки идеи
- Теоретические блоки по дизайн-мышлению
- Валидация идеи
- Генерация прототипа

### Артефакты
- Автоматическое сохранение артефактов
- Синхронизация между устройствами
- Просмотр и редактирование

## Офлайн режим

Если Supabase не настроен (переменные пустые), приложение работает в офлайн режиме:
- Авторизация не требуется
- Данные сохраняются только в localStorage
- Синхронизация недоступна

## Деплой с Docker

### Требования
- Docker
- Docker Compose

### Сборка и запуск

```bash
# Сборка образа
docker build -t ai-agent-v4 .

# Запуск контейнера
docker run -d -p 3000:80 \
  -e VITE_OPENROUTER_API_KEY=your_key \
  -e VITE_SUPABASE_URL=your_url \
  -e VITE_SUPABASE_ANON_KEY=your_key \
  ai-agent-v4
```

### Docker Compose

```bash
# Создайте файл .env с вашими ключами
cp .env.example .env

# Запуск
docker-compose up -d
```

## Деплой с Dokploy

### Настройка

1. Подключите ваш репозиторий к Dokploy
2. В настройках проекта добавьте переменные окружения:
   - `VITE_OPENROUTER_API_KEY` - ключ OpenRouter API
   - `VITE_SUPABASE_URL` - URL Supabase проекта
   - `VITE_SUPABASE_ANON_KEY` - anon ключ Supabase
   - `VITE_LLM_MODEL` - модель LLM (по умолчанию: google/gemini-2.0-flash-exp)

3. Dokploy автоматически определит `dokploy.yml` и запустит деплой

### Конфигурация Dokploy

Файл `dokploy.yml` содержит:
- Конфигурацию Docker сборки
- Порт приложения (3000)
- Health check для мониторинга
- Политику перезапуска

## Скрипты

```bash
npm run dev      # Запуск в режиме разработки
npm run build    # Сборка для продакшена
npm run preview  # Предпросмотр сборки
npm run lint     # Проверка типов TypeScript
```

## Лицензия

MIT
