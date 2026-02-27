
import React from 'react';

interface TrendShowcaseProps {
  onTrendSelect: (trendName: string) => void;
  isLoading: boolean;
}

const TRENDS = [
  { name: 'ИИ и Машинное обучение', icon: '🤖' },
  { name: 'Финансовые технологии', icon: '💰' },
  { name: 'Зеленые технологии', icon: '🌿' },
  { name: 'Образовательные технологии', icon: '🎓' },
  { name: 'Здоровье и Wellness', icon: '❤️' },
  { name: 'Web3 и Блокчейн', icon: '🔗' },
  { name: 'Будущее работы', icon: '🏢' },
  { name: 'Экономика авторов', icon: '🎨' },
];

const TrendShowcase: React.FC<TrendShowcaseProps> = ({ onTrendSelect, isLoading }) => {
  return (
    <section className="bg-white p-10 rounded-sber border border-brand-border shadow-sm space-y-8">
      <div className="text-center">
        <h3 className="text-sm font-black text-brand-dark uppercase tracking-widest mb-2">Витрина трендов</h3>
        <p className="text-slate-500 max-w-2xl mx-auto">Не знаете, с чего начать? Выберите интересующее направление, и Макс предложит несколько идей для стартапа.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {TRENDS.map(trend => (
          <button
            key={trend.name}
            onClick={() => onTrendSelect(trend.name)}
            disabled={isLoading}
            className="group text-center p-8 bg-brand-gray/50 border-2 border-transparent rounded-2xl hover:bg-white hover:border-brand-orange hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="text-5xl mb-4">{trend.icon}</div>
            <p className="text-sm font-bold text-brand-dark leading-snug">{trend.name}</p>
          </button>
        ))}
      </div>
    </section>
  );
};

export default TrendShowcase;
