
import React from 'react';
import { STARTUP_TASKS } from '../constants';

interface SidebarArtifactsProps {
  projectData: Record<number, string>;
  activeTaskId: number;
  onTaskSelect: (id: number) => void;
  isIdeaLocked: boolean;
  section: 'presentation' | 'prototype';
  progress: number;
  isCollapsed: boolean;
  onToggleSidebar: () => void;
}

const SidebarArtifacts: React.FC<SidebarArtifactsProps> = ({
  projectData, activeTaskId, onTaskSelect, isIdeaLocked, progress, isCollapsed, onToggleSidebar
}) => {
  const prototypeTasks = STARTUP_TASKS.filter(t => t.category === 'prototype');
  const coreTasks = STARTUP_TASKS.filter(t => t.category === 'core');
  const additionalTasks = STARTUP_TASKS.filter(t => t.category === 'additional');

  const getNodeState = (task: any) => ({
    isActive: activeTaskId === task.id,
    hasContent: !!projectData[task.id],
    isLocked: task.id !== 1 && isIdeaLocked,
  });

  // ── COLLAPSED: narrow icon strip ──────────────────────────────────────
  if (isCollapsed) {
    const allTasks = [...prototypeTasks, ...coreTasks, ...additionalTasks];
    return (
      <div className="h-full flex flex-col items-center py-3 gap-1.5 overflow-y-auto bg-white">
        {/* Expand button */}
        <button
          onClick={onToggleSidebar}
          className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-brand-orange hover:text-white transition-all mb-2 shrink-0"
          aria-label="Развернуть панель"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Mini task nodes */}
        {allTasks.map((task) => {
          const { isActive, hasContent, isLocked } = getNodeState(task);
          return (
            <button
              key={task.id}
              onClick={() => !isLocked && onTaskSelect(task.id)}
              disabled={isLocked}
              title={task.title}
              className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm transition-all shrink-0 ${
                isActive
                  ? 'bg-brand-orange text-white shadow-md shadow-brand-orange/30 ring-2 ring-brand-orange/20'
                  : hasContent
                  ? 'bg-green-500 text-white'
                  : isLocked
                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  : 'bg-slate-100 text-slate-500 hover:bg-brand-orange/10 hover:text-brand-orange'
              }`}
            >
              {isLocked ? '🔒' : hasContent ? '✅' : task.icon}
            </button>
          );
        })}
      </div>
    );
  }

  // ── EXPANDED: Duolingo-style path ──────────────────────────────────────
  const renderSection = (title: string, emoji: string, tasks: any[]) => (
    <div className="space-y-3">
      {/* Chapter header */}
      <div className="flex items-center gap-2 px-1">
        <span className="text-sm">{emoji}</span>
        <h2 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em]">{title}</h2>
      </div>

      {/* Path nodes */}
      <div className="relative flex flex-col items-center">
        {/* Vertical connecting line */}
        {tasks.length > 1 && (
          <div
            className="absolute w-0.5 bg-slate-200 z-0 left-1/2 -translate-x-1/2"
            style={{ top: '26px', height: `calc(100% - 52px)` }}
          />
        )}

        {tasks.map((task) => {
          const { isActive, hasContent, isLocked } = getNodeState(task);
          return (
            <div key={task.id} className="relative z-10 flex flex-col items-center mb-5">
              <button
                onClick={() => !isLocked && onTaskSelect(task.id)}
                disabled={isLocked}
                className={`flex items-center justify-center text-xl rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-orange text-white ring-4 ring-brand-orange/20 scale-110 shadow-lg shadow-brand-orange/30'
                    : hasContent
                    ? 'bg-green-500 text-white shadow-md shadow-green-300/40 hover:scale-105'
                    : isLocked
                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed border-2 border-slate-200'
                    : 'bg-white text-slate-500 border-2 border-slate-300 hover:border-brand-orange hover:text-brand-orange hover:scale-105 shadow-sm'
                }`}
                style={{ width: '52px', height: '52px' }}
              >
                {isLocked ? '🔒' : hasContent ? '✅' : task.icon}
              </button>
              <p className={`mt-1.5 text-[8px] font-black uppercase tracking-wide text-center leading-tight px-1 max-w-[80px] ${
                isActive ? 'text-brand-orange' : hasContent ? 'text-green-600' : isLocked ? 'text-slate-300' : 'text-slate-500'
              }`}>
                {task.title}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  const progressEmoji = progress >= 100 ? '🏆' : progress > 66 ? '🔥' : progress > 33 ? '⭐' : '🚀';

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header: progress + collapse button */}
      <div className="p-4 border-b border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{progressEmoji}</span>
            <div>
              <p className="text-[10px] font-black text-slate-700 uppercase tracking-widest leading-none">Прогресс</p>
              <p className="text-[9px] text-slate-400 font-bold mt-0.5">{Math.round(progress)}% завершено</p>
            </div>
          </div>
          <button
            onClick={onToggleSidebar}
            className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-slate-200 transition-all"
            aria-label="Свернуть панель"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* XP progress bar */}
        <div className="space-y-1">
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-orange to-yellow-400 rounded-full transition-all duration-700"
              style={{ width: `${Math.max(progress, 3)}%` }}
            />
          </div>
          {isIdeaLocked && (
            <p className="text-[9px] text-amber-600 font-bold">💡 Начни с блока "Поиск идеи"</p>
          )}
        </div>
      </div>

      {/* Scrollable path */}
      <div className="flex-1 overflow-y-auto py-5 px-4 space-y-6">
        {renderSection('Прототип', '⚡', prototypeTasks)}
        {renderSection('Презентация', '📊', coreTasks)}
        {additionalTasks.length > 0 && renderSection('Дополнительно', '🎓', additionalTasks)}
      </div>
    </div>
  );
};

export default SidebarArtifacts;
