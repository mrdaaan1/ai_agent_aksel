
import React, { useState } from 'react';
import { AppFile, AIMode } from '../types';

interface PresentationAnalysisBlockProps {
  onSendMessage: (text: string, mode: AIMode, file: AppFile) => void;
  isLoading: boolean;
}

const PresentationAnalysisBlock: React.FC<PresentationAnalysisBlockProps> = ({ onSendMessage, isLoading }) => {
  const [presentationFile, setPresentationFile] = useState<AppFile | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        setPresentationFile({
          name: file.name,
          type: file.type,
          base64: base64
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePresentationAction = (mode: AIMode) => {
    if (!presentationFile) return;
    onSendMessage('', mode, presentationFile);
  };

  return (
    <div className="sber-card p-8 space-y-6 bg-slate-50 border-2 border-brand-orange/20 animate-in fade-in zoom-in duration-300">
      <div className="flex items-center gap-4 mb-2">
        <div className="w-10 h-10 rounded-xl bg-brand-orange text-white flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 12l3-3 3 3M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>
        </div>
        <h3 className="text-lg font-black text-brand-dark uppercase tracking-tight">Анализ презентации от Макса</h3>
      </div>
      
      <div className="flex flex-col gap-4">
        <p className="text-sm text-slate-500 font-medium">Если у вас уже есть готовая презентация проекта, загрузите её здесь. Макс проанализирует её и поможет подготовиться к питчу.</p>
        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-2xl hover:border-brand-orange hover:bg-white transition-all cursor-pointer group">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <svg className="w-8 h-8 text-slate-400 group-hover:text-brand-orange mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            <p className="text-sm font-bold text-slate-500">{presentationFile ? presentationFile.name : 'Загрузить файл (PDF или Изображение)'}</p>
          </div>
          <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleFileUpload} />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button 
            disabled={!presentationFile || isLoading} 
            onClick={() => handlePresentationAction('presentation-eval')}
            className="px-4 py-3 bg-white text-brand-dark border-2 border-brand-border rounded-xl text-xs font-black uppercase tracking-tight hover:border-brand-orange transition-all disabled:opacity-40 shadow-sm"
          >
            Оценка презентации
          </button>
          <button 
            disabled={!presentationFile || isLoading} 
            onClick={() => handlePresentationAction('presentation-pitch')}
            className="px-4 py-3 bg-white text-brand-dark border-2 border-brand-border rounded-xl text-xs font-black uppercase tracking-tight hover:border-brand-orange transition-all disabled:opacity-40 shadow-sm"
          >
            Текст выступления
          </button>
          <button 
            disabled={!presentationFile || isLoading} 
            onClick={() => handlePresentationAction('presentation-qa')}
            className="px-4 py-3 bg-white text-brand-dark border-2 border-brand-border rounded-xl text-xs font-black uppercase tracking-tight hover:border-brand-orange transition-all disabled:opacity-40 shadow-sm"
          >
            Тренировка Q&A
          </button>
        </div>
      </div>
    </div>
  );
};

export default PresentationAnalysisBlock;
