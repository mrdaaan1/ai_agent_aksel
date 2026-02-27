
import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import ChatInterface from './components/ChatInterface';
import SidebarArtifacts from './components/SidebarArtifacts';
import Quiz from './components/Quiz';
import ArtifactsView from './components/ArtifactsView';
import PrototypeView from './components/PrototypeView';
import ToolsView from './components/ToolsView';
import VideoContentView from './components/VideoContentView';
import AuthPage from './components/AuthPage';

import { STARTUP_TASKS } from './constants';
import { AppState, ChatMessage, AIMode, QuizResults, EvaluationResult, AppFile, AuthState, LLMModel } from './types';
import { getAIResponse, AVAILABLE_MODELS, fetchModelsFromOpenRouter } from './services/openRouterService';
import {
  getCurrentSession,
  onAuthStateChange,
  signOut,
  getUserProfile,
  saveArtifact,
  saveAppState,
  loadAppState,
  deleteAppState,
  deleteAllArtifacts,
  updateUserSelectedModel
} from './services/supabaseService';

const getSafeChatHistory = (
  chatHistories: Record<number, Record<string, ChatMessage[]>> | undefined,
  taskId: number,
  mode: string
): ChatMessage[] => {
  if (!chatHistories) return [];
  if (!chatHistories[taskId]) return [];
  return chatHistories[taskId][mode] || [];
};

