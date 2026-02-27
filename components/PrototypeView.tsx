
import React, { useState, useEffect } from 'react';
import { getAIResponse } from '../services/openRouterService';
import { STARTUP_TASKS } from '../constants';

interface PrototypeViewProps {
  idea: string;
  validationRating?: string;
  autoGenerate?: boolean;
  onGenerationComplete?: () => void;
  onBackToPresentation?: () => void;
  onPrototypeComplete: (taskId: number, content: string) => void;
  isPrototypeSaved: boolean;
  savedPrototypeDetails?: { type: string; link: string; code?: string; stack?: string; } | null;
  selectedModel?: string;
}

interface AnalysisResult {
  recommendation: string;
  options: string[];
}

// Web app features
const webAppFeatures = [
  { id: 'auth', label: 'Авторизация', desc: 'Вход и регистрация' },
  { id: 'crud', label: 'CRUD', desc: 'Управление данными' },
  { id: 'payments', label: 'Оплата', desc: 'Приём платежей' },
  { id: 'notifications', label: 'Уведомления', desc: 'Email, push, SMS' },
  { id: 'analytics', label: 'Аналитика', desc: 'Метрики и статистика' },
  { id: 'chat', label: 'Чат', desc: 'Общение пользователей' },
];

const PrototypeView: React.FC<PrototypeViewProps> = ({ 
  idea, 
  validationRating, 
  autoGenerate, 
  onGenerationComplete, 
  onBackToPresentation, 
  onPrototypeComplete, 
  isPrototypeSaved, 
  savedPrototypeDetails, 
  selectedModel 
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [prototypeData, setPrototypeData] = useState<any>(null);
  const [showCongrats, setShowCongrats] = useState(false);
  const [selectedPrototypeType, setSelectedPrototypeType] = useState<string | null>(null);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [currentPhase, setCurrentPhase] = useState<'select-type' | 'select-features' | 'chatbot-info' | 'mockups-info' | 'landing-info' | 'hardware-info' | 'generating' | 'done'>('select-type');
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  // Initialize from saved data
  useEffect(() => {
    if (isPrototypeSaved && savedPrototypeDetails?.type) {
      setSelectedPrototypeType(savedPrototypeDetails.type);
      setPrototypeData({
        type: savedPrototypeDetails.type,
        stack: savedPrototypeDetails.stack || "React + Tailwind + Firebase",
        code: savedPrototypeDetails.code,
        link: savedPrototypeDetails.link
      });
      setShowCongrats(true);
      setCurrentPhase('done');
    }
  }, [isPrototypeSaved, savedPrototypeDetails]);

  // Run analysis when entering the view
  useEffect(() => {
    if (idea && !isPrototypeSaved && !analysisResult && !isAnalyzing) {
      setIsAnalyzing(true);
      
      const task = STARTUP_TASKS.find(t => t.id === 9);
      if (!task) {
        setIsAnalyzing(false);
        return;
      }

      getAIResponse(
        task,
        { 1: idea },
        'analyze-mvp-type',
        null,
        [],
        undefined,
        undefined,
        undefined,
        false,
        selectedModel
      )
      .then(response => {
        const parsed = JSON.parse(response);
        setAnalysisResult(parsed);
      })
      .catch(e => {
        console.error("Analysis failed", e);
        setAnalysisResult({
          recommendation: "Привет! Выбери формат прототипа для своего проекта.",
          options: ["Веб-приложение", "Лендинг", "Чат-бот", "Макеты", "Аппаратное решение"]
        });
      })
      .finally(() => {
        setIsAnalyzing(false);
      });
    }
  }, [idea, isPrototypeSaved]);

  const handleTypeSelect = (type: string) => {
    setSelectedPrototypeType(type);
    
    switch (type) {
      case 'Веб-приложение':
        setCurrentPhase('select-features');
        break;
      case 'Чат-бот':
        setCurrentPhase('chatbot-info');
        break;
      case 'Макеты':
        setCurrentPhase('mockups-info');
        break;
      case 'Лендинг':
        setCurrentPhase('landing-info');
        break;
      case 'Аппаратное решение':
        setCurrentPhase('hardware-info');
        break;
      default:
        // Legacy fallback - just complete
        handleComplete({ type, status: 'Создан' });
    }
  };

  const handleFeatureToggle = (featureId: string) => {
    setSelectedFeatures(prev => 
      prev.includes(featureId) 
        ? prev.filter(f => f !== featureId)
        : [...prev, featureId]
    );
  };

  const handleFeaturesConfirm = () => {
    setCurrentPhase('generating');
    
    setTimeout(() => {
      const selectedLabels = selectedFeatures
        .map(f => webAppFeatures.find(w => w.id === f)?.label)
        .filter(Boolean)
        .join(', ');
      
      const generatedData = {
        type: 'Веб-приложение',
        features: selectedLabels,
        stack: "React + Tailwind + Firebase",
        code: `// Веб-приложение: ${selectedLabels}\n\nconst App = () => <div>${idea?.split('\n')[0] || 'My Startup'}</div>;`,
        link: "https://prototype-preview.sberstartups.io/x123"
      };
      
      setPrototypeData(generatedData);
      setShowCongrats(true);
      setCurrentPhase('done');
      
      onPrototypeComplete(9, JSON.stringify({ 
        type: 'Веб-приложение',
        features: selectedLabels,
        link: generatedData.link, 
        code: generatedData.code, 
        stack: generatedData.stack 
      }));
      
      if (onGenerationComplete) onGenerationComplete();
    }, 2000);
  };

  const handleComplete = (content: any) => {
    setShowCongrats(true);
    setCurrentPhase('done');
    onPrototypeComplete(9, JSON.stringify(content));
  };

  const maxAvatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=crop";

  // No idea case
  if (!idea && !isPrototypeSaved) {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Разработка MVP</h1>
            <p className="text-lg text-slate-500">Превращаем идею в рабочий код.</p>
          </header>
          
          <div className="p-10 bg-white border-2 border-dashed border-slate-200 rounded-[3rem] text-center opacity-40">
            <span className="text-5xl mb-4 block">💡</span>
            <p className="text-xl font-black uppercase">Нужна идея</p>
            <p className="font-medium mt-2">Заполни блок "Поиск идеи" для начала.</p>
          </div>
        </div>
      </div>
    );
  }

  // Loading / Analysis phase
  if (isAnalyzing || currentPhase === 'select-type') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Разработка MVP</h1>
          </header>

          <div className="sber-card p-10 space-y-8 border-brand-orange/30">
            <div className="flex items-center gap-4">
              <img src={maxAvatar} alt="Max" className="w-16 h-16 rounded-2xl object-cover ring-4 ring-white" />
              <div>
                <h3 className="text-xl font-black uppercase">Макс, тех-кофаундер</h3>
                <p className="text-xs text-slate-400 font-black uppercase">Анализ</p>
              </div>
            </div>

            {isAnalyzing ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-brand-orange/30 border-t-brand-orange rounded-full animate-spin" />
                  <p className="text-sm font-bold text-slate-400">Анализирую твой проект...</p>
                </div>
              </div>
            ) : analysisResult ? (
              <div className="space-y-6">
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="px-3 py-1 bg-brand-orange text-white text-[8px] font-black uppercase rounded-lg mb-2 inline-block">Рекомендация</div>
                  <p className="text-base text-slate-700">{analysisResult.recommendation}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-black text-slate-400 uppercase text-center">Выбери формат:</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {analysisResult.options.map((opt: any, index: number) => (
                      <button 
                        key={typeof opt === 'string' ? opt : opt.type || index}
                        onClick={() => handleTypeSelect(typeof opt === 'string' ? opt : opt.type)}
                        className="py-5 px-6 bg-brand-orange text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:scale-[1.02] transition-all"
                      >
                        {typeof opt === 'string' ? opt : opt.type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // Web app - features selection
  if (currentPhase === 'select-features') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Веб-приложение</h1>
          </header>

          <div className="sber-card p-8 space-y-6 border-blue-300">
            <div className="flex items-center gap-4">
              <img src={maxAvatar} alt="Max" className="w-12 h-12 rounded-xl object-cover" />
              <div>
                <h3 className="text-lg font-black uppercase">Выбери функционал</h3>
                <p className="text-xs text-slate-400">От 2 до 5 опций</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {webAppFeatures.map((feature) => (
                <button 
                  key={feature.id}
                  onClick={() => handleFeatureToggle(feature.id)}
                  disabled={!selectedFeatures.includes(feature.id) && selectedFeatures.length >= 5}
                  className={`p-4 rounded-xl text-left transition-all ${
                    selectedFeatures.includes(feature.id)
                      ? 'bg-brand-orange text-white'
                      : 'bg-white border border-slate-200 hover:border-brand-orange'
                  }`}
                >
                  <span className="text-xs font-black uppercase block">{feature.label}</span>
                  <span className={`text-[10px] ${selectedFeatures.includes(feature.id) ? 'text-white/80' : 'text-slate-400'}`}>{feature.desc}</span>
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setCurrentPhase('select-type')}
                className="flex-1 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase"
              >
                Назад
              </button>
              <button 
                onClick={handleFeaturesConfirm}
                disabled={selectedFeatures.length < 2}
                className="flex-1 py-4 bg-brand-orange text-white rounded-2xl text-[10px] font-black uppercase disabled:opacity-50"
              >
                Создать прототип
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Chatbot info
  if (currentPhase === 'chatbot-info') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Чат-бот</h1>
          </header>

          <div className="sber-card p-8 space-y-6 border-green-300">
            <div className="p-6 bg-green-50 rounded-2xl">
              <p className="text-base font-medium">Рекомендуемые платформы для создания чат-ботов:</p>
            </div>

            <div className="space-y-3">
              <a href="https://n8n.io" target="_blank" className="block p-5 bg-white border border-slate-200 rounded-xl hover:border-brand-orange">
                <span className="font-black text-brand-dark">n8n</span>
                <p className="text-sm text-slate-500">Автоматизация с Telegram, WhatsApp</p>
              </a>
              <a href="https://salutesber.ru" target="_blank" className="block p-5 bg-white border border-slate-200 rounded-xl hover:border-brand-orange">
                <span className="font-black text-brand-dark">SaluteSber</span>
                <p className="text-sm text-slate-500">AI-боты от Сбера</p>
              </a>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setCurrentPhase('select-type')}
                className="flex-1 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase"
              >
                Назад
              </button>
              <button 
                onClick={() => handleComplete({ type: 'Чат-бот', tools: ['n8n', 'SaluteSber'] })}
                className="flex-1 py-4 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase"
              >
                Завершить
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mockups info
  if (currentPhase === 'mockups-info') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Макеты</h1>
          </header>

          <div className="sber-card p-8 space-y-6 border-purple-300">
            <div className="p-6 bg-purple-50 rounded-2xl">
              <p className="text-base font-medium">Инструменты для визуальных прототипов:</p>
            </div>

            <div className="space-y-3">
              <a href="https://www.figma.com" target="_blank" className="block p-5 bg-white border border-slate-200 rounded-xl hover:border-brand-orange">
                <span className="font-black text-brand-dark">Figma</span>
                <p className="text-sm text-slate-500">Профессиональный дизайн</p>
              </a>
              <a href="https://www.canva.com" target="_blank" className="block p-5 bg-white border border-slate-200 rounded-xl hover:border-brand-orange">
                <span className="font-black text-brand-dark">Canva</span>
                <p className="text-sm text-slate-500">Простой конструктор</p>
              </a>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setCurrentPhase('select-type')}
                className="flex-1 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase"
              >
                Назад
              </button>
              <button 
                onClick={() => handleComplete({ type: 'Макеты', tools: ['Figma', 'Canva'] })}
                className="flex-1 py-4 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase"
              >
                Завершить
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Landing info
  if (currentPhase === 'landing-info') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Лендинг</h1>
          </header>

          <div className="sber-card p-8 space-y-6 border-yellow-300">
            <div className="p-6 bg-yellow-50 rounded-2xl">
              <p className="text-base font-medium">Опиши структуру лендинга:</p>
            </div>

            <textarea 
              className="w-full p-4 border-2 border-slate-200 rounded-xl min-h-[120px] text-sm"
              placeholder="Например: hero с заголовком, описание проблемы, форма заявки, преимущества, контакты..."
            />

            <div className="flex gap-3">
              <button 
                onClick={() => setCurrentPhase('select-type')}
                className="flex-1 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase"
              >
                Назад
              </button>
              <button 
                onClick={() => handleComplete({ type: 'Лендинг', status: 'Структура описана' })}
                className="flex-1 py-4 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase"
              >
                Завершить
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Hardware info
  if (currentPhase === 'hardware-info') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-10">
            <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Prototype Lab
            </div>
            <h1 className="text-4xl font-black text-brand-dark uppercase">Аппаратное решение</h1>
          </header>

          <div className="sber-card p-8 space-y-6 border-red-300">
            <div className="p-6 bg-red-50 rounded-2xl">
              <p className="text-base font-medium">Рекомендации для hardware-проектов:</p>
            </div>

            <div className="space-y-3">
              <div className="p-5 bg-white border border-slate-200 rounded-xl">
                <span className="font-black text-brand-dark">Arduino / ESP32</span>
                <p className="text-sm text-slate-500">Прототипирование электроники</p>
              </div>
              <div className="p-5 bg-white border border-slate-200 rounded-xl">
                <span className="font-black text-brand-dark">Raspberry Pi</span>
                <p className="text-sm text-slate-500">Мини-компьютер для проектов</p>
              </div>
              <div className="p-5 bg-white border border-slate-200 rounded-xl">
                <span className="font-black text-brand-dark">3D-печать</span>
                <p className="text-sm text-slate-500">Корпуса и детали</p>
              </div>
            </div>

            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
              <p className="text-sm font-bold">💡 Совет: Создай лендинг параллельно для сбора заявок!</p>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setCurrentPhase('select-type')}
                className="flex-1 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase"
              >
                Назад
              </button>
              <button 
                onClick={() => handleComplete({ type: 'Аппаратное решение', directions: ['Arduino/ESP32', 'Raspberry Pi', '3D-печать'] })}
                className="flex-1 py-4 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase"
              >
                Завершить
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Generating
  if (currentPhase === 'generating') {
    return (
      <div className="h-full bg-slate-50 overflow-y-auto p-12">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white p-20 rounded-[3rem] shadow-xl border border-slate-100 flex flex-col items-center gap-6">
            <div className="w-16 h-16 border-4 border-brand-orange/20 border-t-brand-orange rounded-full animate-spin" />
            <h3 className="text-xl font-black uppercase">Создаю прототип...</h3>
          </div>
        </div>
      </div>
    );
  }

  // Done / Congrats
  return (
    <div className="h-full bg-slate-50 overflow-y-auto p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="space-y-4">
          <div className="inline-block px-4 py-1.5 bg-brand-dark text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
            Prototype Lab
          </div>
          <h1 className="text-4xl font-black text-brand-dark uppercase">Разработка MVP</h1>
        </header>

        <div className="p-8 bg-brand-green text-white rounded-[2.5rem] shadow-xl flex flex-col md:flex-row items-center gap-6">
          <div className="text-6xl">🚀</div>
          <div className="flex-1 space-y-2">
            <h3 className="text-2xl font-black uppercase">Прототип готов!</h3>
            <p className="text-sm font-bold opacity-90">Теперь у тебя есть рабочий прототип. Время упаковать это в презентацию!</p>
            <button 
              onClick={onBackToPresentation}
              className="mt-4 px-6 py-3 bg-white text-brand-green rounded-xl text-[10px] font-black uppercase"
            >
              Вернуться к презентации
            </button>
          </div>
        </div>

        {prototypeData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 bg-white border border-slate-200 rounded-3xl">
              <span className="text-[10px] font-black uppercase text-slate-400 block mb-2">Тип</span>
              <p className="text-sm font-bold">{prototypeData.type}</p>
            </div>
            <div className="p-6 bg-white border border-slate-200 rounded-3xl">
              <span className="text-[10px] font-black uppercase text-slate-400 block mb-2">Стек</span>
              <p className="text-sm font-bold">{prototypeData.stack}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrototypeView;
