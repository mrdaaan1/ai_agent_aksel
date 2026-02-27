
import React from 'react';
import { AppState } from '../types';
import { STARTUP_TASKS } from '../constants';

interface PortfolioViewProps {
  state: AppState;
}

const PortfolioView: React.FC<PortfolioViewProps> = ({ state }) => {
  const handleDownloadDoc = () => {
    let docContent = `<html><head><meta charset="UTF-8"><title>Паспорт проекта: ${state.projectName}</title></head><body>`;
    docContent += `<h1>Паспорт проекта: ${state.projectName}</h1>`;

    STARTUP_TASKS.forEach(task => {
        const data = state.projectData[task.id];
        if (!data || !data.trim()) return;

        let artifactText = data;
        if (task.practicalNodes && task.practicalNodes.length > 0) {
            try {
                const parsedData = JSON.parse(data);
                const finalNode = task.practicalNodes[task.practicalNodes.length - 1];
                if (parsedData && parsedData[finalNode.id]) {
                    artifactText = parsedData[finalNode.id];
                } else {
                    return;
                }
            } catch (e) {
                artifactText = data;
            }
        }
        
        if (!artifactText || !artifactText.trim()) return;

        docContent += `<h2 style="font-size: 16pt; margin-top: 20px;">${task.icon} ${task.title}</h2>`;
        docContent += `<div style="font-size: 11pt; white-space: pre-wrap; font-family: sans-serif; border: 1px solid #dddddd; padding: 10px; background-color: #f9f9f9;">${artifactText.replace(/\n/g, '<br />')}</div>`;
    });

    docContent += '</body></html>';

    const blob = new Blob([docContent], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Паспорт проекта - ${state.projectName}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const artifacts = STARTUP_TASKS.map(task => {
    const data = state.projectData[task.id];
    if (!data || !data.trim()) return null;

    let artifactText = data;
    if (task.practicalNodes && task.practicalNodes.length > 0) {
        try {
            const parsedData = JSON.parse(data);
            const finalNode = task.practicalNodes[task.practicalNodes.length - 1];
            if (parsedData && parsedData[finalNode.id]) {
                artifactText = parsedData[finalNode.id];
            } else {
                return null;
            }
        } catch(e) {
            artifactText = data;
        }
    }
    if (!artifactText || !artifactText.trim()) return null;

    return { task, artifactText };
  }).filter(Boolean);

  return (
    <div className="h-full bg-slate-50 overflow-y-auto p-8 md:p-12 print:bg-white print:p-0 print:overflow-visible">
      <div className="max-w-5xl mx-auto space-y-12 print:space-y-6">
        <header className="text-center space-y-4 print:mb-8">
          <div className="inline-block px-4 py-1.5 bg-indigo-100 text-indigo-600 rounded-full text-xs font-black uppercase tracking-widest print:hidden">
            Портфолио проекта
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tight print:text-3xl">{state.projectName}</h1>
          <p className="text-xl text-slate-500 print:text-sm">Построено в AI Accelerator Platform</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1 print:gap-4">
          {artifacts.map(({ task, artifactText }) => (
              <div key={task.id} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all print:shadow-none print:border-slate-100 print:p-4 break-inside-avoid">
                <div className="flex items-center gap-3 mb-6 print:mb-2">
                  <span className="text-3xl print:text-xl">{task.icon}</span>
                  <h3 className="text-xl font-bold text-slate-800 print:text-lg">{task.title}</h3>
                </div>
                <div className="prose prose-slate max-w-none">
                  <p className="text-slate-600 leading-relaxed whitespace-pre-wrap print:text-xs">
                    {artifactText}
                  </p>
                </div>
              </div>
          ))}
        </div>

        {artifacts.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 print:hidden">
            <p className="text-slate-400 font-medium">Артефакты еще не созданы. Начните работу над идеей!</p>
          </div>
        )}

        <footer className="pt-12 border-t border-slate-200 text-center print:hidden">
          <button 
            onClick={handleDownloadDoc}
            className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all flex items-center gap-2 mx-auto"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Скачать Паспорт Проекта (DOC)
          </button>
        </footer>
      </div>

      <style>{`
        @media print {
          @page { margin: 20mm; }
          body { background: white; }
          header { display: block !important; }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
};

export default PortfolioView;