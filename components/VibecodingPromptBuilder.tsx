
import React, { useState } from 'react';

interface VibecodingPromptBuilderProps {
  onGenerate: (prompt: string) => void;
  isLoading: boolean;
}

const SELECTIONS = {
  productType: {
    title: 'Что создаём?',
    options: ['Лендинг', 'Веб-приложение', 'Маркетплейс', 'Чат-бот'],
  },
  mainGoal: {
    title: 'Главная цель MVP?',
    options: ['Сбор лидов', 'Продажа продукта', 'Тест спроса', 'Онбординг'],
  },
  style: {
    title: 'Визуальный стиль?',
    options: ['Минимализм', 'Корпоративный', 'Яркий и игровой', 'Технологичный'],
  }
};

const VibecodingPromptBuilder: React.FC<VibecodingPromptBuilderProps> = ({ onGenerate, isLoading }) => {
  const [spec, setSpec] = useState({
    productType: '',
    productTypeOther: '',
    mainGoal: '',
    mainGoalOther: '',
    style: '',
    styleOther: '',
    coreFeature: '',
  });

  const handleSelect = (key: keyof typeof SELECTIONS, value: string) => {
    setSpec(prev => ({
      ...prev,
      [key]: prev[key] === value ? '' : value,
    }));
  };

  const handleOtherInputChange = (key: 'productTypeOther' | 'mainGoalOther' | 'styleOther', value: string) => {
    setSpec(prev => ({...prev, [key]: value}));
  };

  const handleGenerate = () => {
    if (!isComplete) return;
    const productType = spec.productType === 'Другое' ? spec.productTypeOther : spec.productType;
    const mainGoal = spec.mainGoal === 'Другое' ? spec.mainGoalOther : spec.mainGoal;
    const style = spec.style === 'Другое' ? spec.styleOther : spec.style;

    const prompt = `
      Сгенерируй ТЗ для Vibecoding на основе следующих данных:
      - Тип продукта: ${productType}
      - Главная цель: ${mainGoal}
      - Визуальный стиль: ${style}
      - Ключевая фича: ${spec.coreFeature}
    `;
    onGenerate(prompt.trim());
  };

  const isComplete = 
    (spec.productType && (spec.productType !== 'Другое' || spec.productTypeOther.trim())) &&
    (spec.mainGoal && (spec.mainGoal !== 'Другое' || spec.mainGoalOther.trim())) &&
    (spec.style && (spec.style !== 'Другое' || spec.styleOther.trim())) &&
    spec.coreFeature.trim();

  return (
    <section className="sber-card p-10 space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-black text-brand-dark mb-2">🤖 Конструктор ТЗ для Vibecoding</h3>
        <p className="text-slate-500 max-w-2xl mx-auto">Ответьте на несколько вопросов, чтобы Макс помог вам составить техническое задание для создания прототипа.</p>
      </div>

      <div className="space-y-6">
        {Object.entries(SELECTIONS).map(([key, value]) => (
          <div key={key}>
            <h4 className="text-sm font-bold text-slate-600 mb-3">{value.title}</h4>
            <div className="flex flex-wrap gap-3">
              {[...value.options, 'Другое'].map(option => (
                <button
                  key={option}
                  onClick={() => handleSelect(key as keyof typeof SELECTIONS, option)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                    spec[key as keyof typeof SELECTIONS] === option 
                      ? 'bg-brand-orange text-white border-transparent'
                      : 'bg-white border-brand-border hover:border-brand-orange/50'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            {spec[key as keyof typeof SELECTIONS] === 'Другое' && (
              <input
                type="text"
                value={spec[`${key}Other` as 'productTypeOther' | 'mainGoalOther' | 'styleOther']}
                onChange={(e) => handleOtherInputChange(`${key}Other` as 'productTypeOther' | 'mainGoalOther' | 'styleOther', e.target.value)}
                placeholder="Укажите свой вариант..."
                className="w-full mt-3 bg-white border-2 border-brand-border rounded-lg px-4 py-3 text-sm font-medium focus:ring-4 focus:ring-brand-orange/10 focus:border-brand-orange outline-none transition-all"
                disabled={isLoading}
              />
            )}
          </div>
        ))}
        <div>
          <h4 className="text-sm font-bold text-slate-600 mb-3">Ключевая фича (одно предложение)</h4>
          <input
            type="text"
            value={spec.coreFeature}
            onChange={(e) => setSpec(prev => ({ ...prev, coreFeature: e.target.value }))}
            placeholder="Например: 'Пользователь может загрузить фото и получить анализ стиля'"
            className="w-full bg-white border-2 border-brand-border rounded-lg px-4 py-3 text-sm font-medium focus:ring-4 focus:ring-brand-orange/10 focus:border-brand-orange outline-none transition-all"
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="pt-6 border-t border-brand-border text-center">
        <button
          onClick={handleGenerate}
          disabled={!isComplete || isLoading}
          className="px-10 py-4 bg-brand-dark text-white rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-black transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-3 mx-auto"
        >
          {isLoading ? 'Генерация...' : 'Сгенерировать ТЗ'}
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
        </button>
      </div>
    </section>
  );
};

export default VibecodingPromptBuilder;
