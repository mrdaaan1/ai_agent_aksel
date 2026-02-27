
import React from 'react';

interface LandingPageProps {
  onStart: (taskId: number, scrollToPresentation?: boolean) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onStart }) => {
  const services = [
    {
      id: 'pitchdeck',
      title: 'Собрать питчдек с нуля',
      desc: 'Поможем найти идею и упаковать её в презентацию для инвесторов. Идеально, если идеи пока нет.',
      icon: '💡',
      action: () => onStart(1),
      badge: 'Для новичков'
    },
    {
      id: 'prototype',
      title: 'Создать прототип (MVP)',
      desc: 'Есть идея? Переходи сразу к техническому заданию и выбору No-code инструментов.',
      icon: '🛠️',
      action: () => onStart(9),
      badge: 'Есть идея'
    },
    {
      id: 'presentation',
      title: 'Прокачать презентацию',
      desc: 'Загрузи готовый PDF: Макс оценит слайды, подготовит текст выступления и проведет Q&A сессию.',
      icon: '📊',
      action: () => onStart(10, true),
      badge: 'Есть презентация'
    },
    {
      id: 'learn',
      title: 'Азы предпринимательства',
      desc: 'Пошаговый курс от поиска боли клиента до первых продаж и финансовых моделей.',
      icon: '🎓',
      action: () => onStart(1),
      badge: 'Обучение'
    }
  ];

  return (
    <div className="h-screen w-screen bg-brand-gray overflow-y-auto overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-6 py-16 md:py-24 space-y-16">
        <header className="text-center space-y-6">
          <div className="inline-block px-4 py-1.5 bg-brand-orange/10 text-brand-orange rounded-full text-xs font-black uppercase tracking-widest animate-bounce">
            AI Co-founder Platform
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-brand-dark tracking-tighter leading-none">
            ЗАПУСТИ СВОЙ СТАРТАП <br/><span className="text-brand-orange">ВМЕСТЕ С МАКСОМ</span>
          </h1>
          <p className="text-slate-500 text-lg max-w-2xl mx-auto font-medium">
            Твой персональный ИИ-кофаундер, который поможет пройти путь от размытой мысли до готового продукта и питча перед инвесторами.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map(s => (
            <button
              key={s.id}
              onClick={s.action}
              className="group relative bg-white border border-brand-border p-8 rounded-[2.5rem] text-left hover:border-brand-orange transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                <span className="text-9xl">{s.icon}</span>
              </div>
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center justify-between mb-6">
                   <div className="w-14 h-14 rounded-2xl bg-brand-gray flex items-center justify-center text-3xl group-hover:bg-brand-orange group-hover:text-white transition-colors duration-300">
                     {s.icon}
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-200 px-3 py-1 rounded-full">
                     {s.badge}
                   </span>
                </div>
                <h3 className="text-2xl font-black text-brand-dark mb-3 group-hover:text-brand-orange transition-colors">
                  {s.title}
                </h3>
                <p className="text-slate-500 font-medium leading-relaxed mb-8 flex-1">
                  {s.desc}
                </p>
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-brand-dark group-hover:translate-x-2 transition-transform">
                  Начать работу
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </div>
              </div>
            </button>
          ))}
        </div>

        <section className="bg-brand-dark text-white rounded-[3rem] p-12 md:p-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-orange/20 blur-[120px]"></div>
          <div className="relative z-10 max-w-xl space-y-6">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
              ПОЧЕМУ ПРЕДПРИНИМАТЕЛЬСТВО?
            </h2>
            <p className="text-slate-400 font-medium">
              Это лучший способ прокачать soft-skills, научиться решать реальные проблемы и создать актив, который изменит твое будущее. Неважно, есть ли у тебя опыт — Макс даст все необходимые инструменты.
            </p>
            <div className="pt-4">
              <button onClick={() => onStart(1)} className="px-8 py-4 bg-brand-orange text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-brand-orange/30">
                Попробовать бесплатно
              </button>
            </div>
          </div>
        </section>
        
        <footer className="text-center py-10 border-t border-brand-border text-slate-400 text-xs font-bold uppercase tracking-widest">
          © 2025 SBER STARTUPS Accelerator. Все права защищены.
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;