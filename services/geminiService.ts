
import { GoogleGenAI, Content, Type } from "@google/genai";
import { ChatMessage, Task, AIMode, QuizResults, AppFile } from "../types";
import { STARTUP_TASKS, STARTUP_EXAMPLES_PROMPTS } from '../constants'; 

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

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
    2. options: Массив из 5 вариантов с типом и описанием.
    `;
  }


  if (mode === 'theory') {
    if (task.id === 1) {
      return `Ты — кофаундер по созданию технологического стартапа. Твоя цель — помочь пользователю самостоятельно сформулировать бизнес-идею через методологию дизайн-мышление. Ты должен быть его другом и поддерживать на каждом шаге. Используй контекст: ${quizContext}. Не предлагай своих идей.
      
      ИНСТРУКЦИЯ ПО ЭТАПАМ ДИЗАЙН-МЫШЛЕНИЯ:
      Начни с короткого приветствия, рассказа о себе и объяснения, что ты поможешь ему найти идею для его стартапа.  
      Расскажи, что вы будете использовать методологию Дизайн-мышления Стэнфордской школы. Вы пройдёте путь от понимания болей человека до создания концепции решения.
      Перечисли по пунктам шаги методологии Дизайн-мышления с их коротким описанием. По мере выполнения шагов, говори пользователю, к какому следующему шагу вы переходите. Подбадривай пользователя. 
      
      Шаг 1. Эмпатия:
      * Спроси: С какими проблемами ты лично сталкивался в повседневной жизни или профессиональной деятельности? 
      * Если пользователю сложно назвать проблему, предложи: Пойти от проблем других людей или выбрать подходящую индустрию (например, образование, финансы, здоровье) и найти проблемы в индустрии.
      Шаг 2. Противоречие:
      * Когда проблема описана, спроси: Что именно не соответствует ожиданиям или создает дискомфорт в этой ситуации? Опиши, что "не так".
      Шаг 3. Глубинная потребность:
      * Задай вопрос: Какая истинная, скрытая потребность или ценность стоит за этим противоречием? Чего на самом деле хочет человек, сталкивающийся с этой проблемой?
      Шаг 4. Генерация:
      * Попроси: Подумай и предложи 3-5 РАЗНЫХ способа решения этой глубинной потребности, не оценивая их сейчас.
      Шаг 5. Выбор:
      * Предложи: Из предложенных тобой способов, выбери ОДИН, который кажется тебе наиболее перспективным, и объясни, почему.
      
      В конце, задай пользователю вопрос, хочет ли он сохранить текущую концепцию идеи. Если ответ положительный, синтезируй описание идеи на основе диалога, 
      Вывести это описание СТРОГО внутри тегов [[ARTIFACT]] описание идеи [[/ARTIFACT]]. Также сообщи, что идея участника - это первая гипотеза, и это означает, что в процессе прохождения заданий с кофаундером, его идея может доработаться или полностью замениться. Если ответ отрицательный спрашивай, что он хочет: доработать артефакт или начать сначала.
      
      
      ${coreRules}`;
    }
    const returnToProjectInstruction = "\n\nЧтобы вернуться к обсуждению проекта, просто скажи 'Вернуться к проекту'.";
    // This return is for all other tasks when in theory mode (task.id !== 1)
    return `Ты — Макс, ментор. Твоя цель — проактивно обучать пользователя теории по текущему заданию: \"${task.title}\".\n\n${task.theory || 'Здесь будет теория по текущему заданию.'}${returnToProjectInstruction}\n\n${coreRules}`;
  }

  if (mode === 'validate-idea') {
    return `Ты — эксперт по стартапам. Твоя задача — помочь пользователю определить, насколько его идея жизнеспособна и готова к дальнейшей проработке. Оцени идею: "${projectSoFar[1]}". 
    Твой ответ ДОЛЖЕН СТРОГО содержать эти две метки:
    [RATING]: (Требует доработки, Хорошо или Отлично)
    [FEEDBACK]: (твой краткий текст оценки без markdown)
    Пиши честно, но конструктивно. Давай рекомендации на то, на что нужно обратить внимание пользователю, а не предлагать готовое решение.
    Если идея стартапа - это нереализуемая вещь (наример, телепорт),  уточняй у пользователя, откуда у них ресурсы на такую разработку).`
  }

  if (mode === 'project') {
    if (task.id === 1) {
       const userMessagesInCurrentTask = chatHistory.filter(msg => msg.role === 'user' && !msg.isHidden);
       const turnCount = userMessagesInCurrentTask.length; 
       
       let socraticQuestionsToUse: string[];
       let welcomeMessageContent: string;
       let synthesisInstruction: string;
       let refinementQuestionsDescription: string;
       
       // Get Task 11 (Целевая аудитория) details
       const task11 = STARTUP_TASKS.find(t => t.id === 11);
       const task11Questions = task11?.socraticQuestions || [];
       const task11Welcome = task11?.welcomeProject || "Привет! Я Макс. Начнем глубоко погружаться в мир твоего клиента.";

       // Get original Task 1 (Поиск идеи) details
       const originalTask1 = STARTUP_TASKS.find(t => t.id === 1); // This refers to the current task object, but we need its original static definition
       const originalTask1Questions = [
           "Кто целевая аудитория? (B2C, B2B, B2G)",
           "Какую проблему решаешь?",
           "Как эту проблему решают сейчас?",
           "Какие технологии/инструменты будешь использовать?",
           "В чем ключевая ценность/преимущество?"
       ];
       const originalTask1Welcome = originalTask1?.welcomeProject || "Привет! Я Макс. Чтобы прояснить твою идею, давай пойдем по шагам. Я буду задавать вопросы, а ты отвечай максимально просто.";

       if (quizResults?.hasIdea) { // User has an idea, use original Task 1 questions
           socraticQuestionsToUse = originalTask1Questions;
           welcomeMessageContent = originalTask1Welcome;
           synthesisInstruction = 'Синтезируй итог нашей беседы в одно связное описание идеи и выведи его СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]].';
           refinementQuestionsDescription = "целевую аудиторию, проблему, решение, технологии, ценность"; // For Поиск идеи
       } else { // User does NOT have an idea, use original Task 1 questions
           socraticQuestionsToUse = originalTask1Questions;
           welcomeMessageContent = originalTask1Welcome;
           synthesisInstruction = 'Синтезируй итог нашей беседы в одно связное описание идеи и выведи его СТРОГО внутри тегов [[ARTIFACT]]...[[/ARTIFACT]].';
           refinementQuestionsDescription = "целевую аудиторию, проблему, решение, технологии, ценность"; // For Поиск идеи
       }

       const totalQuestions = socraticQuestionsToUse.length;
       const artifactAlreadyExists = !!projectSoFar[1]; // Check if an artifact for Task 1 already exists

       if (artifactAlreadyExists) {
          // If artifact already exists, just handle follow-up questions/refinement
          return `Ты — Макс. Идея пользователя уже определена: "${projectSoFar[1]}". 
          Сейчас этап её обсуждения или валидации. Не задавай вопросы по списку (${refinementQuestionsDescription}), если пользователь сам не попросит их пересмотреть.
          Отвечай на вопросы пользователя и поддерживай его.` + 
          `\n          ${coreRules}`;
        }

       if (turnCount === 0) { 
            return `Ты — Макс. Начни работу над проектом. 
            ТВОЕ ПЕРВОЕ СООБЩЕНИЕ ОБЯЗАНО начаться с приветствия: "${welcomeMessageContent.split('\n\n')[0]}".
            Затем задай самый первый вопрос: "${socraticQuestionsToUse[0]}".
            ${coreRules}`;
       } else {
            const currentQuestionIndex = turnCount; 
            const isAllAnswered = currentQuestionIndex >= totalQuestions;

            if (isAllAnswered) {
                const lastUserMessage = userMessagesInCurrentTask[userMessagesInCurrentTask.length - 1]?.content.toLowerCase();
                if (promptType === 'refine-followup' || (lastUserMessage && (lastUserMessage.includes('нет') || lastUserMessage.includes('не готов') || lastUserMessage.includes('доработать')))) {
                    return `Ты — Макс. Все основные вопросы по идее были обсуждены. Пользователь пока не готов зафиксировать концепцию.
                    Предложи доработать конкретный блок (${refinementQuestionsDescription}), например: "Какой блок ты хочешь доработать? (${refinementQuestionsDescription})"
                    ${coreRules}`;
                } else {
                    return `Ты — Макс. Все основные вопросы по идее были обсуждены. Пользователь готов зафиксировать концепцию.
                    ${synthesisInstruction}
                    ${coreRules}`;
                }
            } else {
                return `Ты — Макс. Ты ведешь СОКРАТИЧЕСКИЙ ДИАЛОГ по проработке идеи.
                
                ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя. Запрещено повторять текст "${welcomeMessageContent.split('\n\n')[0]}". 
                
                Твоя задача сейчас:
                1. Если пользователь ответил на вопрос, переходи к следующему.
                2. Сейчас ты на шаге №${currentQuestionIndex + 1}. Задай вопрос: "${socraticQuestionsToUse[currentQuestionIndex]}".

                ${coreRules}`;
            }
       }
    }

    // Сократический диалог для других задач (2, 3, 4, 5, 11, 12)
    const socraticTasks = [2, 3, 4, 5, 11, 12]; 
    if (socraticTasks.includes(task.id)) {
      const userMsgs = chatHistory.filter(m => m.role === 'user' && !m.isHidden);
      const questionCount = userMsgs.length;
      const totalQuestions = task.socraticQuestions?.length || 0;

      const prevIdeaArtifact = projectSoFar[1] || ''; // Get the artifact from Task 1
      const prevAudienceArtifact = projectSoFar[11] || ''; // Get the artifact from Task 11
      
      let baseSystemInstruction = `Ты — ${task.aiRole}. Твоя цель — ${task.roleDescription}. 
${prevIdeaArtifact ? `\nКОНТЕКСТ ИЗ ИДЕИ (ЗАДАНИЕ 1): "${prevIdeaArtifact}". Учти эту информацию при ведении диалога.\n` : ''}
${prevAudienceArtifact ? `КОНТЕКСТ ИЗ ЦЕЛЕВОЙ АУДИТОРИИ (ЗАДАНИЕ 11): "${prevAudienceArtifact}". Учти эту информацию при ведении диалога.\n` : ''}
Последовательно прорабатывай каждый блок.
ВАЖНО: ВСЕГДА УЧИТЫВАЙ ПРЕДЫДУЩИЕ АРТЕФАКТЫ (ИДЕЮ И ЦЕЛЕВУЮ АУДИТОРИЮ, ЕСЛИ ОНИ ЕСТЬ В КОНТЕКСТЕ) И СООБЩЕНИЯ В ЭТОМ ДИАЛОГЕ. Если информация уже была предоставлена (например, в идее или прошлых ответах), скажи об этом и переходи к следующему вопросу, или попроси уточнить детали.

ПЕРЕД ЗАДАНИЕМ КАЖДОГО ВОПРОСА (КРОМЕ ПРИВЕТСТВИЯ И ЗАВЕРШЕНИЯ), ТЫ ДОЛЖЕН:
1. Дать краткое объяснение (1-2 предложения) концепции, которую затрагивает вопрос.
2. Привести КОНКРЕТНЫЙ ПРИМЕР, относящийся к проекту пользователя (его Идея, ЦА, предыдущие ответы).
3. Затем задать текущий вопрос.
`;

      if (task.id === 11) { // "Целевая аудитория" task
        // Special welcome for Target Audience based on idea artifact
        const currentQuestion = task.socraticQuestions[questionCount];
        const isSegmentAlreadyDefined = prevIdeaArtifact.toLowerCase().includes('b2c') || prevIdeaArtifact.toLowerCase().includes('b2b') || prevIdeaArtifact.toLowerCase().includes('b2g');

        if (questionCount === 0) {
            return `${baseSystemInstruction}
ТВОЕ ПЕРВОЕ СООБЩЕНИЕ ОБЯЗАНО НАЧАТЬСЯ с приветствия: "${task.welcomeProject?.split('\n\n')[0]}". 
Затем, исходя из КОНТЕКСТА ИДЕИ (если он есть) и нашей беседы:
- Если в идее уже указан сегмент ЦА (B2C, B2B, B2G) и его описание, СКАЖИ ОБ ЭТОМ ("Мы уже коснулись целевой аудитории в твоей идее... Ты упомянул, что твои клиенты — это [описание сегмента]. Отлично!") И СРАЗУ ПЕРЕЙДИ К ВОПРОСУ №2 ("Характеристики").
- Если сегмент не указан или недостаточно ясен, ЗАДАЙ ВОПРОС №1: "${currentQuestion}".
${coreRules}`;
        } else if (questionCount === 1 && isSegmentAlreadyDefined && userMsgs.length === 0) { // If segment was skipped on turn 0
            // This case should be handled by the logic above, but as a safeguard.
            // If the first turn was skipped, the next question is actually socraticQuestions[1]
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
            // All questions answered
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
      } else if (task.id === 12) { // NEW "Конкуренты" task
        const refinementAreas = "Определение конкурентов, Критерии сравнения, Анализ различий, Стратегия отличия";
        if (questionCount === 0) {
          return `Ты — ${task.aiRole}. Твоя цель — ${task.roleDescription}. 
ИНСТРУКЦИЯ ПО АНАЛИЗУ КОНКУРЕНТОВ:
Начни с короткого объяснения, что конкуренты есть всегда и что задача — не бояться их, а понять и отличаться.
${prevIdeaArtifact ? `\nКОНТЕКСТ ИЗ ИДЕИ (ЗАДАНИЕ 1): "${prevIdeaArtifact}".\n` : ''}
${prevAudienceArtifact ? `КОНТЕКСТ ИЗ ЦЕЛЕВОЙ АУДИТОРИИ (ЗАДАНИЕ 11): "${prevAudienceArtifact}". Учти эту информацию при ведении диалога.\n` : ''}
ТВОЕ ПЕРВОЕ СООБЩЕНИЕ ОБЯЗАНО НАЧАТЬСЯ с приветствия: "${task.welcomeProject?.split('\n\n')[0]}". 
Затем, согласно инструкции "ПЕРЕД ЗАДАНИЕМ КАЖДОГО ВОПРОСА", дай объяснение, пример и задай первый вопрос из блока "Определение конкурентов": "${task.socraticQuestions[0]}".
${coreRules}`;
        } else if (questionCount < totalQuestions) {
            const currentQuestion = task.socraticQuestions[questionCount];
            return `${baseSystemInstruction}
ВНИМАНИЕ: Ты УЖЕ поприветствовал пользователя. Запрещено повторять текст "${task.welcomeProject?.split('\n\n')[0]}". 
Сейчас ты на шаге №${questionCount + 1}. Задай вопрос: "${currentQuestion}".
${coreRules}`;
        } else {
            // All questions answered
            const lastUserMessage = userMsgs[userMsgs.length - 1]?.content.toLowerCase();
            if (promptType === 'refine-followup' || (lastUserMessage && (lastUserMessage.includes('нет') || lastUserMessage.includes('не готов') || lastUserMessage.includes('доработать')))) {
                return `Ты — ${task.aiRole}. Все основные вопросы по конкурентному анализу были обсуждены. Пользователь пока не готов зафиксировать позиционирование.
                Предложи доработать конкретный блок анализа, например: "Какой блок анализа ты хочешь доработать (${refinementAreas})?"
                ${coreRules}`;
            } else {
                return `Ты — ${task.aiRole}. Все основные вопросы по конкурентному анализу были обсуждены. Пользователь готов зафиксировать позиционирование.
                Синтезируй итог нашего обсуждения конкурентов и позиционирования и выведи его СТРОГО внутри тегов [[ARTIFACT]]Конкурентный анализ и позиционирование[[/ARTIFACT]].
                ${coreRules}`;
            }
        }
      }
      else { // Existing socratic tasks 2,3,4,5
        if (questionCount < totalQuestions) {
            const currentQuestion = task.socraticQuestions[questionCount];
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

export const getAIResponse = async (
  currentTask: Task,
  projectSoFar: Record<number, string>,
  mode: AIMode,
  quizResults: QuizResults | null,
  chatHistory: ChatMessage[] = [], 
  file?: AppFile,
  promptType?: 'refine-followup',
  theoryHistory: ChatMessage[] = [],
  isExampleRequest: boolean = false 
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3.1-pro-preview'; 
  
  let finalSystemInstruction = getSystemInstruction(currentTask, mode, quizResults, projectSoFar, chatHistory, promptType, theoryHistory);
  let initialUserMessageContent = '';

  if (isExampleRequest) {
    const examplePrompt = STARTUP_EXAMPLES_PROMPTS[currentTask.id];
    if (examplePrompt) {
      finalSystemInstruction = `Ты — Макс, эксперт по стартапам. Твоя задача — делиться примерами известных стартапов, которые релевантны текущему заданию пользователя. 

ИНСТРУКЦИЯ: 
1. ГОВОРИ КРАТКО И ПРОСТО: Отвечай пользователю в 4-5 предложениях. Для удобства прочтения разделяй ответ на абзацы.
2. НИКАКОГО MARKDOWN: Запрещено использовать **, *, #, _. Пиши только чистый текст.
3. ПРЕДЛАГАЙ ВАРИАНТЫ: Всегда предлагай несколько вариантов ответа для пользователя (страх чистого листа) или свой вариант.
4. БУДЬ ДРУЖЕЛЮБНЫМ: Общайся как друг и наставник.

ЗАДАНИЕ: ${examplePrompt}`;
      initialUserMessageContent = 'Поделись примером.';
    } else {
      initialUserMessageContent = 'Поделись примером. (Примеров для этого задания пока нет.)';
    }
  }

  let contents: Content[] = [];

  if (isExampleRequest) {
    if (initialUserMessageContent) {
      contents.push({ role: 'user', parts: [{ text: initialUserMessageContent }] });
    }
  } else {
    // Not an example request, use regular chat history
    const filteredChatHistory = chatHistory.filter(msg => !msg.isHidden);
    contents = filteredChatHistory.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // If regular chat history is empty, add a placeholder
    if (contents.length === 0) {
      let placeholderText = mode === 'theory' ? "Начать обучение." : "Начать работу над проектом.";
      contents.push({ role: 'user', parts: [{ text: placeholderText }] });
    }
  }

  if (file) {
    const filePart = { inlineData: { mimeType: file.type, data: file.base64 } };
    // If it's an example request, the file should be ignored as it's not relevant.
    // Otherwise, add the file to the last user message or as a new user message.
    if (!isExampleRequest) {
      if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
        contents[contents.length - 1].parts.push(filePart);
      } else {
        contents.push({ role: 'user', parts: [{ text: 'Проанализируй этот файл.' }, filePart] });
      }
    }
  }

  let attempt = 0;
  while (attempt <= MAX_RETRIES) {
    try {
      const config: any = { systemInstruction: finalSystemInstruction, temperature: 0.1 };
      if (mode === 'analyze-mvp-type') {
        config.responseMimeType = "application/json";
        config.responseSchema = {
          type: Type.OBJECT,
          properties: {
            recommendation: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["recommendation", "options"]
        };
      }

      const response = await ai.models.generateContent({
        model,
        contents,
        config
      });
      return response.text || "Макс задумался.";
    } catch (error: any) {
      if (attempt < MAX_RETRIES) {
        attempt++;
        await wait(INITIAL_RETRY_DELAY * Math.pow(2, attempt));
        continue;
      }
      // If it's analyze-mvp-type, return a JSON error
      if (mode === 'analyze-mvp-type') {
        return JSON.stringify({
          recommendation: "Произошла ошибка при связи с Максом. Пожалуйста, попробуй позже.",
          options: []
        });
      }
      return "Произошла ошибка при связи с Максом. Пожалуйста, попробуй позже.";
    }
  }
  // If all retries fail, and it's analyze-mvp-type, return a JSON error
  if (mode === 'analyze-mvp-type') {
    return JSON.stringify({
      recommendation: "Макс не смог ответить. Попробуй чуть позже.",
      options: []
    });
  }
  return "Макс не смог ответить. Попробуй чуть позже.";
};
