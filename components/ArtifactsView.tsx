
import React from 'react';
import { STARTUP_TASKS } from '../constants';

interface ArtifactsViewProps {
  projectData: Record<number, string>;
  onClose: () => void;
  projectName: string;
  onUpdate: (id: number, val: string) => void;
}

const ArtifactsView: React.FC<ArtifactsViewProps> = ({ projectData, onClose, projectName, onUpdate }) => {
  
  const getDisplayContent = (taskId: number, rawData: string): string => {
    if (taskId === 9 && rawData) { // Specific handling for "Разработка MVP"
      try {
        const parsed = JSON.parse(rawData);
        if (parsed && parsed.link) {
          return `Созданный MVP находится по ссылке: ${parsed.link}`;
        }
      } catch (e) {
        console.error("Failed to parse MVP data:", e);
      }
    }
    return rawData;
  };

  const handleDownloadDoc = () => {
    let docContent = `<html><head><meta charset="UTF-8"><title>Паспорт проекта: ${projectName}</title></head><body>`;
    docContent += `<h1 style="color: #FF4E00; font-family: sans-serif;">Паспорт проекта: ${projectName}</h1>`;
    docContent += `<p style="font-family: sans-serif; color: #666;">Сгенерировано в SBER STARTUPS Accelerator</p>`;

    STARTUP_TASKS.forEach(task => {
        const rawData = projectData[task.id];
        if (!rawData) return;
        
        // Use the new helper to get content suitable for display/download
        const contentToDisplay = getDisplayContent(task.id, rawData);

        docContent += `<h2 style="font-family: sans-serif; border-bottom: 2px solid #EEE; padding-bottom: 5px; margin-top: 30px;">${task.icon} ${task.title}</h2>`;
        docContent += `<div style="font-family: sans-serif; white-space: pre-wrap; padding: 15px; background: #F9F9F9; border-radius: 10px;">${contentToDisplay}</div>`;
    });

    docContent += '</body></html>';

    const blob = new Blob([docContent], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Паспорт_${projectName}.doc`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-[600] bg-black/60 backdrop-blur-sm flex items-center justify-center p-8">
      <div className="bg-white w-full max-w-5xl h-full max-h-[90vh] rounded-[3rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-brand-dark uppercase tracking-tight">Управление артефактами</h2>
            <p className="text-sm text-slate-500 font-medium">Все твои наработки в одном месте</p>
          </div>
          <div className="flex gap-4">
             <button 
                onClick={handleDownloadDoc}
                className="px-6 py-3 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-green-500/20"
              >
                Скачать документ (.doc)
              </button>
              <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-12 space-y-12">
           {STARTUP_TASKS.map(task => {
             const rawData = projectData[task.id];
             if (!rawData) return null;

             const contentToDisplay = getDisplayContent(task.id, rawData);

             return (
               <div key={task.id} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{task.icon}</span>
                    <h3 className="text-lg font-black text-brand-dark uppercase tracking-wide">{task.title}</h3>
                  </div>
                  <textarea 
                    value={contentToDisplay}
                    onChange={(e) => onUpdate(task.id, e.target.value)}
                    className="w-full p-8 bg-slate-50 border border-slate-200 rounded-[2rem] min-h-[150px] text-sm font-medium leading-relaxed focus:bg-white focus:border-brand-orange outline-none transition-all"
                    readOnly={task.id === 9} // Make MVP artifact read-only if it's the simplified link
                  />
                  {task.id !== 9 && ( // Only show delete button for non-MVP artifacts, as MVP is special
                    <div className="flex justify-end">
                      <button 
                        onClick={() => onUpdate(task.id, '')}
                        className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:text-red-700 transition-colors"
                      >
                        Удалить артефакт
                      </button>
                    </div>
                  )}
               </div>
             );
           })}
           {Object.keys(projectData).filter(k => !!projectData[Number(k)]).length === 0 && (
             <div className="text-center py-20 opacity-30">
               <span className="text-6xl mb-4 block">📦</span>
               <p className="text-xl font-black uppercase tracking-widest">Здесь пока пусто</p>
               <p className="font-medium">Создай свой первый артефакт в модулях презентации.</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default ArtifactsView;