const App: React.FC = () => {
  // Состояние авторизации
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    isLoading: true
  });
  const [availableModels, setAvailableModels] = useState<LLMModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [isStateInitialized, setIsStateInitialized] = useState(false);

  const initialAppState: AppState = {
    isPersonalized: false,
    quizResults: null,
    activeSection: 'presentation',
    currentInteractionMode: 'project',
    currentStepId: 1,
    completedSteps: [],
    projectData: {},
    evaluations: {},
    projectName: 'Новый Стартап',
    chatHistories: {
      1: { 'chat': [] }
    },
    isAutoGeneratingPrototype: false
  };

  const [state, setState] = useState<AppState>(initialAppState);

  // Инициализация: загрузка моделей и проверка сессии
  useEffect(() => {
    const initAuth = async () => {
      // Загружаем список доступных моделей с OpenRouter API
      const models = await fetchModelsFromOpenRouter();
      const resolvedModels = models.length > 0 ? models : AVAILABLE_MODELS;
      setAvailableModels(resolvedModels);

      // Дефолт — первая модель в отсортированном списке (первая бесплатная)
      const defaultModel = resolvedModels[0]?.id || '';

      // Проверяем текущую сессию
      const { user, session } = await getCurrentSession();
      if (user && session) {
        const profile = await getUserProfile(user.id);
        setAuthState({
          isAuthenticated: true,
          user: profile || { id: user.id, name: user.email?.split('@')[0] || 'User', email: user.email || '', created_at: new Date().toISOString() },
          isLoading: false
        });

        // Применяем сохранённую модель только если она есть в актуальном списке
        if (profile?.selected_model && resolvedModels.some(m => m.id === profile.selected_model)) {
          setSelectedModel(profile.selected_model);
        } else {
          // Нет сохранённой или устарела — берём первую из списка
          setSelectedModel(defaultModel);
          if (profile?.selected_model && defaultModel) {
            await updateUserSelectedModel(user.id, defaultModel);
          }
        }

        // Загружаем состояние из БД
        const savedState = await loadAppState(user.id);
        if (savedState) {
          setState(prev => ({
            ...prev,
            ...savedState,
            isAutoGeneratingPrototype: false
          }));
        }
        setIsStateInitialized(true);
      } else {
        // Нет сессии — выбираем первую модель из списка
        setSelectedModel(defaultModel);
        setAuthState({ isAuthenticated: false, user: null, isLoading: false });
        setIsStateInitialized(true);
      }
    };

    initAuth();

    // Подписка на изменения авторизации (только обновляем authState, модель уже задана в initAuth)
    const { data: { subscription } } = onAuthStateChange(async (user) => {
      if (user) {
        const profile = await getUserProfile(user.id);
        setAuthState({
          isAuthenticated: true,
          user: profile || { id: user.id, name: user.email?.split('@')[0] || 'User', email: user.email || '', created_at: new Date().toISOString() },
          isLoading: false
        });
      } else {
        setAuthState({ isAuthenticated: false, user: null, isLoading: false });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Обработчик выхода
  const handleSignOut = async () => {
    await signOut();
    setState(initialAppState);
    setIsStateInitialized(false);
    setAuthState({ isAuthenticated: false, user: null, isLoading: false });
  };

  // Обработчик успешной авторизации
  const handleAuthSuccess = async () => {
    const { user } = await getCurrentSession();
    if (user) {
      const profile = await getUserProfile(user.id);
      setAuthState({
        isAuthenticated: true,
        user: profile || { id: user.id, name: user.email?.split('@')[0] || 'User', email: user.email || '', created_at: new Date().toISOString() },
        isLoading: false
      });

      // Применяем сохранённую модель только если она есть в актуальном списке
      setAvailableModels(prev => {
        const firstModel = prev[0]?.id || '';
        if (profile?.selected_model && prev.some(m => m.id === profile.selected_model)) {
          setSelectedModel(profile.selected_model!);
        } else {
          setSelectedModel(firstModel);
        }
        return prev;
      });

      // Загружаем состояние из БД
      const savedState = await loadAppState(user.id);
      if (savedState) {
        setState(prev => ({
          ...prev,
          ...savedState,
          isAutoGeneratingPrototype: false
        }));
      }
      setIsStateInitialized(true);
    }
  };

  // Обработчик смены модели
  const handleModelChange = async (modelId: string) => {
    setSelectedModel(modelId);
    if (authState.isAuthenticated && authState.user) {
      await updateUserSelectedModel(authState.user.id, modelId);
    }
  };
  
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isValidationLoading, setIsValidationLoading] = useState(false);
  const [showArtifactsManager, setShowArtifactsManager] = useState(false);
  const [showToolsView, setShowToolsView] = useState(false);
  const [showVideoContent, setShowVideoContent] = useState(false);

  const handleOpenVideoContent = useCallback(() => {
    setShowVideoContent(true);
  }, []);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const currentTask = STARTUP_TASKS.find(t => t.id === state.currentStepId) || STARTUP_TASKS[0];

  // Define the sidebar toggle handler using useCallback
  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed(prev => !prev);
  }, []);

  // Сохранение состояния в Supabase (только после инициализации, чтобы не перезаписать загруженный state)
  useEffect(() => {
    if (isStateInitialized && authState.isAuthenticated && authState.user) {
      saveAppState(authState.user.id, state);
    }
  }, [state, authState.isAuthenticated, authState.user, isStateInitialized]);

  useEffect(() => {
    if (!state.isPersonalized) return;
    const history = getSafeChatHistory(state.chatHistories, state.currentStepId, 'chat');
    if (history.length === 0 && !isAiLoading) {
      handleSendMessage('', state.currentInteractionMode);
    }
  }, [state.currentStepId, state.currentInteractionMode, state.isPersonalized, isAiLoading]);

  // Триггер для предложения валидации идеи после сохранения артефакта первого шага
  // Теперь работает для любого активного режима на первом шаге
  useEffect(() => {
    if (!state.isPersonalized || state.currentStepId !== 1) return;
    const hasIdeaArtifact = !!state.projectData[1];
    const history = getSafeChatHistory(state.chatHistories, 1, 'chat');
    const hasValidationInHistory = (history || []).some(msg => msg.type === 'validation-result' || msg.type === 'validation-actions');
    const hasPromptInChat = (history || []).some(msg => msg.type === 'idea-validation-prompt');

    if (hasIdeaArtifact && !hasValidationInHistory && !hasPromptInChat) {
      const validationPromptMsg: ChatMessage = {
        id: 'idea-val-prompt-' + Date.now(),
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        type: 'idea-validation-prompt',
      };

      setState(prev => {
        const updatedHistories = { ...prev.chatHistories };
        const stepH = { ...(updatedHistories[1] || { 'chat': [] }) };
        stepH['chat'] = [...(stepH['chat'] || []), validationPromptMsg];
        updatedHistories[1] = stepH;
        return { ...prev, chatHistories: updatedHistories };
      });
    }
  }, [state.isPersonalized, state.currentStepId, state.projectData[1]]);

  const handleSendMessage = async (
    text: string,
    modeOverride?: AIMode,
    file?: AppFile,
    messageToMarkActionTakenId?: string,
    isExampleRequest?: boolean // Added new parameter
  ) => {
    setIsAiLoading(true);

    const isProactiveTrigger = text === '';
    const currentTaskId = state.currentStepId;

    // Детектируем намерение "вернуться к проекту"
    const isReturnToProject = !modeOverride &&
      text.toLowerCase().includes('вернуть') &&
      text.toLowerCase().includes('проект');

    // Определяем режим
    let targetMode: AIMode = modeOverride || (isReturnToProject ? 'project' : state.currentInteractionMode);

    if (isReturnToProject) {
      setState(prev => ({ ...prev, currentInteractionMode: 'project' }));
    }

    const existingHistory = getSafeChatHistory(state.chatHistories, currentTaskId, 'chat');

    // fromMode помечает сообщение — нужно для фильтрации по режиму
    const userMsg: ChatMessage | null = isProactiveTrigger ? null : {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      isHidden: false,
      fromMode: targetMode
    };

    // Полная история для сохранения в state — все сообщения видны пользователю
    const historyForState = userMsg ? [...existingHistory, userMsg] : existingHistory;

    // Фильтрованная история для ИИ — каждый агент видит только свой контекст:
    // - Макс (project): не видит переписку с Денисом и legacy-сообщения
    // - Денис (theory): не видит переписку с Максом и legacy-сообщения
    const filteredExistingHistory = targetMode === 'project'
      ? existingHistory.filter(msg => msg.fromMode !== 'theory' && msg.fromMode !== undefined)
      : targetMode === 'theory'
      ? existingHistory.filter(msg => msg.fromMode === 'theory')
      : existingHistory;
    const historyForAI = userMsg ? [...filteredExistingHistory, userMsg] : filteredExistingHistory;

    // Сразу обновляем стейт для отображения сообщения в UI
    setState(prev => {
      const updatedHistories = { ...prev.chatHistories };
      const stepHistories = { ...(updatedHistories[currentTaskId] || { 'chat': [] }) };

      if (messageToMarkActionTakenId) {
        const currentModeHistory = stepHistories['chat'] || [];
        stepHistories['chat'] = currentModeHistory.map(m =>
          m.id === messageToMarkActionTakenId ? { ...m, actionTaken: true } : m
        );
      }

      stepHistories['chat'] = historyForState;
      updatedHistories[currentTaskId] = stepHistories;

      return {
        ...prev,
        currentInteractionMode: targetMode,
        chatHistories: updatedHistories
      };
    });

    try {
      const theoryHistory = getSafeChatHistory(state.chatHistories, currentTaskId, 'chat');
      const isRefineFollowup = historyForAI.some(msg => msg.isRefinePrompt && msg.role === 'assistant');
      // isExampleRequest is now passed directly from the button click

      // Передаем актуальный массив historyForAI
      const aiResponse = await getAIResponse(
        currentTask,
        state.projectData,
        targetMode,
        state.quizResults,
        historyForAI,
        file,
        isRefineFollowup ? 'refine-followup' : undefined,
        theoryHistory,
        isExampleRequest,
        selectedModel
      );
      
      const aiMsg: ChatMessage = { id: (Date.now()+1).toString(), role: 'assistant', content: aiResponse, timestamp: Date.now(), fromMode: targetMode };
      
      setState(prev => {
        const h = getSafeChatHistory(prev.chatHistories, currentTaskId, 'chat');
        return {
          ...prev,
          chatHistories: {
            ...prev.chatHistories,
            [currentTaskId]: {
              ...prev.chatHistories[currentTaskId],
              ['chat']: [...h, aiMsg]
            }
          }
        };
      });
    } catch (e) {
      console.error("AI Message Error", e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleQuizComplete = (results: QuizResults) => {
    setState(prev => ({
      ...prev,
      quizResults: results,
      isPersonalized: true,
      currentInteractionMode: 'project',
      currentStepId: 1,
      chatHistories: {
        ...prev.chatHistories,
        1: { 'chat': [] }
      }
    }));
  };

  const handleTaskSelect = (id: number) => {
    setState(prev => {
      return {
        ...prev,
        currentStepId: id,
        activeSection: id === 9 ? 'prototype' : 'presentation',
        currentInteractionMode: 'project',
        isAutoGeneratingPrototype: false,
        chatHistories: {
          ...prev.chatHistories,
          [id]: prev.chatHistories[id] || { 'chat': [] }
        }
      };
    });
  };

  const handleNextTask = (currentTaskId: number) => {
    const currentIndex = STARTUP_TASKS.findIndex(task => task.id === currentTaskId);
    if (currentIndex !== -1 && currentIndex < STARTUP_TASKS.length - 1) {
      const nextTask = STARTUP_TASKS[currentIndex + 1];
      handleTaskSelect(nextTask.id);
    }
  };

  const handleSaveArtifact = async (content: string, messageId: string) => {
    const taskId = state.currentStepId;
    const taskTitle = currentTask.title;
    const newProjectData = { ...state.projectData, [taskId]: content };
    const alexanderMsgId = 'alexander-review-' + Date.now();

    // Сохраняем артефакт в Supabase, если пользователь авторизован
    if (authState.isAuthenticated && authState.user) {
      await saveArtifact(authState.user.id, taskId, taskTitle, content, state.projectName);
    }

    setState(prev => {
      let history = getSafeChatHistory(prev.chatHistories, taskId, 'chat');
      let newHistory = history.map(msg => msg.id === messageId ? { ...msg, artifactSaved: true, artifactRejected: false } : msg);

      const updatedEvaluations = { ...prev.evaluations };

      // Если сохраняем артефакт для "Поиска идеи" (Task ID 1), сбрасываем состояние валидации
      if (taskId === 1) {
        newHistory = newHistory.filter(msg =>
          msg.type !== 'validation-result' &&
          msg.type !== 'validation-actions' &&
          msg.type !== 'idea-validation-prompt'
        );
        delete updatedEvaluations[1];
      }

      // Для задач 2-13 показываем промпт с предложением валидации
      if (taskId !== 1) {
        newHistory = newHistory.filter(msg =>
          msg.type !== 'validation-result' &&
          msg.type !== 'validation-actions' &&
          msg.type !== 'artifact-validation-prompt'
        );
        delete updatedEvaluations[taskId];

        // Добавляем промпт с предложением валидации от Александра
        const validationPromptMsg: ChatMessage = {
          id: 'artifact-val-prompt-' + Date.now(),
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
          type: 'artifact-validation-prompt',
        };
        newHistory = [...newHistory, validationPromptMsg];

        return {
          ...prev,
          projectData: { ...prev.projectData, [taskId]: content },
          completedSteps: prev.completedSteps.includes(taskId) ? prev.completedSteps : [...prev.completedSteps, taskId],
          evaluations: updatedEvaluations,
          chatHistories: {
            ...prev.chatHistories,
            [taskId]: {
              ...prev.chatHistories[taskId],
              ['chat']: newHistory
            }
          }
        };
      }

      // Для задачи 1 - не добавляем загрузочное сообщение, используем стандартный поток с idea-validation-prompt
      // (он добавляется через useEffect)
      return {
        ...prev,
        projectData: { ...prev.projectData, [taskId]: content },
        completedSteps: prev.completedSteps.includes(taskId) ? prev.completedSteps : [...prev.completedSteps, taskId],
        evaluations: updatedEvaluations,
        chatHistories: {
          ...prev.chatHistories,
          [taskId]: {
            ...prev.chatHistories[taskId],
            ['chat']: newHistory
          }
        }
      };
    });
  };

  const handleRejectArtifact = (messageId: string) => {
    setState(prev => {
      const taskId = prev.currentStepId;
      const history = getSafeChatHistory(prev.chatHistories, taskId, 'chat');
      return {
        ...prev,
        chatHistories: {
          ...prev.chatHistories,
          [taskId]: {
            ...prev.chatHistories[taskId],
            ['chat']: history.map(msg => msg.id === messageId ? { ...msg, artifactRejected: true } : msg)
          }
        }
      };
    });
  };

  const handleRefineTask = (currentTaskId: number) => {
    const aiRefineQuestion: ChatMessage = {
      id: 'refine-q-' + Date.now(),
      role: 'assistant',
      content: currentTaskId === 1 
        ? 'Расскажи, что именно мы уточним в идее?'
        : `Что ты хочешь доуточнить по артефакту "${STARTUP_TASKS.find(t => t.id === currentTaskId)?.title}"?`,
      timestamp: Date.now(),
      isRefinePrompt: true 
    };

    setState(prev => {
      const history = getSafeChatHistory(prev.chatHistories, currentTaskId, 'chat');
      return {
        ...prev,
        chatHistories: {
          ...prev.chatHistories,
          [currentTaskId]: {
            ...(prev.chatHistories[currentTaskId] || { 'chat': [] }),
            ['chat']: [...history, aiRefineQuestion]
          }
        }
      };
    });
  };

  const handleValidateIdea = async () => {
    if (isAiLoading || isValidationLoading || !state.projectData[1]) return;
    const valMsgId = 'val-loading-' + Date.now();
    const initialHistory = getSafeChatHistory(state.chatHistories, state.currentStepId, 'chat');

    setState(prev => ({
      ...prev,
      chatHistories: {
        ...prev.chatHistories,
        [prev.currentStepId]: {
          ...prev.chatHistories[prev.currentStepId],
          ['chat']: [...initialHistory, { id: valMsgId, role: 'assistant', content: 'Александр изучает концепцию...', timestamp: Date.now(), type: 'validation-result' }]
        }
      }
    }));

    setIsValidationLoading(true);
    try {
      const response = await getAIResponse(currentTask, state.projectData, 'validate-idea', state.quizResults, [], undefined, undefined, undefined, false, selectedModel);
      const ratingMatch = response.match(/\[RATING\]:\s*([^[\n\r]+)/i);
      const feedbackMatch = response.match(/\[FEEDBACK\]:\s*([\s\S]+)/i);
      const ratingRaw = ratingMatch ? ratingMatch[1].trim() : "Хорошо";
      let rating: EvaluationResult['rating'] = 'Хорошо';
      if (/доработки/i.test(ratingRaw)) rating = 'Требует доработки';
      else if (/отлично/i.test(ratingRaw)) rating = 'Отлично';

      const evaluationResult: EvaluationResult = { rating, comment: feedbackMatch ? feedbackMatch[1].trim() : response.replace(/\[RATING\]:[^[\n\r]+/i, '').trim(), actionTaken: false };

      setState(prev => {
        const history = getSafeChatHistory(prev.chatHistories, 1, 'chat');
        const filtered = history.filter(msg => msg.id !== valMsgId && msg.type !== 'idea-validation-prompt');
        return {
          ...prev,
          evaluations: { ...prev.evaluations, [1]: evaluationResult },
          chatHistories: {
            ...prev.chatHistories,
            [1]: {
              ...prev.chatHistories[1],
              ['chat']: [...filtered,
                { id: valMsgId, role: 'assistant', content: 'Валидация идеи завершена.', timestamp: Date.now(), type: 'validation-result', validationData: evaluationResult },
                { id: 'val-actions-' + (Date.now()+1), role: 'assistant', content: '', timestamp: Date.now()+1, type: 'validation-actions', validationData: evaluationResult }
              ]
            }
          }
        };
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsValidationLoading(false);
    }
  };

  // Обработчик валидации артефакта для задач 2-13
  const handleValidateArtifact = async () => {
    if (isAiLoading || isValidationLoading) return;
    const taskId = state.currentStepId;
    if (!state.projectData[taskId]) return;
    
    const valMsgId = 'artifact-val-loading-' + Date.now();
    const initialHistory = getSafeChatHistory(state.chatHistories, taskId, 'chat');

    // Добавляем загрузочное сообщение
    setState(prev => ({
      ...prev,
      chatHistories: {
        ...prev.chatHistories,
        [taskId]: {
          ...prev.chatHistories[taskId],
          ['chat']: [...initialHistory, { id: valMsgId, role: 'assistant', content: 'Александр изучает концепцию...', timestamp: Date.now(), type: 'validation-result' }]
        }
      }
    }));

    setIsValidationLoading(true);
    try {
      const response = await getAIResponse(currentTask, state.projectData, 'validate-artifact', state.quizResults, [], undefined, undefined, undefined, false, selectedModel);
      const ratingMatch = response.match(/\[RATING\]:\s*([^[\n\r]+)/i);
      const feedbackMatch = response.match(/\[FEEDBACK\]:\s*([\s\S]+)/i);
      const ratingRaw = ratingMatch ? ratingMatch[1].trim() : "Хорошо";
      let rating: EvaluationResult['rating'] = 'Хорошо';
      if (/доработки/i.test(ratingRaw)) rating = 'Требует доработки';
      else if (/отлично/i.test(ratingRaw)) rating = 'Отлично';

      const evaluationResult: EvaluationResult = { rating, comment: feedbackMatch ? feedbackMatch[1].trim() : response.replace(/\[RATING\]:[^[\n\r]+/i, '').trim(), actionTaken: false };

      setState(prev => {
        const history = getSafeChatHistory(prev.chatHistories, taskId, 'chat');
        const filtered = history.filter(msg => msg.id !== valMsgId && msg.type !== 'artifact-validation-prompt');
        return {
          ...prev,
          evaluations: { ...prev.evaluations, [taskId]: evaluationResult },
          chatHistories: {
            ...prev.chatHistories,
            [taskId]: {
              ...prev.chatHistories[taskId],
              ['chat']: [...filtered,
                { id: valMsgId, role: 'assistant', content: evaluationResult.comment, timestamp: Date.now(), type: 'validation-result', validationData: evaluationResult },
                { id: 'artifact-val-actions-' + (Date.now()+1), role: 'assistant', content: '', timestamp: Date.now()+1, type: 'validation-actions', validationData: evaluationResult }
              ]
            }
          }
        };
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsValidationLoading(false);
    }
  };

  const handleResetApp = async () => {
    if (authState.isAuthenticated && authState.user) {
      await Promise.all([
        deleteAppState(authState.user.id),
        deleteAllArtifacts(authState.user.id),
      ]);
    }
    setState(initialAppState);
  };

  const overallProgress = (state.completedSteps.length / STARTUP_TASKS.filter(t => t.category !== 'additional').length) * 100;

  // Показываем загрузку при проверке авторизации
  if (authState.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 mb-4 animate-pulse">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <p className="text-gray-400">Загрузка...</p>
        </div>
      </div>
    );
  }

  // Показываем страницу авторизации если пользователь не авторизован
  if (!authState.isAuthenticated) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  if (!state.isPersonalized) {
    return <Quiz onComplete={handleQuizComplete} />;
  }

  const currentChatHistory = getSafeChatHistory(state.chatHistories, state.currentStepId, 'chat');

  return (
    <div className="h-screen flex flex-col bg-white font-sans overflow-hidden">
      <Header
        activeSection={state.activeSection}
        onSectionChange={(s) => setState(prev => ({ ...prev, activeSection: s as any }))}
        onOpenArtifacts={() => setShowArtifactsManager(true)}
        onOpenTools={() => setShowToolsView(true)}
        onOpenVideoContent={handleOpenVideoContent}
        onResetApp={handleResetApp}
        user={authState.user}
        onSignOut={authState.isAuthenticated ? handleSignOut : undefined}
        availableModels={availableModels}
        selectedModel={selectedModel}
        onModelChange={handleModelChange}
      />
      
      <main className="flex-1 flex overflow-hidden">
        <aside className={`shrink-0 border-r border-slate-100 transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'w-16' : 'w-72'}`}> 
          <SidebarArtifacts 
            projectData={state.projectData} 
            activeTaskId={state.currentStepId}
            onTaskSelect={handleTaskSelect}
            isIdeaLocked={!state.projectData[1]}
            section={state.activeSection}
            progress={overallProgress} 
            isCollapsed={isSidebarCollapsed} 
            onToggleSidebar={handleToggleSidebar}
          />
        </aside>

        <section className="flex-1 min-w-0 flex flex-col relative overflow-hidden bg-white">
          {state.activeSection === 'presentation' ? (
             <ChatInterface 
               chatHistory={currentChatHistory} 
               onSendMessage={handleSendMessage}
               onSaveArtifact={handleSaveArtifact}
               onRejectArtifact={handleRejectArtifact}
               isLoading={isAiLoading}
               isValidationLoading={isValidationLoading}
               currentTask={currentTask}
               currentInteractionMode={state.currentInteractionMode} 
               onValidateIdea={handleValidateIdea}
               onValidateArtifact={handleValidateArtifact}
               onStartPrototype={() => {
                 setState(prev => ({ ...prev, currentStepId: 9, activeSection: 'prototype', isAutoGeneratingPrototype: true }));
               }} 
               evaluation={state.evaluations[state.currentStepId]} 
               hasArtifact={!!state.projectData[state.currentStepId]} 
               onNextTask={handleNextTask}
               onRefineTask={handleRefineTask}
               onSwitchMode={(mode) => setState(prev => ({ ...prev, currentInteractionMode: mode }))}
             />
          ) : (
            <PrototypeView 
              idea={state.projectData[1]} 
              validationRating={state.evaluations[1]?.rating} 
              autoGenerate={state.isAutoGeneratingPrototype}
              onGenerationComplete={() => setState(prev => ({ ...prev, isAutoGeneratingPrototype: false }))}
              onBackToPresentation={() => handleTaskSelect(1)}
              onPrototypeComplete={(id, content) => {
                setState(prev => ({
                  ...prev,
                  projectData: { ...prev.projectData, [id]: content },
                  completedSteps: prev.completedSteps.includes(id) ? prev.completedSteps : [...prev.completedSteps, id],
                  isAutoGeneratingPrototype: false
                }));
              }}
              isPrototypeSaved={state.completedSteps.includes(9)}
              savedPrototypeDetails={state.projectData[9] ? JSON.parse(state.projectData[9]) : null}
              selectedModel={selectedModel}
            />
          )}
        </section>
      </main>

      {showArtifactsManager && (
        <ArtifactsView 
          projectData={state.projectData} 
          onClose={() => setShowArtifactsManager(false)}
          projectName={state.projectName}
          onUpdate={(id, val) => setState(prev => ({ ...prev, projectData: { ...prev.projectData, [id]: val } }))}
        />
      )}

      {showToolsView && <ToolsView onClose={() => setShowToolsView(false)} />}

      {showVideoContent && <VideoContentView onClose={() => setShowVideoContent(false)} />}
      

    </div>
  );
};

export default App;
