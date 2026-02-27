
import React, { useState } from 'react';
import { Task, AIMode } from '../types';

interface SidebarResourcesProps {
  currentTask: Task;
  mode: AIMode; // Updated to use AIMode
}

const SidebarResources: React.FC<SidebarResourcesProps> = ({ currentTask, mode }) => {
  const [showVideo, setShowVideo] = useState(false);

  return (
    <div className="h-full p-8 flex flex-col gap-10 overflow-y-auto">
      <div className="space-y-1">
        <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Инсайты и обучение</h2>
        <p className="text-xs text-slate-500 font-medium">Контекст: {currentTask.title}</p>
      </div>

      <div className="space-y-8">
        {mode === 'theory' && currentTask.videos && currentTask.videos.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-orange" />
              Видео-курс
            </h3>
            <div 
              className="aspect-video bg-slate-200 rounded-2xl overflow-hidden relative group cursor-pointer shadow-sm"
              onClick={() => setShowVideo(true)}
            >
              {!showVideo ? (
                <>
                  <img src={`https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2071&auto=format&fit=crop`} className="w-full h-full object-cover grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500" />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <svg className="w-5 h-5 text-brand-dark ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    </div>
                  </div>
                </>
              ) : (
                <iframe
                  className="w-full h-full"
                  src={`${currentTask.videos[0].url}?autoplay=1`}
                  title="YouTube video player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                ></iframe>
              )}
            </div>
            <p className="text-[11px] font-bold text-slate-600 leading-snug">{currentTask.videos[0].title}</p>
          </div>
        )}

        <div className="space-y-4">
          <h3 className="text-[10px] font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-green" />
            Профессиональный совет
          </h3>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
             <div className="absolute -top-2 -right-2 text-4xl opacity-5 select-none">“</div>
             <p className="text-[11px] text-slate-600 font-bold leading-relaxed italic relative z-10">"{currentTask.startupKnowledge.proTip}"</p>
             <div className="h-px bg-slate-100" />
             <p className="text-[10px] text-slate-400 font-medium leading-relaxed">{currentTask.startupKnowledge.whatIsIt}</p>
          </div>
        </div>

        {mode === 'theory' && (
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              Инструменты
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {currentTask.tools.map((tool, i) => (
                <a key={i} href={tool.url} target="_blank" className="p-3 bg-white border border-slate-100 rounded-xl text-[10px] font-black text-slate-600 hover:border-brand-orange hover:text-brand-orange hover:shadow-sm transition-all flex items-center justify-between group">
                  {tool.label}
                  <svg className="w-3 h-3 opacity-30 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 p-6 bg-brand-dark rounded-3xl text-white space-y-4 shadow-xl shadow-brand-dark/20">
           <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Заметка от Макса</span>
           <p className="text-xs font-medium leading-relaxed italic opacity-90">
             "Помни: стартап — это марафон гипотез. Не бойся ошибаться в теории, главное — проверяй всё на практике."
           </p>
        </div>
      </div>
    </div>
  );
};

export default SidebarResources;
