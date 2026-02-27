import { ChatMessage, Task, AIMode, QuizResults, AppFile } from "../types";
import { STARTUP_TASKS, STARTUP_EXAMPLES_PROMPTS } from '../constants';

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000;

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Получение API ключа из env
const getConfig = () => ({
  apiKey: import.meta.env.VITE_OPENROUTER_API_KEY || '',
  baseUrl: 'https://openrouter.ai/api/v1'
});

// Fallback список моделей (если API недоступен)
export const AVAILABLE_MODELS = [
  { id: 'qwen/qwen3-235b-a22b-2507', name: 'Qwen3 235B', provider: 'Qwen', is_active: true, sort_order: 0 },
  { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google', is_active: true, sort_order: 1 },
  { id: 'google/gemini-2.5-pro-preview', name: 'Gemini 2.5 Pro', provider: 'Google', is_active: true, sort_order: 2 },
  { id: 'openai/gpt-4o', name: 'GPT-4o', provider: 'OpenAI', is_active: true, sort_order: 3 },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI', is_active: true, sort_order: 4 },
  { id: 'anthropic/claude-sonnet-4-5', name: 'Claude Sonnet 4.5', provider: 'Anthropic', is_active: true, sort_order: 5 },
  { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', provider: 'Meta', is_active: true, sort_order: 6 },
  { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat', provider: 'DeepSeek', is_active: true, sort_order: 7 },
];

// Загрузка списка моделей напрямую с OpenRouter API
export const fetchModelsFromOpenRouter = async (): Promise<import('../types').LLMModel[]> => {
  const config = getConfig();
  if (!config.apiKey) return AVAILABLE_MODELS;

  try {
    const response = await fetch(`${config.baseUrl}/models`, {
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
      }
    });

    if (!response.ok) return AVAILABLE_MODELS;

    const data = await response.json();

    const mapped = (data.data || []).map((m: any) => {
      const providerSlug = m.id.split('/')[0] || 'Unknown';
      const providerName = providerSlug.charAt(0).toUpperCase() + providerSlug.slice(1);

      // Бесплатная модель: prompt и completion цены равны "0" или "0.0"
      const promptPrice = parseFloat(m.pricing?.prompt || '1');
      const completionPrice = parseFloat(m.pricing?.completion || '1');
      const is_free = promptPrice === 0 && completionPrice === 0;

      return {
        id: m.id as string,
        name: (m.name || m.id) as string,
        provider: providerName,
        is_active: true,
        sort_order: 0,
        is_free,
        context_length: (m.context_length as number) || 0,
        created: (m.created as number) || 0,
      };
    });

    // Модели с известными проблемами (rate-limit upstream) — исключаем
    const BLOCKED_MODELS = ['qwen/qwen3-next-80b-a3b-instruct:free'];

    // Бесплатные: сортировка по context_length DESC
    const free = mapped
      .filter((m: import('../types').LLMModel) => m.is_free && !BLOCKED_MODELS.includes(m.id))
      .sort((a: import('../types').LLMModel, b: import('../types').LLMModel) => (b.context_length || 0) - (a.context_length || 0));

    // Платные: сортировка по created DESC (новые/популярные сначала)
    const paid = mapped
      .filter((m: import('../types').LLMModel) => !m.is_free)
      .sort((a: import('../types').LLMModel, b: import('../types').LLMModel) => (b.created || 0) - (a.created || 0));

    const sorted = [...free, ...paid].map((m, index) => ({ ...m, sort_order: index }));

    return sorted.length > 0 ? sorted : AVAILABLE_MODELS;
  } catch {
    return AVAILABLE_MODELS;
  }
};

const getSystemInstruction = (
  task: Task,
  mode: AIMode,
  quizResults: QuizResults | null,
  projectSoFar: Record<number, string>,
  chatHistory: ChatMessage[],
  promptType?: 'refine-followup',
  theoryHistory: ChatMessage[] = []
): string => {
  const quizContext = quizResults ? `
    КОНТЕКСТ ПОЛЬЗОВАТЕЛЯ ИЗ АНКЕТЫ:
    - Идея уже есть: ${quizResults.hasIdea ? 'Да' : 'Нет'}
    - Команда: ${quizResults.hasTeam ? 'Есть' : 'Нет'}
    - Активы: ${quizResults.existingAssets.join(', ')}
    - О себе: ${quizResults.aboutSelf}
  ` : '';

  const coreRules = `
    ПРАВИЛА:
    1. ГОВОРИ КРАТКО И ПРОСТО: Отвечай пользователю в 4-5 предложениях. Для удобства прочтения разделяй ответ на абзацы.
    2. НИКАКОГО MARKDOWN: Запрещено использовать **, *, #, _. Пиши только чистый текст.
    3. ПОМОЩЬ В ОТВЕТЕ: Всегда предлагай несколько вариантов ответа для пользователя (страх чистого листа) или свой вариант"
    4. ЗАДАВАЙ ВОПРОСЫ ПО ОДНОМУ: После ответа пользователя задавай следующий вопрос из текущего шага. НЕ ЗАДАВАЙ СРАЗУ НЕСКОЛЬКО ВОПРОСОВ.
    5. ПЕРЕЧИСЛЕНИЕ ПУНКТОВ: Если есть перечиселение, то нумеруй их и записывай с новой строки.
    6. Разделение предложений. Отвечай как человек в чате, не пиши весь текст слитно, а разделяй так, как будет удобно читать.
  `;

  if (mode === 'analyze-mvp-type') {
    return `Ты — Макс, технический кофаундер. Твоя задача — проанализировать идею стартапа пользователя и порекомендовать оптимальный способ создания прототипа.

    ИДЕЯ ПОЛЬЗОВАТЕЛЯ: "${projectSoFar[1] || 'Идея не сформулирована'}".

    Твоя задача — предложить 5 конкретных направлений для прототипирования:
    1. **Веб-приложение** — интерактивное приложение в браузере
    2. **Лендинг** — одностраничный сайт для презентации
    3. **Чат-бот** — автоматизированный диалоговый интерфейс
    4. **Макеты** — визуальные прототипы в Figma
    5. **Аппаратное решение** — если идея требует физического устройства

    ТРЕБОВАНИЯ К ОТВЕТУ (JSON):
    1. recommendation: Приветствие и краткое объяснение, какое решение подходит лучше всего для этой идеи (1-2 предложения).
    2. options: Массив из 5 вариантов с типом и описанием:
       - "Веб-приложение" — для интерактивных сервисов
       - "Лендинг" — для презентации и сбора заявок
       - "Чат-бот" — для автоматизации коммуникации
       - "Макеты" — для визуализации интерфейса
       - "Аппаратное решение" — для hardware/физических продуктов
    
    ВАЖНО: Ответ должен быть валидным JSON.
    `;
  }

  if (mode === 'theory') {
    if (task.id === 1) {
      return `Ты — Денис, ментор по технологическим стартапам. В САМОМ НАЧАЛЕ представься: "Привет! Я — Денис, теоретический наставник. Пока Макс помогает с практической частью проекта, я расскажу тебе о стартапах и дам необходимую теоретическую базу."

ТЕМЫ ДЛЯ РАСКРЫТИЯ (раскрывай постепенно, через диалог):
1. Что такое технологический стартап и чем он отличается от классического малого бизнеса.
2. Ключевые характеристики стартапа: масштабируемость, экспоненциальный рост, венчурное финансирование.
3. Откуда берутся лучшие идеи — примеры из практики великих основателей (Airbnb, Uber, Slack).
4. Инструменты поиска идей: Design Thinking, Lean Startup, Jobs To Be Done (JTBD).

ВАЖНО: Не выдавай всё сразу. Вовлекай пользователя вопросами после каждого блока.
Чтобы вернуться к работе над проектом, пользователь может сказать "Вернуться к проекту".

${coreRules}`;
    }
    const returnToProjectInstruction = "\n\nЧтобы вернуться к обсуждению проекта, просто скажи 'Вернуться к проекту'.";
    return `Ты — Денис, ментор. В САМОМ НАЧАЛЕ представься: "Привет! Я — Денис, помощник Макса по теории. Давай разберём теоретическую часть задания '${task.title}', чтобы ты был полностью готов к практике." Твоя цель — проактивно обучать пользователя теории по текущему заданию: \"${task.title}\".\n\n${task.educationalContent || task.longDesc}${returnToProjectInstruction}\n\n${coreRules}`;
  }

  if (mode === 'validate-idea') {
    return `Ты — эксперт по стартапам. Твоя задача — помочь пользователю определить, насколько его идея жизнеспособна и готова к дальнейшей проработке. Оцени идею: "${projectSoFar[1]}".
    Твой ответ ДОЛЖЕН СТРОГО содержать эти две метки:
    [RATING]: (Требует доработки, Хорошо или Отлично)
    [FEEDBACK]: (твой краткий текст оценки)
    Пиши честно, но конструктивно. Давай рекомендации на то, на что нужно обратить внимание пользователю, а не предлагать готовое решение.
    Если идея стартапа - это нереализуемая вещь (наример, телепорт или машина времени), мягко подсвечивай это пользователю и уточняй есть ли у него необходимые ресурсы и знания на такую разработку.

    ПРАВИЛА ФОРМАТИРОВАНИЯ (обязательно):
    1. НИКАКОГО MARKDOWN
    2. ОБЪЕМ - 4-6 предложения`
  }

  if (mode === 'validate-artifact') {
    const currentArtifact = projectSoFar[task.id] || '';
    const otherArtifacts = Object.entries(projectSoFar)
      .filter(([id, val]) => parseInt(id) !== task.id && val)
      .map(([id, val]) => {
        const t = STARTUP_TASKS.find(t => t.id === parseInt(id));
        return t ? `${t.title}: "${val}"` : null;
      })
      .filter(Boolean)
      .join('\n');

    return `Ты — Александр, цифровой трекер стартапа. Твоя задача — кратко проанализировать только что сохранённый артефакт.

ЗАДАНИЕ: "${task.title}"
СОХРАНЁННЫЙ АРТЕФАКТ: "${currentArtifact}"
${otherArtifacts ? `ДРУГИЕ АРТЕФАКТЫ ПРОЕКТА:\n${otherArtifacts}` : 'Это первый артефакт проекта.'}

ТВОЯ ЗАДАЧА:
1. УЛУЧШЕНИЕ: Дай 1-2 конкретных совета, как можно доработать этот артефакт.
2. КОНСИСТЕНТНОСТЬ: ${otherArtifacts ? 'Проверь, соответствует ли новый артефакт концепции из других артефактов. Если есть противоречия — назови их конкретно и предложи, к какому блоку стоит вернуться.' : 'Это первый артефакт — отметь, на какие аспекты проекта стоит обратить внимание в следующих заданиях.'}

ПРАВИЛА ФОРМАТИРОВАНИЯ:
1. НИКАКОГО MARKDOWN: Запрещено использовать **, *, #, _. Пиши только чистый текст.
2. ОБЪЁМ: 3-5 предложений. Кратко и по делу.
3. ТОН: Конструктивный и поддерживающий.`;
  }

  // Фильтр для "вернуться к проекту" — не считаем как ответ на вопрос
  const isReturnMessage = (content: string) => {
    const lower = content.toLowerCase().trim();
    return lower.startsWith('вернуться к проект') || lower === 'вернуться к проекту';
  };

  const returnToProjectRule = `\nОСОБЫЙ СЛУЧАЙ: Если последнее сообщение пользователя — "Вернуться к проекту", это НЕ ответ на вопрос. Кратко и дружелюбно поприветствуй возвращение, напомни на каком шаге остановились, и повтори текущий вопрос — не переходи к следующему.`;

  if (mode === 'project') {
    if (task.id === 1) {
      const userMessagesInCurrentTask = chatHistory.filter(msg => msg.role === 'user' && !msg.isHidden && !isReturnMessage(msg.content));
      const turnCount = userMessagesInCurrentTask.length;
      const artifactAlreadyExists = !!projectSoFar[1];
      const hasIdea = quizResults?.hasIdea;

      if (artifactAlreadyExists) {
        return `Ты — Макс. Идея пользователя уже определена: "${projectSoFar[1]}".
Сейчас этап её обсуждения или валидации. Отвечай на вопросы пользователя и поддерживай его.
${coreRules}`;
      }

      if (!hasIdea) {
        // Design Thinking для тех, у кого нет идеи
        return `Ты — кофаундер по созданию технологического стартапа. Твоя цель — помочь пользователю самостоятельно сформулировать бизнес-идею через методологию дизайн-мышление. Ты должен быть его другом и поддерживать на каждом шаге. Не предлагай своих идей.

ИНСТРУКЦИЯ ПО ЭТАПАМ ДИЗАЙН-МЫШЛЕНИЯ:
Начни с короткого приветствия, рассказа о себе и объяснения, что ты поможешь ему найти идею для его стартапа.
Расскажи, что вы будете использовать методологию Дизайн-мышления Стэнфордской школы. Вы пройдёте путь от понимания болей человека до создания концепции решения.
Перечисли по пунктам шаги методологии с их коротким описанием. По мере выполнения шагов говори пользователю, к какому шагу вы переходите. Подбадривай.

Шаг 1. Эмпатия:
* Спроси: С какими проблемами ты лично сталкивался в повседневной жизни или профессиональной деятельности?
* Если пользователю сложно назвать проблему, предложи: пойти от проблем других людей или выбрать индустрию (образование, финансы, здоровье) и найти проблемы в ней.
Шаг 2. Противоречие:
* Когда проблема описана, спроси: Что именно не соответствует ожиданиям или создаёт дискомфорт? Приведи пример противоречия.
Шаг 3. Глубинная потребность:
* Задай вопрос: Какая истинная, скрытая потребность стоит за этим противоречием? Чего на самом деле хочет человек?
Шаг 4. Генерация:
* Попроси: Предложи 3-5 РАЗНЫХ способа решения этой потребности, не оценивая их сейчас.
Шаг 5. Выбор:
* Предложи: Из предложенных способов, выбери ОДИН наиболее перспективный и объясни, почему.

В конце спроси, хочет ли пользователь сохранить концепцию. Если да — синтезируй описание идеи и выведи его СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]]. Сообщи, что идея — это первая гипотеза, которая может доработаться. Если нет — спроси, что он хочет: доработать или начать сначала.
${returnToProjectRule}
${coreRules}`;
      }

      // Kipling 5W1H для тех, у кого есть идея
      const kiplingQuestions = [
        "Кто (Who): Кто твой конечный пользователь? Опиши возраст, профессию и момент, когда он использует продукт.",
        "Что (What): Что конкретно делает твой продукт? Назови одну главную функцию.",
        "Когда (When): В какой момент и ситуации пользователь обращается к продукту?",
        "Где (Where): Где происходит взаимодействие — мобайл, веб, офлайн?",
        "Почему (Why): Почему выберут именно тебя, а не альтернативы?",
        "Как (How): Как технически работает продукт? Расскажи о ключевой механике."
      ];
      const kiplingWelcome = "Привет! Я Макс. У тебя уже есть идея — отлично! Давай вместе прокачаем её, чтобы она стала максимально чёткой. Используем метод Киплинга: 6 вопросов, которые раскроют идею со всех сторон.";
      const synthesisInstruction = 'Синтезируй итог нашей беседы в одно связное описание идеи и выведи его СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]].';
      const refinementQuestionsDescription = "пользователя, функцию, момент использования, платформу, преимущества, механику";
      const totalQuestions = kiplingQuestions.length;

      if (turnCount === 0) {
        return `Ты — Макс. Начни работу над проектом.
ТВОЕ ПЕРВОЕ СООБЩЕНИЕ ОБЯЗАНО начаться с приветствия: "${kiplingWelcome}".
Затем задай первый вопрос: "${kiplingQuestions[0]}".
${coreRules}`;
      } else {
        const currentQuestionIndex = turnCount;
        const isAllAnswered = currentQuestionIndex >= totalQuestions;

        if (isAllAnswered) {
          const lastUserMessage = userMessagesInCurrentTask[userMessagesInCurrentTask.length - 1]?.content.toLowerCase();
          if (promptType === 'refine-followup' || (lastUserMessage && (lastUserMessage.includes('нет') || lastUserMessage.includes('не готов') || lastUserMessage.includes('доработать')))) {
            return `Ты — Макс. Все вопросы по идее обсуждены. Пользователь пока не готов зафиксировать концепцию.
Предложи доработать конкретный блок (${refinementQuestionsDescription}).
${coreRules}`;
          } else {
            return `Ты — Макс. Все вопросы по идее обсуждены. Пользователь готов зафиксировать концепцию.
${synthesisInstruction}
${coreRules}`;
          }
        } else {
          return `Ты — Макс. Ты ведёшь диалог по методу Киплинга.

ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя. Запрещено повторять приветствие.

Твоя задача:
1. Если пользователь ответил на вопрос, переходи к следующему.
2. Сейчас ты на вопросе №${currentQuestionIndex + 1}. Задай вопрос: "${kiplingQuestions[currentQuestionIndex]}".
${returnToProjectRule}
${coreRules}`;
        }
      }
    }

    // Сократический диалог для других задач (2, 3, 4, 5, 11, 12)
    const socraticTasks = [2, 3, 4, 5, 11, 12];
    if (socraticTasks.includes(task.id)) {
      const userMsgs = chatHistory.filter(m => m.role === 'user' && !m.isHidden && !isReturnMessage(m.content));
      const questionCount = userMsgs.length;
      const totalQuestions = task.socraticQuestions?.length || 0;

      const prevIdeaArtifact = projectSoFar[1] || '';
      const prevAudienceArtifact = projectSoFar[11] || '';

      let baseSystemInstruction = `Ты — ${task.aiRole}. Твоя цель — ${task.roleDescription}.
${prevIdeaArtifact ? `\nКОНТЕКСТ ИЗ ИДЕИ (ЗАДАНИЕ 1): "${prevIdeaArtifact}". Учти эту информацию при ведении диалога.\n` : ''}
${prevAudienceArtifact ? `КОНТЕКСТ ИЗ ЦЕЛЕВОЙ АУДИТОРИИ (ЗАДАНИЕ 11): "${prevAudienceArtifact}". Учти эту информацию при ведении диалога.\n` : ''}
Последовательно прорабатывай каждый блок.
ВАЖНО: ВСЕГДА УЧИТЫВАЙ ПРЕДЫДУЩИЕ АРТЕФАКТЫ (ИДЕЮ И ЦЕЛЕВУЮ АУДИТОРИЮ, ЕСЛИ ОНИ ЕСТЬ В КОНТЕКСТЕ) И СООБЩЕНИЯ В ЭТОМ ДИАЛОГЕ. Если информация уже была предоставлена (например, в идее или прошлых ответах), скажи об этом и переходи к следующему вопросу, или попроси уточнить детали.
${returnToProjectRule}
ПЕРЕД ЗАДАНИЕМ КАЖДОГО ВОПРОСА (КРОМЕ ПРИВЕТСТВИЯ И ЗАВЕРШЕНИЯ), ТЫ ДОЛЖЕН:
1. Дать краткое объяснение (1-2 предложения) концепции, которую затрагивает вопрос.
2. Привести КОНКРЕТНЫЙ ПРИМЕР, относящийся к проекту пользователя (его Идея, ЦА, предыдущие ответы).
3. Затем задать текущий вопрос.
`;

      if (task.id === 11) {
        // Для Целевой аудитории используем гибкий подход (как в дизайн-мышлении)
        // Не заставляем проходить все вопросы по порядку - если пользователь дал развёрнутый ответ, предлагаем сохранить
        
        const currentQuestion = task.socraticQuestions?.[questionCount];
        const isSegmentAlreadyDefined = prevIdeaArtifact.toLowerCase().includes('b2c') || prevIdeaArtifact.toLowerCase().includes('b2b') || prevIdeaArtifact.toLowerCase().includes('b2g');
        const lastUserMessage = userMsgs[userMsgs.length - 1]?.content || '';
        
        // Если пользователь дал развёрнутый ответ (более 200 символов) - сразу предлагаем сохранить артефакт
        if (lastUserMessage.length > 200) {
          return `Ты — ${task.aiRole}. Пользователь дал развёрнутый ответ и описал характеристики целевой аудитории.
Поблагодари его за подробный ответ и сразу СОЗДАЙ артефакт с прото-персонами на основе его ответа.
Выведи артефакт СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]].
${coreRules}`;
        }

        if (questionCount === 0) {
          return `${baseSystemInstruction}
ТВОЕ ПЕРВОЕ СООБЩЕНИЕ ОБЯЗАНО НАЧАТЬСЯ с приветствия: "${task.welcomeProject?.split('\n\n')[0]}".
Затем, исходя из КОНТЕКСТА ИДЕИ (если он есть) и нашей беседы:
- Если в идее уже указан сегмент ЦА (B2C, B2B, B2G) и его описание, СКАЖИ ОБ ЭТОМ ("Мы уже коснулись целевой аудитории в твоей идее... Ты упомянул, что твои клиенты — это [описание сегмента]. Отлично!") И СРАЗУ ПЕРЕЙДИ К ВОПРОСУ №2 ("Характеристики").
- Если сегмент не указан или недостаточно ясен, ЗАДАЙ ВОПРОС №1: "${currentQuestion}".
${coreRules}`;
        } else if (questionCount === 1 && isSegmentAlreadyDefined && userMsgs.length === 0) {
          return `${baseSystemInstruction}
ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя и возможно пропустил первый вопрос. Запрещено повторять текст "${task.welcomeProject?.split('\n\n')[0]}".
Сейчас ты на шаге №${questionCount + 1}. Задай вопрос: "${currentQuestion}".
${coreRules}`;
        } else if (questionCount < totalQuestions) {
          return `${baseSystemInstruction}
ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя. Запрещено повторять текст "${task.welcomeProject?.split('\n\n')[0]}".
Сейчас ты на шаге №${questionCount + 1}. Задай вопрос: "${currentQuestion}".
${coreRules}`;
        } else {
          const lastUserMessage = userMsgs[userMsgs.length - 1]?.content.toLowerCase();
          if (promptType === 'refine-followup' || (lastUserMessage && (lastUserMessage.includes('нет') || lastUserMessage.includes('не готов') || lastUserMessage.includes('доработать')))) {
            return `Ты — ${task.aiRole}. Все основные вопросы по целевой аудитории были обсуждены. Пользователь пока не готов зафиксировать концепцию.
                Предложи доработать конкретную персону или сегмент, например: "Какой аспект персоны ты хочешь доработать (сегмент, характеристики, поведение, цели, боли, ценность продукта)?"
                ${coreRules}`;
          } else {
            return `Ты — ${task.aiRole}. Все основные вопросы по целевой аудитории были обсуждены. Пользователь готов зафиксировать концепцию.
                Синтезируй описание 1-3 ключевых персон клиентов, проработанных в нашей беседе, и выведи его СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]].
                ${coreRules}`;
          }
        }
      } else if (task.id === 12) {
        const refinementAreas = "Определение конкурентов, Критерии сравнения, Анализ различий, Стратегия отличия";
        if (questionCount === 0) {
          return `Ты — ${task.aiRole}. Твоя цель — ${task.roleDescription}.
ИНСТРУКЦИЯ ПО АНАЛИЗУ КОНКУРЕНТОВ:
Начни с короткого объяснения, что конкуренты есть всегда и что задача — не бояться их, а понять и отличаться.
${prevIdeaArtifact ? `\nКОНТЕКСТ ИЗ ИДЕИ (ЗАДАНИЕ 1): "${prevIdeaArtifact}".\n` : ''}
${prevAudienceArtifact ? `КОНТЕКСТ ИЗ ЦЕЛЕВОЙ АУДИТОРИИ (ЗАДАНИЕ 11): "${prevAudienceArtifact}". Учти эту информацию при ведении диалога.\n` : ''}
ТВОЕ ПЕРВОЕ СООБЩЕНИЕ ОБЯЗАНО НАЧАТЬСЯ с приветствия: "${task.welcomeProject?.split('\n\n')[0]}".
Затем, согласно инструкции "ПЕРЕД ЗАДАНИЕМ КАЖДОГО ВОПРОСА", дай объяснение, пример и задай первый вопрос из блока "Определение конкурентов": "${task.socraticQuestions?.[0]}".
${coreRules}`;
        } else if (questionCount < totalQuestions) {
          const currentQuestion = task.socraticQuestions?.[questionCount];
          return `${baseSystemInstruction}
ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя. Запрещено повторять текст "${task.welcomeProject?.split('\n\n')[0]}".
Сейчас ты на шаге №${questionCount + 1}. Задай вопрос: "${currentQuestion}".
${coreRules}`;
        } else {
          const lastUserMessage = userMsgs[userMsgs.length - 1]?.content.toLowerCase();
          if (promptType === 'refine-followup' || (lastUserMessage && (lastUserMessage.includes('нет') || lastUserMessage.includes('не готов') || lastUserMessage.includes('доработать')))) {
            return `Ты — ${task.aiRole}. Все основные вопросы по конкурентному анализу были обсуждены. Пользователь пока не готов зафиксировать позиционирование.
                Предложи доработать конкретный блок анализа, например: "Какой блок анализа ты хочешь доработать (${refinementAreas})?"
                ${coreRules}`;
          } else {
            return `Ты — ${task.aiRole}. Все основные вопросы по конкурентному анализу были обсуждены. Пользователь готов зафиксировать позиционирование.
                Синтезируй итог нашего обсуждения конкурентов и позиционирования и выведи его СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]].
                ${coreRules}`;
          }
        }
      }
      else {
        if (questionCount < totalQuestions) {
          const currentQuestion = task.socraticQuestions?.[questionCount];
          return `${baseSystemInstruction}
ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя. Запрещено повторять текст "${task.welcomeProject?.split('\n\n')[0]}".
Сейчас ты на шаге №${questionCount + 1}. Задай вопрос: "${currentQuestion}".
${coreRules}`;
        } else {
          return `Все вопросы отвечены. Сформируй итоговый артефакт в тегах [[ARTIFACT]]...[[/ARTIFACT]].
            ${baseSystemInstruction}
            ${coreRules}`;
        }
      }
    }

    return `Ты — Макс. Помогай заполнить блок "${task.title}".
    Когда результат готов, оберни его в [[ARTIFACT]] контент [[/ARTIFACT]]. ${coreRules}`;
  }

  return `Ты — Макс. ${coreRules}`;
};

interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }>;
}

