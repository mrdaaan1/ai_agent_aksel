
import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, Task, EvaluationResult, AIMode, AppFile } from '../types'; // Import AIMode and AppFile
import { STARTUP_TASKS } from '../constants';

import VideoCard from './VideoCard'; // Import the new VideoCard component

interface ChatInterfaceProps {
  chatHistory: ChatMessage[];
  onSendMessage: (text: string, mode?: AIMode, file?: AppFile, messageToMarkActionTakenId?: string, isExampleRequest?: boolean) => void;
  onSaveArtifact: (content: string, messageId: string) => void;
  onRejectArtifact: (messageId: string) => void;
  isLoading: boolean;
  isValidationLoading: boolean;
  currentTask: Task;
  currentInteractionMode: AIMode; // Updated to use AIMode
  onValidateIdea?: () => void;
  onValidateArtifact?: () => void;
  onStartPrototype?: () => void;
  evaluation?: EvaluationResult;
  hasArtifact: boolean; // Keep for showing the initial validate idea button
  onNextTask: (currentTaskId: number) => void;
  onRefineTask: (currentTaskId: number) => void;
  // Removed onSwitchToProjectMode and onStayInTheoryMode props
  onSwitchMode: (mode: AIMode) => void; // New prop for switching mode
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  chatHistory, onSendMessage, onSaveArtifact, onRejectArtifact, isLoading, isValidationLoading, currentTask, currentInteractionMode, onValidateIdea, onValidateArtifact, onStartPrototype, onNextTask, onRefineTask, evaluation, onSwitchMode // Added onSwitchMode
}) => {
  const [input, setInput] = useState('');
  const [activeHotButton, setActiveHotButton] = useState<'theory' | 'example' | 'video' | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading, isValidationLoading]);

  // Сбрасываем активную кнопку при возврате в project режим
  useEffect(() => {
    if (currentInteractionMode === 'project') {
      setActiveHotButton(null);
    }
  }, [currentInteractionMode]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input); // Call onSendMessage without explicit mode
    setInput('');
  };

  const handleTheoryButton = () => {
    if (activeHotButton === 'theory') {
      setActiveHotButton(null);
      onSendMessage('Вернуться к проекту', 'project');
    } else {
      setActiveHotButton('theory');
      onSendMessage('Объясни теорию', 'theory');
    }
  };

  const handleExampleButton = () => {
    onSendMessage('Поделись примером', undefined, undefined, undefined, true);
  };

  const handleVideoButton = () => {
    onSendMessage('Предложи видео');
  };

  const maxAvatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=fit&crop";
  const alexanderAvatar = "https://api.dicebear.com/7.x/avataaars/svg?seed=Alexander";
  const denisAvatar = "https://api.dicebear.com/7.x/avataaars/svg?seed=Denis&backgroundColor=b6e3f4";

  const renderMessageContent = (msg: ChatMessage) => {
    // Hide messages marked as isHidden
    if (msg.isHidden) {
      return null;
    }

    // Render video suggestions
    const videoSuggestionRegex = /\[\[VIDEO_SUGGESTION\]\](.*?)\[\[\/VIDEO_SUGGESTION\]\]/s;
    const videoMatch = msg.content.match(videoSuggestionRegex);

    if (videoMatch && msg.role === 'assistant') {
      try {
        // Robustly extract the JSON object from within the tag content
        const jsonContentRegex = /\{[\s\S]*\}/;
        const jsonMatch = videoMatch[1].trim().match(jsonContentRegex);

        if (!jsonMatch) {
            console.error("No valid JSON object found within VIDEO_SUGGESTION tag:", videoMatch[1].trim());
            return <p className="whitespace-pre-wrap">{msg.content}</p>; // Fallback to plain text if JSON is malformed
        }
        
        const videoData = JSON.parse(jsonMatch[0]); // Parse only the extracted JSON
        const contentParts = msg.content.split(videoSuggestionRegex);
        const preVideoText = contentParts[0].trim();
        const postVideoText = contentParts[contentParts.length - 1].trim();
        


        // Extract video ID for thumbnail
        let videoId = '';
        if (videoData.url && videoData.url.includes('embed/')) {
          videoId = videoData.url.split('embed/')[1].split('?')[0];
        }

        return (
          <div className="space-y-4">
            {preVideoText && <p className="whitespace-pre-wrap">{preVideoText}</p>}
            
            {/* Render the VideoCard component */}
            <VideoCard 
              videoData={videoData} 
              videoId={videoId} 
            />

            {postVideoText && <p className="whitespace-pre-wrap">{postVideoText}</p>}
          </div>
        );
      } catch (e) {
        console.error("Failed to parse video suggestion JSON or extract video data:", e, "Raw match content:", videoMatch[1].trim());
        // If an error occurs in parsing or data extraction, render the original message content as plain text
        return <p className="whitespace-pre-wrap">{msg.content}</p>;
      }
    }


    // Render validation results within the chat (FROM ALEXANDER)
    if (msg.type === 'validation-result' && msg.validationData) {
      const data = msg.validationData;
      
      return (
        <div className="p-4 bg-slate-50 border-2 border-brand-orange/20 rounded-2xl space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-[10px] font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
               <span className="w-4 h-4 rounded-full bg-brand-orange text-white flex items-center justify-center text-[8px]">A</span>
               Анализ от цифрового трекера Александра
            </h3>
          </div>
            
            {isValidationLoading && msg.content.includes("Александр изучает") ? ( // Use msg.content to detect loading state for this specific message
              <div className="flex items-center gap-3 py-2 pl-2">
                 <div className="w-4 h-4 border-2 border-brand-orange/30 border-t-brand-orange rounded-full animate-spin" />
                 <span className="text-xs font-bold text-slate-400">Александр изучает концепцию...</span>
              </div>
            ) : ( // Once loaded, display the actual result
              <div className="space-y-4">
                 <div className={`p-4 rounded-xl border-2 ${data.rating === 'Отлично' ? 'bg-green-50 border-green-200' : data.rating === 'Хорошо' ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'}`}>
                    {/* Removed explicit rating display */}
                    <p className="text-xs font-bold text-slate-700 leading-relaxed italic">{data.comment}</p>
                 </div>
              </div>
            )}
        </div>
      );
    }

    // Render post-validation action buttons within the chat (FROM MAX)
    if (msg.type === 'validation-actions' && msg.validationData) {
        const evaluationForActions = msg.validationData;
        // Only show actions if an action hasn't been taken yet for this evaluation
        if (evaluationForActions.actionTaken) return null;

        return (
            <div className="p-6 bg-slate-50 border-2 border-brand-orange/20 rounded-3xl space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-sm font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
                        Что дальше?
                    </h3>
                </div>
                {/* Horizontal layout for buttons */}
                <div className="flex flex-col md:flex-row gap-2"> 
                    <button
                        onClick={() => onStartPrototype?.()}
                        className="flex-1 py-3 px-4 bg-brand-orange text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-brand-orange/20 hover:scale-[1.02] transition-all"
                    >
                        Сразу создать прототип
                    </button>
                    <button
                        onClick={() => onRefineTask(currentTask.id)}
                        className="flex-1 py-3 px-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:text-brand-dark hover:border-brand-dark transition-all"
                    >
                        Доработать артефакт
                    </button>
                    <button
                        onClick={() => onNextTask(currentTask.id)}
                        className="flex-1 py-3 px-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:text-brand-dark hover:border-brand-dark transition-all"
                    >
                        Следующее задание
                    </button>
                </div>
            </div>
        );
    }

    // Render the idea validation prompt as a chat message (FROM ALEXANDER)
    if (msg.type === 'idea-validation-prompt') {
      // Check if validation for current task (Task 1) has been performed and action taken
      // `evaluation` prop passed to ChatInterface is `state.evaluations[currentTask.id]`.
      // Since this message type only appears for Task 1, `currentTask.id` will be 1.
      if (evaluation?.actionTaken) { // Check evaluation?.actionTaken to hide this prompt
         return null; // Don't render if action already taken
      }

      return (
          <div className="p-6 bg-slate-50 border-2 border-brand-orange/20 rounded-3xl space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-sm font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-brand-orange text-white flex items-center justify-center text-[8px]">A</span>
                    Анализ от цифрового трекера Александра
                </h3>
              </div>
              <p className="text-xs text-slate-500 font-bold">Твоя идея сохранена. Ты можешь провалидировать гипотезу по идее с цифровым трекером Александром. Он даст тебе совет, какие блоки лучше проработать, чтобы идея стала жизнеспособной, и с ней можно было двигаться дальше.</p>
              <div className="flex flex-col md:flex-row gap-2">
                <button
                    onClick={() => onValidateIdea?.()}
                    disabled={isValidationLoading}
                    className="w-full py-3 bg-brand-orange text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-brand-orange/20 hover:scale-[1.02] transition-all"
                >
                    Провалидировать идею
                </button>
                <button
                    onClick={() => onRefineTask(currentTask.id)}
                    className="w-full py-2 bg-white border border-slate-200 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-brand-dark transition-all"
                >
                    Доработать артефакт
                </button>
              </div>
          </div>
      );
    }

    // Render the artifact validation prompt for tasks 2-13 (FROM ALEXANDER)
    if (msg.type === 'artifact-validation-prompt') {
      // Check if validation for current task has been performed and action taken
      if (evaluation?.actionTaken) {
         return null;
      }

      return (
          <div className="p-6 bg-slate-50 border-2 border-brand-orange/20 rounded-3xl space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-sm font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-brand-orange text-white flex items-center justify-center text-[8px]">A</span>
                    Анализ от цифрового трекера Александра
                </h3>
              </div>
              <p className="text-xs text-slate-500 font-bold">Твой артефакт сохранён. Ты можешь провалидировать его с цифровым трекером Александром. Он даст тебе совет, какие аспекты лучше проработать, чтобы твой проект стал сильнее.</p>
              <div className="flex flex-col md:flex-row gap-2">
                <button
                    onClick={() => onValidateArtifact?.()}
                    disabled={isValidationLoading}
                    className="w-full py-3 bg-brand-orange text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-brand-orange/20 hover:scale-[1.02] transition-all"
                >
                    Провалидировать артефакт
                </button>
                <button
                    onClick={() => onRefineTask(currentTask.id)}
                    className="w-full py-2 bg-white border border-slate-200 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-brand-dark transition-all"
                >
                    Доработать артефакт
                </button>
              </div>
          </div>
      );
    }

    const artifactRegex = /\[\[ARTIFACT\]\]([\s\S]*?)\[\[\/ARTIFACT\]\]/i;
    const match = msg.content.match(artifactRegex);

    if (match && msg.role === 'assistant') {
      const parts = msg.content.split(artifactRegex);
      const artifactContent = match[1].trim();
      // Use message-specific flags to determine if this specific artifact has been saved/rejected
      const isSavedForThisMessage = msg.artifactSaved; 

      return (
        <div className="space-y-4">
          {parts[0] && <p className="whitespace-pre-wrap">{parts[0]}</p>}
          <div className="p-5 bg-brand-orange/10 border-2 border-brand-orange rounded-2xl relative overflow-hidden group">
            <p className="text-sm font-black text-brand-orange uppercase tracking-widest mb-2">Артефакт готов:</p>
            <p className="text-slate-800 font-bold leading-relaxed">{artifactContent}</p>
            <div className="mt-4 flex gap-3">
              {!isSavedForThisMessage ? ( 
                <>
                  <button 
                    onClick={() => onSaveArtifact(artifactContent, msg.id)}
                    className="px-4 py-2 bg-brand-orange text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-brand-orange/20 hover:scale-105 active:scale-95 transition-all"
                  >
                    Сохранить в проект
                  </button>
                  <button 
                    onClick={() => onRejectArtifact(msg.id)}
                    className="px-4 py-2 bg-white border border-slate-200 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-brand-dark transition-all"
                  >
                    Отклонить
                  </button>
                </>
              ) : ( 
                <div className="flex items-center gap-2 text-brand-green font-black text-[10px] uppercase tracking-widest">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                  Сохранено
                </div>
              )}
            </div>
          </div>
          {parts[2] && <p className="whitespace-pre-wrap">{parts[2]}</p>}
        </div>
      );
    }

    // Special styling for AI refine prompts
    if (msg.isRefinePrompt && msg.role === 'assistant') {
      return (
        <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-2xl space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <h3 className="text-[10px] font-black text-blue-700 uppercase tracking-widest flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-700 text-white rounded-full flex items-center justify-center text-[8px]">?</span>
            Уточнение
          </h3>
          <p className="text-xs font-bold text-slate-700 leading-relaxed italic">{msg.content}</p>
        </div>
      );
    }

    return <p className="whitespace-pre-wrap">{msg.content}</p>;
  };

  return (
    <div className="flex flex-col h-full bg-white relative overflow-hidden">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth pb-48">
        {chatHistory.length === 0 && !isLoading && (
          <div className="flex justify-center items-center h-full">
            <div className="text-slate-300 animate-pulse font-black uppercase tracking-widest text-xs">Макс на связи...</div>
          </div>
        )}

        {chatHistory.map((msg) => {
          if (msg.isHidden) return null; // Do not render hidden messages

          // Dynamic Avatar Selection
          let currentAvatar = maxAvatar;
          if (msg.role === 'user') {
             currentAvatar = "https://api.dicebear.com/7.x/avataaars/svg?seed=User";
          } else if (msg.type === 'validation-result' || msg.type === 'idea-validation-prompt' || msg.type === 'artifact-validation-prompt' || msg.type === 'artifact-review') {
             currentAvatar = alexanderAvatar;
          } else if (msg.fromMode === 'theory') {
             currentAvatar = denisAvatar;
          }

          return (
            <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'animate-in fade-in slide-in-from-bottom-2 duration-500'}`}>
              <div className="w-10 h-10 rounded-2xl overflow-hidden shrink-0 border border-slate-100 shadow-sm">
                <img src={currentAvatar} alt="Avatar" className="w-full h-full object-cover" />
              </div>
              <div className={`max-w-[75%] p-5 rounded-3xl shadow-sm ${
                msg.role === 'user' ? 'bg-brand-orange text-white rounded-tr-none' : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-200'
              }`}>
                <div className="text-sm leading-relaxed font-medium">
                  {renderMessageContent(msg)}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-4 animate-pulse">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 border border-slate-200" />
            <div className="bg-slate-100 h-12 w-32 rounded-3xl rounded-tl-none border border-slate-200 flex items-center justify-center">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white to-transparent pt-10">
        <div className="max-w-4xl mx-auto space-y-4">
          {/* Hot buttons for quick actions */}
          <div className="flex gap-2 justify-center mb-4">
            <button
              onClick={handleTheoryButton}
              disabled={isLoading || isValidationLoading}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                activeHotButton === 'theory'
                  ? 'bg-brand-orange border border-brand-orange text-white hover:bg-orange-600'
                  : 'bg-white border border-slate-200 text-slate-500 hover:text-brand-dark hover:border-brand-dark'
              }`}
            >
              {activeHotButton === 'theory' ? '← Вернуться к проекту' : 'Объясни теорию'}
            </button>
            <button
              onClick={handleExampleButton}
              disabled={isLoading || isValidationLoading}
              className="px-4 py-2 rounded-full text-xs font-medium transition-all bg-white border border-slate-200 text-slate-500 hover:text-brand-dark hover:border-brand-dark"
            >
              Поделись примером
            </button>
            <button
              onClick={handleVideoButton}
              disabled={isLoading || isValidationLoading || !currentTask.videos || currentTask.videos.length === 0}
              className="px-4 py-2 rounded-full text-xs font-medium transition-all disabled:opacity-40 bg-white border border-slate-200 text-slate-500 hover:text-brand-dark hover:border-brand-dark"
            >
              Предложи видео
            </button>
          </div>

          {/* Input form */}
          <form onSubmit={handleSubmit} className="relative group">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { 
                if (e.key === 'Enter' && !e.shiftKey) { 
                  e.preventDefault(); 
                  handleSubmit(); 
                } 
              }}
              placeholder="Напиши Максу..."
              className="w-full bg-white border-2 border-slate-100 rounded-[2rem] px-8 py-4 pr-44 text-sm font-medium shadow-xl focus:border-brand-orange outline-none transition-all resize-none"
              rows={1}
              disabled={isLoading || isValidationLoading}
            />
            <button type="submit" disabled={!input.trim() || isLoading || isValidationLoading} className="absolute right-2 top-2 bottom-2 px-6 bg-brand-dark text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all">
              {isLoading ? '...' : 'Отправить'}
            </button>
          </form>
        </div>
      </div>


    </div>
  );
};

export default ChatInterface;
