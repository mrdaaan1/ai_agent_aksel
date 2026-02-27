
import React from 'react';
import { STARTUP_TASKS } from '../constants';

interface RoadmapProps {
  currentStep: number;
  completedSteps: number[];
  score: number;
  onStepClick: (stepId: number) => void;
  isCollapsed: boolean;
}

const Roadmap: React.FC<RoadmapProps> = ({ currentStep, completedSteps, score, onStepClick, isCollapsed }) => {
  const progress = Math.min(100, (completedSteps.length / STARTUP_TASKS.length) * 100);

  // Retention Mechanic: Startup Maturity Levels
  const levels = [
    { name: 'Идея', min: 1, icon: '🌱' },
    { name: 'Исследование', min: 3, icon: '🔍' },
    { name: 'Бизнес', min: 6, icon: '📊' },
    { name: 'Продукт', min: 8, icon: '🏗️' },
    { name: 'Питч', min: 10, icon: '🚀' }
  ];

  const currentLevel = levels.filter(l => completedSteps.length >= l.min).pop() || levels[0];

  return (
    <div className={`h-full flex flex-col bg-brand-gray border-r border-brand-border p-6 overflow-hidden transition-all duration-300 ease-in-out ${isCollapsed ? 'w-0 p-0' : 'w-full'}`}>
      <div className={`transition-opacity duration-300 flex flex-col h-full ${isCollapsed ? 'opacity-0' : 'opacity-100'}`}>
        <div className="mb-8">
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Акселератор v1.0</h2>
          
          <div className="bg-white p-5 rounded-sber shadow-sm border border-brand-border mb-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{currentLevel.icon}</span>
                <div>
                   <span className="text-[10px] font-black uppercase text-slate-400 block leading-none">Уровень стартапа</span>
                   <span className="text-xs font-black text-brand-dark uppercase tracking-wider">{currentLevel.name}</span>
                </div>
              </div>
              <span className="text-xs font-black text-brand-green">{Math.round(progress)}%</span>
            </div>
            
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
               {STARTUP_TASKS.map(t => (
                 <div 
                   key={t.id}
                   className={`h-full flex-1 transition-all duration-500 ${completedSteps.includes(t.id) ? 'bg-brand-green' : currentStep === t.id ? 'bg-brand-orange animate-pulse' : 'bg-slate-100'}`}
                 />
               ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
               <span className="text-[10px] font-bold text-slate-400">Очки опыта: {score} XP</span>
            </div>
          </div>

          {/* Retention Mechanic: Evolution Map */}
          <div className="flex justify-between px-1 mb-6">
            {levels.map((l, i) => {
              const active = completedSteps.length >= l.min;
              return (
                <div key={l.name} className="flex flex-col items-center gap-1 group relative">
                   <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all duration-500 ${active ? 'bg-brand-green text-white scale-110 shadow-lg' : 'bg-white border border-slate-200 text-slate-300'}`}>
                     {l.icon}
                   </div>
                   <div className="absolute -bottom-6 opacity-0 group-hover:opacity-100 transition-opacity bg-brand-dark text-white text-[8px] font-black px-2 py-1 rounded whitespace-nowrap z-50">
                     {l.name}
                   </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-hide min-h-0">
          {STARTUP_TASKS.map((task) => {
            const isCompleted = completedSteps.includes(task.id);
            const isCurrent = currentStep === task.id;
            const isFinalTask = task.id === 10;

            return (
              <button
                key={task.id}
                onClick={() => onStepClick(task.id)}
                className={`w-full group text-left p-4 rounded-sber transition-all duration-200 flex items-center gap-4 relative ${
                  isCurrent 
                    ? 'bg-white shadow-md border-brand-border scale-[1.02]' 
                    : isFinalTask 
                    ? 'bg-brand-orange/10 border-brand-orange/50 text-brand-orange hover:bg-brand-orange/20'
                    : 'hover:bg-white/50 border border-transparent'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isCompleted 
                    ? 'bg-brand-green/10 text-brand-green' 
                    : isCurrent 
                    ? 'bg-brand-orange text-white' 
                    : isFinalTask 
                    ? 'bg-brand-orange text-white'
                    : 'bg-white border border-brand-border text-slate-400'
                }`}>
                  {isCompleted ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <span className="text-base font-bold">{task.id}</span>
                  )}
                </div>
                
                <div className="min-w-0">
                  <p className={`text-xs font-black truncate uppercase tracking-wide ${isCurrent ? 'text-brand-dark' : isFinalTask ? 'text-brand-orange' : 'text-slate-600'}`}>
                    {task.title}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                    {task.shortDesc}
                  </p>
                </div>

                {isCurrent && (
                  <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-brand-orange" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Roadmap;
