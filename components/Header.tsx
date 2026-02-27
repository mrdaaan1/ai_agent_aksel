
import React from 'react';
import ModelSelector from './ModelSelector';
import { LLMModel } from '../types';

interface UserInfo {
  name: string;
  email: string;
}

interface HeaderProps {
  activeSection: 'presentation' | 'prototype';
  onSectionChange: (s: string) => void;
  onOpenArtifacts: () => void;
  onResetApp: () => void;
  onOpenTools: () => void;
  onOpenVideoContent: () => void;
  user?: UserInfo | null;
  onSignOut?: () => void;
  availableModels?: LLMModel[];
  selectedModel?: string;
  onModelChange?: (modelId: string) => void;
}

const Header: React.FC<HeaderProps> = ({
  activeSection,
  onSectionChange,
  onOpenArtifacts,
  onResetApp,
  onOpenTools,
  onOpenVideoContent,
  user,
  onSignOut,
  availableModels = [],
  selectedModel = '',
  onModelChange
}) => {
  return (
    <header className="h-16 border-b border-slate-100 bg-white px-8 flex items-center justify-between sticky top-0 z-[100]">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-green flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" stroke="currentColor" strokeWidth="3">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="text-xl font-black tracking-tighter text-brand-dark uppercase">SBER<span className="font-light">STARTUPS</span></span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button 
          onClick={onOpenArtifacts}
          className="px-5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all"
        >
          Артефакты проекта
        </button>
        <button 
          onClick={onOpenTools}
          className="px-5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H4a1 1 0 01-1-1v-3a1 1 0 00-1-1h1a2 2 0 100-4H3a1 1 0 00-1-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"></path></svg>
          База инструментов
        </button>
        <button 
          onClick={onOpenVideoContent} // New button for video content
          className="px-5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all flex items-center gap-2"
          aria-label="Видеоконтент"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M4 7V4a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1v-3m0-7v7"></path></svg>
          Видеоконтент
        </button>
        <button
          onClick={onResetApp}
          className="px-5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-all flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          Сбросить прогресс
        </button>

        {availableModels.length > 0 && onModelChange && (
          <ModelSelector
            models={availableModels}
            selectedModel={selectedModel}
            onModelChange={onModelChange}
          />
        )}

        {user && (
          <div className="flex items-center gap-3 ml-4 pl-4 border-l border-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-sm font-bold">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-slate-600 max-w-[100px] truncate">{user.name}</span>
            </div>
            {onSignOut && (
              <button
                onClick={onSignOut}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                title="Выйти из аккаунта"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
