
import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, AIMode, AppFile } from '../types';

interface AIHelperProps {
  onSendMessage: (question: string, mode?: AIMode, file?: AppFile) => void;
  isLoading: boolean;
  chatHistory: ChatMessage[];
  taskId: number;
  onQuickStartChat: (taskId: number) => void;
  chatHelperRef: React.RefObject<HTMLDivElement>;
}

const QUICK_QUESTIONS = [
  'Объясни проще',
  'Приведи пример',
  'Почему это важно?',
];

const SimpleMarkdown: React.FC<{ text: string }> = ({ text }) => {
    const formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');
    return <div className="text-sm text-slate-800 font-medium whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: formattedText.replace(/\n/g, '<br />') }} />;
};


const AIHelper: React.FC<AIHelperProps> = ({ onSendMessage, isLoading, chatHistory, taskId, onQuickStartChat, chatHelperRef }) => {
  const [question, setQuestion] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (chatEndRef.current) {
      if (isInitialMount.current) {
        isInitialMount.current = false;
        if (chatHistory.length > 0) {
          chatEndRef.current.scrollIntoView({ behavior: 'instant' });
        }
      } else {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [chatHistory.length, isLoading]);

  const handleQuestionSubmit = (q: string) => {
    if (!q.trim() || isLoading) return;
    onSendMessage(q);
    setQuestion('');
  };

  const handleQuickStartClick = () => {
    if (isLoading) return;
    onQuickStartChat(taskId);
    if (chatHelperRef.current) {
      chatHelperRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const maxAvatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=crop";

  return (
    <div className="sber-card sticky top-28 overflow-hidden flex flex-col" ref={chatHelperRef}>
      <div className="p-6 bg-slate-50 border-b border-brand-border flex items-center gap-4">
        <div className="relative">
          <img 
            src={maxAvatar} 
            className="w-12 h-12 rounded-2xl object-cover shadow-sm ring-2 ring-white" 
            alt="Max" 
          />
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
        </div>
        <div>
          <h3 className="text-sm font-black text-brand-dark uppercase tracking-widest">Макс, твой ментор</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Всегда на связи</p>
        </div>
      </div>
      
      <div className="max-h-[500px] overflow-y-auto p-6 bg-white space-y-4">
          {chatHistory.length === 0 && !isLoading && (
            <div className="flex gap-3 animate-in slide-in-from-left-2 duration-300">
                <div className="w-8 h-8 rounded-xl bg-brand-dark text-white flex items-center justify-center text-xs font-black shrink-0 overflow-hidden">
                  <img src={maxAvatar} className="w-full h-full object-cover" alt="M" />
                </div>
                <div className="p-4 rounded-2xl max-w-md shadow-sm border bg-brand-gray text-slate-800 border-brand-border">
                  <p className="text-sm font-bold">Привет, я Макс! 👋 Твой ко-фаундер. Могу отвечать на твои вопросы по созданию стартапа или помочь с заданием.</p>
                </div>
            </div>
          )}

          {chatHistory.map(msg => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'animate-in slide-in-from-left-2 duration-300'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-xl bg-brand-dark text-white flex items-center justify-center text-xs font-black shrink-0 overflow-hidden">
                      <img src={maxAvatar} className="w-full h-full object-cover" alt="M" />
                    </div>
                  )}
                  <div className={`p-4 rounded-2xl max-w-md shadow-sm border ${
                    msg.role === 'user' 
                      ? 'bg-brand-orange text-white border-brand-orange' 
                      : 'bg-brand-gray text-slate-800 border-brand-border'
                  }`}>
                      {msg.role === 'user' ? <p className="text-sm font-bold">{msg.content}</p> : <SimpleMarkdown text={msg.content} />}
                  </div>
              </div>
          ))}
          {isLoading && (
              <div className="flex gap-3 animate-in slide-in-from-left-2 duration-300">
                  <div className="w-8 h-8 rounded-xl bg-brand-dark text-white flex items-center justify-center text-xs font-black shrink-0 overflow-hidden">
                      <img src={maxAvatar} className="w-full h-full object-cover" alt="M" />
                  </div>
                  <div className="p-4 rounded-2xl bg-brand-gray border border-brand-border flex items-center gap-3">
                      <div className="flex gap-1.5 items-center px-2 py-1">
                          <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                          <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                          <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-300"></div>
                      </div>
                      <span className="text-sm font-bold text-slate-800">Макс думает...</span>
                  </div>
              </div>
          )}
          <div ref={chatEndRef} />
      </div>

      <div className="p-6 border-t border-brand-border bg-slate-50 space-y-4">
        <div className="flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map(q => (
                <button 
                    key={q}
                    onClick={() => handleQuestionSubmit(q)}
                    disabled={isLoading}
                    className="px-3 py-1.5 bg-white text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-tight hover:text-brand-orange hover:border-brand-orange transition-all border border-brand-border shadow-sm active:scale-95"
                >
                    {q}
                </button>
            ))}
        </div>
        <div className="flex justify-center mb-2">
          <button 
            onClick={handleQuickStartClick}
            disabled={isLoading}
            className="px-4 py-2 bg-white text-brand-orange rounded-xl text-xs font-black uppercase tracking-tight hover:text-white hover:bg-brand-orange transition-all border border-brand-orange shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
            Помощь Макса
          </button>
        </div>
        <div className="relative">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => { 
              if (e.key === 'Enter' && !e.shiftKey) { 
                e.preventDefault(); 
                handleQuestionSubmit(question); 
              } 
            }}
            placeholder="Задай вопрос Максу..."
            className="w-full bg-white border-brand-border border-2 rounded-2xl px-4 py-4 pr-16 text-sm font-bold focus:ring-4 focus:ring-brand-orange/5 focus:border-brand-orange outline-none transition-all shadow-inner resize-none"
            rows={2}
            disabled={isLoading}
          />
          <button
            onClick={() => handleQuestionSubmit(question)}
            disabled={!question.trim() || isLoading}
            className="absolute right-3 bottom-3 p-3 bg-brand-dark text-white rounded-xl hover:bg-black transition-all shadow-lg disabled:opacity-50 active:scale-90"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIHelper;