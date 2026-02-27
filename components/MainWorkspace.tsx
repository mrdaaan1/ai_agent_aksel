
import React, { useRef, useEffect } from 'react';
import { Task, AppFile, ChatMessage, EvaluationResult, AIMode } from '../types';
import TheoryBlock from './TheoryBlock';
import PracticalBlock from './PracticalBlock';
import AIHelper from './AIHelper';
import PresentationAnalysisBlock from './PresentationAnalysisBlock';

interface MainWorkspaceProps {
  currentTask: Task;
  userInput: string;
  setUserInput: (val: string) => void;
  onSave: () => void;
  isLoading: boolean;
  attachedFiles: AppFile[];
  onFileAttach: (file: AppFile) => void;
  onFileRemove: (index: number) => void;
  onAiAction: (mode: AIMode, payload: any) => Promise<string>;
  onSendMessage: (question: string, mode?: AIMode, file?: AppFile) => void;
  chatHistory: ChatMessage[];
  isProgressionAllowed: boolean;
  onEvaluationUpdate: (nodeId: string, result: EvaluationResult) => void;
  evaluations: Record<number, Record<string, EvaluationResult>>;
  onGenerateAndDownloadPitch: () => void;
  onHintUpdate: (nodeId: string, hintText: string) => void;
  onExampleUpdate: (nodeId: string, exampleText: string) => void;
  hints: Record<number, Record<string, string>>;
  examples: Record<number, Record<string, string>>;
  hasAtLeastOneArtifact: boolean;
  onQuickStartChat: (taskId: number) => void; 
  chatHelperRef: React.RefObject<HTMLDivElement>;
  scrollToPresentation?: boolean;
}

const MainWorkspace: React.FC<MainWorkspaceProps> = ({ 
  currentTask, 
  userInput, 
  setUserInput, 
  onSave,
  isLoading,
  onAiAction,
  onSendMessage,
  chatHistory,
  isProgressionAllowed,
  onEvaluationUpdate,
  evaluations,
  onGenerateAndDownloadPitch,
  onHintUpdate,
  onExampleUpdate,
  hints,
  examples,
  hasAtLeastOneArtifact,
  onQuickStartChat, 
  chatHelperRef,
  scrollToPresentation
}) => {
  const presentationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollToPresentation && presentationRef.current) {
        presentationRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [scrollToPresentation]);

  const handleQuickStartButtonClick = (taskId: number) => {
    onQuickStartChat(taskId);
    if (chatHelperRef.current) {
      chatHelperRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderInteractiveLayout = () => (
    <div className="space-y-10">
      <div className="flex items-center gap-4 mb-2 px-2">
        <div className="w-12 h-12 rounded-2xl bg-white border border-brand-border shadow-sm flex items-center justify-center text-2xl">
          {currentTask.icon}
        </div>
        <div>
          <h1 className="text-2xl font-black text-brand-dark tracking-tight uppercase">{currentTask.title}</h1>
          <p className="text-sm text-slate-500 font-bold uppercase tracking-widest opacity-60">Задание №{currentTask.id}</p>
        </div>
      </div>

      <TheoryBlock task={currentTask} />
      
      <div className="flex justify-center pt-2">
          <button 
              onClick={() => handleQuickStartButtonClick(currentTask.id)}
              disabled={isLoading}
              className="px-12 py-4 rounded-2xl btn-primary font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-brand-orange/20 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
              {currentTask.aiHelpButtonText || 'Помощь Макса'}
          </button>
      </div>

      <PracticalBlock 
        task={currentTask}
        onAiAction={onAiAction}
        isLoading={isLoading}
        onFinalUpdate={setUserInput}
        initialValue={userInput}
        onEvaluationUpdate={onEvaluationUpdate}
        evaluations={evaluations[currentTask.id] || {}}
        onGenerateAndDownloadPitch={onGenerateAndDownloadPitch}
        onHintUpdate={onHintUpdate}
        onExampleUpdate={onExampleUpdate}
        hints={hints[currentTask.id] || {}}
        examples={examples[currentTask.id] || {}}
        hasAtLeastOneArtifact={hasAtLeastOneArtifact}
        onSendMessage={onSendMessage}
      />

      {currentTask.id === 10 && (
        <div ref={presentationRef}>
            <PresentationAnalysisBlock onSendMessage={onSendMessage} isLoading={isLoading} />
        </div>
      )}

      <div>
        <AIHelper 
          onSendMessage={onSendMessage} 
          isLoading={isLoading} 
          chatHistory={chatHistory} 
          taskId={currentTask.id}
          onQuickStartChat={onQuickStartChat}
          chatHelperRef={chatHelperRef}
        />
      </div>
    </div>
  );
  
  const isButtonDisabled = isLoading || !isProgressionAllowed;

  return (
    <div className="h-full flex flex-col bg-brand-gray overflow-y-auto">
      <div className="max-w-6xl mx-auto w-full p-6 md:p-12 space-y-10">
        
        {renderInteractiveLayout()}

        <div className="flex flex-wrap items-center gap-4 pt-8">
          <div className="flex-1">
            <button 
              onClick={onSave}
              disabled={isButtonDisabled}
              className="w-full px-12 py-5 rounded-2xl btn-primary font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-brand-orange/20 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Сохранение...' : (currentTask.isOptional && !userInput.trim() ? 'Пропустить шаг' : 'Сохранить и продолжить')}
              {!isLoading && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0L7 19"></path></svg>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};