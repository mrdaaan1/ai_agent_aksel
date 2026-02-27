

import React, { useState } from 'react';
import { QuizResults, AppFile } from '../types';

interface QuizProps {
  onComplete: (results: QuizResults) => void;
}

const Quiz: React.FC<QuizProps> = ({ onComplete }) => {
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(true); // New state for welcome screen
  const [step, setStep] = useState(1); // 1: Idea+Assets, 2: Team, 3: About, 4: Presentation Upload
  const [showAssets, setShowAssets] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<AppFile | null>(null); // New state for uploaded file

  const [results, setResults] = useState<Partial<QuizResults>>({
    hasIdea: false,
    hasTeam: false,
    existingAssets: [],
    aboutSelf: '',
    presentationFile: null, // Initialize new field
  });

  const nextStep = () => setStep(s => s + 1);

  const handleFinish = () => {
    onComplete(results as QuizResults);
  };

  const toggleAsset = (asset: string) => {
    const current = results.existingAssets || [];
    if (asset === 'nothing') {
      setResults({ ...results, existingAssets: ['nothing'], presentationFile: null }); // Clear file if 'nothing' selected
      return;
    }
    let nextAssets = current.filter(a => a !== 'nothing');
    if (nextAssets.includes(asset)) {
      nextAssets = nextAssets.filter(a => a !== asset);
      if (asset === 'presentation') { // Clear file if presentation is deselected
        setUploadedFile(null);
        setResults(prev => ({ ...prev, presentationFile: null }));
      }
    } else {
      nextAssets.push(asset);
    }
    setResults({ ...results, existingAssets: nextAssets });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        const newFile: AppFile = {
          name: file.name,
          type: file.type,
          base64: base64
        };
        setUploadedFile(newFile);
        setResults(prev => ({ ...prev, presentationFile: newFile }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSkipPresentationUpload = () => {
    setUploadedFile(null); // Ensure file is null if skipping
    setResults(prev => ({ ...prev, presentationFile: null }));
    setStep(2); // Go to "team" step
  };

  const handleUploadAndContinue = () => {
    // File is already in `results.presentationFile` via `handleFileUpload`
    setStep(2); // Go to "team" step
  };


  const maxAvatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=crop";

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {!showAssets ? (
              <>
                <h2 className="text-3xl font-black text-brand-dark leading-tight">1. Есть ли у тебя идея проекта?</h2>
                <div className="grid grid-cols-1 gap-3">
                  <button onClick={() => { setResults({...results, hasIdea: false}); nextStep(); }} className="p-6 bg-white border-2 border-slate-100 rounded-2xl text-left hover:border-brand-orange transition-all">
                    <span className="text-lg font-bold">Нет идеи</span>
                    <p className="text-sm text-slate-500">Помогу ее найти и превратить в работающий бизнес!</p>
                  </button>
                  <button onClick={() => { setResults({...results, hasIdea: true}); setShowAssets(true); }} className="p-6 bg-white border-2 border-slate-100 rounded-2xl text-left hover:border-brand-orange transition-all">
                    <span className="text-lg font-bold">Есть идея</span>
                    <p className="text-sm text-slate-500">Помогу её провалидировать и упаковать.</p>
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-black text-brand-dark leading-tight">Что уже готово?</h2>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { id: 'presentation', label: 'Бизнес-презентация' },
                    { id: 'prototype', label: 'Прототип / MVP' },
                    { id: 'nothing', label: 'Пока ничего нет' }
                  ].map(opt => (
                    <button 
                      key={opt.id}
                      onClick={() => toggleAsset(opt.id)} 
                      className={`p-6 border-2 rounded-2xl text-left transition-all ${results.existingAssets?.includes(opt.id) ? 'border-brand-orange bg-brand-orange/5' : 'bg-white border-slate-100 hover:border-brand-orange/50'}`}
                    >
                      <span className="text-lg font-bold">{opt.label}</span>
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => {
                    if (results.existingAssets?.includes('presentation')) {
                      setStep(4); // Go to presentation upload step
                    } else {
                      nextStep(); // Go to next step (team)
                    }
                  }} 
                  className="w-full py-4 bg-brand-dark text-white rounded-2xl font-black uppercase tracking-widest hover:bg-black transition-all"
                >Продолжить</button>
                <button onClick={() => setShowAssets(false)} className="w-full text-xs font-bold text-slate-400 text-center">← Назад к вопросу об идее</button>
              </>
            )}
          </div>
        );
      case 4: // New step for presentation upload
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl font-black text-brand-dark leading-tight">Загрузка презентации</h2>
            
            {/* Max's Chat Bubble */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 border border-slate-100 shadow-sm">
                 <img src={maxAvatar} alt="Avatar" className="w-full h-full object-cover" />
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl rounded-tl-none border border-slate-200 text-sm font-medium text-slate-700 shadow-sm">
                <p>
                  Привет! Ты можешь сразу загрузить свою презентацию проекта, мы проверим ее и заполним артефакты по тем данным, что найдем.
                </p>
              </div>
            </div>

            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-2xl hover:border-brand-orange hover:bg-white transition-all cursor-pointer group">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-8 h-8 text-slate-400 group-hover:text-brand-orange mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                <p className="text-sm font-bold text-slate-500">{uploadedFile ? uploadedFile.name : 'Загрузить файл (PDF или Изображение)'}</p>
              </div>
              <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleFileUpload} />
            </label>

            <button 
              onClick={handleUploadAndContinue}
              disabled={!uploadedFile}
              className="w-full py-4 bg-brand-dark text-white rounded-2xl font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Загрузить и продолжить
            </button>
            <button 
              onClick={handleSkipPresentationUpload} 
              className="w-full text-sm font-bold text-slate-400 text-center"
            >
              Пропустить и продолжить
            </button>
            <button 
              onClick={() => { setShowAssets(true); setStep(1); }} 
              className="w-full text-sm font-bold text-slate-400 text-center"
            >
              ← Назад
            </button>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl font-black text-brand-dark leading-tight">2. У тебя есть команда?</h2>
            <div className="grid grid-cols-1 gap-3">
              <button onClick={() => { setResults({...results, hasTeam: false}); nextStep(); }} className="p-6 bg-white border-2 border-slate-100 rounded-2xl text-left hover:border-brand-orange transition-all">
                <span className="text-lg font-bold">Я работаю один (одна)</span>
              </button>
              <button onClick={() => { setResults({...results, hasTeam: true}); nextStep(); }} className="p-6 bg-white border-2 border-slate-100 rounded-2xl text-left hover:border-brand-orange transition-all">
                <span className="text-lg font-bold">У нас команда</span>
              </button>
            </div>
            <button onClick={() => { 
                if (results.existingAssets?.includes('presentation')) {
                    setStep(4); // Back to presentation upload if it was selected
                } else {
                    setShowAssets(true); setStep(1); // Back to asset selection
                }
             }} className="text-sm font-bold text-slate-400">← Назад</button>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl font-black text-brand-dark leading-tight">3. Расскажи о себе</h2>
            
            {/* Max's Chat Bubble */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 border border-slate-100 shadow-sm">
                 <img src={maxAvatar} alt="Avatar" className="w-full h-full object-cover" />
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl rounded-tl-none border border-slate-200 text-sm font-medium text-slate-700 shadow-sm">
                <p>
                  Чтобы мы стали отличной командой, мне важно понимать твой бэкграунд. Где ты учишься, чем увлекаешься и есть ли у тебя опыт в предпринимательстве? Это поможет мне давать более точные советы для проработки твоего проекта.
                </p>
              </div>
            </div>

            <textarea 
              autoFocus
              className="w-full p-6 bg-white border-2 border-slate-100 rounded-2xl min-h-[150px] focus:border-brand-orange outline-none font-medium placeholder:text-slate-300"
              placeholder="Например: Я учусь в 10 классе. Увлекаюсь робототехникой и немного программирую на Python. Организовывал школьную ярмарку..."
              value={results.aboutSelf}
              onChange={e => setResults({...results, aboutSelf: e.target.value})}
            />
            <button onClick={handleFinish} className="w-full py-4 bg-brand-dark text-white rounded-2xl font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl">Начать работу с Максом</button>
            <button onClick={() => setStep(2)} className="w-full text-sm font-bold text-slate-400 text-center">← Назад</button>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-brand-gray z-[500] flex items-center justify-center p-6">
      <div className="max-w-xl w-full">
        {showWelcomeScreen ? (
          <div className="sber-card p-8 text-center space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-4 border-brand-orange shadow-lg">
              <img src={maxAvatar} alt="Max Avatar" className="w-full h-full object-cover" />
            </div>
            <h2 className="text-3xl font-black text-brand-dark leading-tight">Привет! Я твой кофаундер Макс 👋</h2>
            <p className="text-md text-slate-500 font-medium leading-relaxed">
              Я помогу тебе пройти путь от идеи до реализации, даже если ты только начинаешь. Чтобы сделать твой опыт максимально полезным, давай немного познакомимся и ответим на несколько вопросов.
            </p>
            <button 
              onClick={() => setShowWelcomeScreen(false)} 
              className="w-full py-4 bg-brand-dark text-white rounded-2xl font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl"
            >
              Начать анкету
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 mb-10">
              {[1, 2, 3].map(i => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step > i || (step === i && i === 4 && uploadedFile) ? 'bg-brand-orange shadow-[0_0_10px_rgba(255,78,0,0.3)]' : 'bg-slate-200'}`} />
              ))}
            </div>
            {renderStep()}
          </>
        )}
      </div>
    </div>
  );
};

export default Quiz;
