import React, { useState, useEffect, useRef } from 'react';
import { LLMModel } from '../types';

interface ModelSelectorProps {
  models: LLMModel[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  isLoading?: boolean;
}

const formatContext = (ctx: number | undefined): string => {
  if (!ctx) return '';
  if (ctx >= 1000000) return `${(ctx / 1000000).toFixed(0)}M ctx`;
  if (ctx >= 1000) return `${(ctx / 1000).toFixed(0)}K ctx`;
  return `${ctx} ctx`;
};

const ModelSelector: React.FC<ModelSelectorProps> = ({ models, selectedModel, onModelChange, isLoading }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentModel = models.find(m => m.id === selectedModel);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => searchRef.current?.focus(), 50);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelectModel = (modelId: string) => {
    onModelChange(modelId);
    setIsOpen(false);
    setSearch('');
  };

  const q = search.toLowerCase().trim();
  const filtered = q
    ? models.filter(m => m.name.toLowerCase().includes(q) || m.provider.toLowerCase().includes(q) || m.id.toLowerCase().includes(q))
    : models;

  const freeModels = filtered.filter(m => m.is_free);
  const paidModels = filtered.filter(m => !m.is_free);

  const renderModel = (model: LLMModel) => (
    <button
      key={model.id}
      onClick={() => handleSelectModel(model.id)}
      className={`w-full px-3 py-2 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 ${
        model.id === selectedModel ? 'bg-orange-50' : ''
      }`}
    >
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${model.id === selectedModel ? 'text-orange-600' : 'text-slate-700'}`}>
          {model.name}
        </p>
        <p className="text-[11px] text-slate-400 truncate">{model.provider}</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {model.context_length ? (
          <span className="text-[10px] text-slate-400 bg-slate-100 rounded px-1.5 py-0.5 font-mono">
            {formatContext(model.context_length)}
          </span>
        ) : null}
        {model.is_free && (
          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 rounded px-1.5 py-0.5">
            FREE
          </span>
        )}
        {model.id === selectedModel && (
          <svg className="w-4 h-4 text-orange-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        )}
      </div>
    </button>
  );

  return (
    <div ref={containerRef} className="model-selector relative w-full">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading}
        className="w-full px-4 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl text-xs font-semibold hover:from-orange-600 hover:to-orange-700 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
        <span className="truncate flex-1 text-left">
          {currentModel ? currentModel.name : 'Выберите модель'}
        </span>
        <svg
          className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 flex flex-col max-h-[400px]">
          {/* Поиск */}
          <div className="p-2 border-b border-slate-100 shrink-0">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Поиск модели..."
                className="w-full pl-7 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-400 bg-slate-50"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Список */}
          <div className="overflow-y-auto flex-1">
            {filtered.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-6">Ничего не найдено</p>
            )}

            {freeModels.length > 0 && (
              <>
                <div className="px-3 py-1.5 border-b border-slate-100 bg-slate-50 shrink-0">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Бесплатные · {freeModels.length}
                  </p>
                </div>
                {freeModels.map(renderModel)}
              </>
            )}

            {paidModels.length > 0 && (
              <>
                <div className="px-3 py-1.5 border-b border-slate-100 bg-slate-50 shrink-0">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                    Платные · {paidModels.length}
                  </p>
                </div>
                {paidModels.map(renderModel)}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelSelector;