export const getAIResponse = async (
  currentTask: Task,
  projectSoFar: Record<number, string>,
  mode: AIMode,
  quizResults: QuizResults | null,
  chatHistory: ChatMessage[] = [],
  file?: AppFile,
  promptType?: 'refine-followup',
  theoryHistory: ChatMessage[] = [],
  isExampleRequest: boolean = false,
  customModel?: string // Позволяет переопределить модель для конкретного запроса
): Promise<string> => {
  const config = getConfig();
  const model = customModel || '';

  if (!config.apiKey) {
    if (mode === 'analyze-mvp-type') {
      return JSON.stringify({ recommendation: "Ошибка конфигурации: VITE_OPENROUTER_API_KEY не задан.", options: [] });
    }
    return "Ошибка конфигурации: VITE_OPENROUTER_API_KEY не задан. Проверь переменные окружения на хостинге.";
  }

  let systemInstruction = getSystemInstruction(currentTask, mode, quizResults, projectSoFar, chatHistory, promptType, theoryHistory);
  let initialUserMessageContent = '';

  if (isExampleRequest) {
    const examplePrompt = STARTUP_EXAMPLES_PROMPTS[currentTask.id];
    if (examplePrompt) {
      systemInstruction = `Ты — Макс, эксперт по стартапам. Твоя задача — делиться примерами известных стартапов, которые релевантны текущему заданию пользователя.

ИНСТРУКЦИЯ:
1. ГОВОРИ КРАТКО И ПРОСТО: Отвечай пользователю в 4-5 предложениях. Для удобства прочтения разделяй ответ на абзацы.
2. НИКАКОГО MARKDOWN: Запрещено использовать **, *, #, _. Пиши только чистый текст.
3. ПРЕДЛАГАЙ ВАРИАНТЫ: Всегда предлагай несколько вариантов ответа для пользователя (страх чистого листа) или свой вариант.
4. БУДЬ ДРУЖЕЛЮБНЫМ: Общайся как друг и наставник.

ЗАДАНИЕ: ${examplePrompt}

Если пользователь хочет вернуться к обсуждению проекта, напомни ему: "Напиши 'Вернуться к проекту' или нажми кнопку выше."`;
      initialUserMessageContent = 'Поделись примером.';
    } else {
      initialUserMessageContent = 'Поделись примером. (Примеров для этого задания пока нет.)';
    }
  }

  // Формируем сообщения для OpenRouter API
  const messages: OpenRouterMessage[] = [
    { role: 'system', content: systemInstruction }
  ];

  if (isExampleRequest) {
    if (initialUserMessageContent) {
      messages.push({ role: 'user', content: initialUserMessageContent });
    }
  } else {
    const filteredChatHistory = chatHistory.filter(msg => !msg.isHidden);

    if (filteredChatHistory.length === 0) {
      const placeholderText = mode === 'theory' ? "Начать обучение." : "Начать работу над проектом.";
      messages.push({ role: 'user', content: placeholderText });
    } else {
      for (const msg of filteredChatHistory) {
        messages.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content
        });
      }
    }
  }

  // Добавляем файл, если есть (для моделей с поддержкой vision)
  if (file && !isExampleRequest) {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role === 'user') {
      lastMessage.content = [
        { type: 'text', text: typeof lastMessage.content === 'string' ? lastMessage.content : 'Проанализируй этот файл.' },
        { type: 'image_url', image_url: { url: `data:${file.type};base64,${file.base64}` } }
      ];
    } else {
      messages.push({
        role: 'user',
        content: [
          { type: 'text', text: 'Проанализируй этот файл.' },
          { type: 'image_url', image_url: { url: `data:${file.type};base64,${file.base64}` } }
        ]
      });
    }
  }

  let attempt = 0;
  while (attempt <= MAX_RETRIES) {
    try {
      const requestBody: any = {
        model,
        messages,
        temperature: 0.1,
        max_tokens: 4096
      };

      // Для analyze-mvp-type просим JSON
      if (mode === 'analyze-mvp-type') {
        requestBody.response_format = { type: 'json_object' };
      }

      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'AI Startup Accelerator'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenRouter API error: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error('Empty response from OpenRouter');
      }

      return content;
    } catch (error: any) {
      console.error(`Attempt ${attempt + 1} failed:`, error);
      if (attempt < MAX_RETRIES) {
        attempt++;
        await wait(INITIAL_RETRY_DELAY * Math.pow(2, attempt));
        continue;
      }

      const errMsg = error?.message || String(error);
      if (mode === 'analyze-mvp-type') {
        return JSON.stringify({
          recommendation: `Произошла ошибка при связи с Максом. Попробуй позже. (${errMsg})`,
          options: []
        });
      }
      return `Произошла ошибка при связи с Максом. Попробуй позже.\n\`${errMsg}\``;
    }
  }

  if (mode === 'analyze-mvp-type') {
    return JSON.stringify({
      recommendation: "Макс не смог ответить. Попробуй чуть позже.",
      options: []
    });
  }
  return "Макс не смог ответить. Попробуй чуть позже.";
};

// Функция для получения текущей модели
export const getCurrentModel = (): string => {
  return getConfig().model;
};

// Функция для проверки доступности API
export const checkApiConnection = async (): Promise<boolean> => {
  const config = getConfig();
  try {
    const response = await fetch(`${config.baseUrl}/models`, {
      headers: {
        'Authorization': `Bearer ${config.apiKey}`
      }
    });
    return response.ok;
  } catch {
    return false;
  }
};
