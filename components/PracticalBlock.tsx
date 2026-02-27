
import React, { useState, useEffect } from 'react';
import { Task, EvaluationGrade, EvaluationResult, AIMode, AppFile } from '../types';

interface PracticalBlockProps {
  task: Task;
  onAiAction: (mode: AIMode, payload: any) => Promise<string>;
  isLoading: boolean;
  onFinalUpdate: (finalText: string) => void;
  initialValue: string;
  onEvaluationUpdate: (nodeId: string, result: EvaluationResult) => void;
  evaluations: Record<string, EvaluationResult>;
  onGenerateAndDownloadPitch: () => void;
  onHintUpdate: (nodeId: string, hintText: string) => void;
  onExampleUpdate: (nodeId: string, exampleText: string) => void;
  hints: Record<string, string>;
  examples: Record<string, string>;
  hasAtLeastOneArtifact: boolean;
  onSendMessage: (text: string, mode?: AIMode, file?: AppFile) => void;
}

const SimpleMarkdown: React.FC<{ text: string }> = ({ text }) => {
    const formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/^### (.*$)/gim, '<h3 class="text-md font-bold text-slate-800 mt-2 mb-1">$1</h3>')
        .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-slate-900 mt-3 mb-2">$1</h2>')
        .replace(/^# (.*$)/gim, '<h1 class="text-xl font-black text-slate-900">$1</h1>');

    return <div className="text-sm font-medium text-slate-700" dangerouslySetInnerHTML={{ __html: formattedText.replace(/\n/g, '<br />') }} />;
};


const PracticalBlock: React.FC<PracticalBlockProps> = ({ 
    task, onAiAction, isLoading, onFinalUpdate, initialValue, 
    onEvaluationUpdate, evaluations, onSendMessage,
    onExampleUpdate, examples, hasAtLeastOneArtifact
}) => {
  const [nodeContents, setNodeContents] = useState<Record<string, string>>({});
  const [loadingFeedback, setLoadingFeedback] = useState<Record<string, boolean>>({});
  const [loadingExamples, setLoadingExamples] = useState<Record<string, boolean>>({});
  const [hiddenExamples, setHiddenExamples] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if(initialValue) {
        try {
            const parsed = JSON.parse(initialValue);
            if (typeof parsed === 'object' && parsed !== null) {
                setNodeContents(parsed);
            }
        } catch (e) {
             const finalNode = task.practicalNodes?.[task.practicalNodes.length - 1];
             if(finalNode && task.practicalNodes?.length === 1){
                setNodeContents({ [finalNode.id] : initialValue });
             } else {
                setNodeContents({ [task.practicalNodes?.[0]?.id || 'summary'] : initialValue });
             }
        }
    } else {
      setNodeContents({});
    }
  }, [initialValue, task.id]);

  const parseFeedback = (text: string): { comment: string, rating: EvaluationGrade | null } => {
    const ratingMatch = text.match(/\[RATING\]:\s*(Требует доработки|Хорошо|Отлично)/);
    const commentMatch = text.match(/\[COMMENT\]:\s*([\s\S]*)/);
    return {
        rating: ratingMatch ? ratingMatch[1] as EvaluationGrade : null,
        comment: commentMatch ? commentMatch[1].trim() : text.trim()
    };
  };

  const handleContentChange = (nodeId: string, content: string) => {
    const newContents = { ...nodeContents, [nodeId]: content };
    setNodeContents(newContents);
    const finalNodeId = task.practicalNodes?.[task.practicalNodes.length - 1]?.id;
    if (nodeId === finalNodeId && task.practicalNodes?.length === 1) {
        onFinalUpdate(content);
    } else {
         onFinalUpdate(JSON.stringify(newContents));
    }
  };

  const handleGetFeedback = async (nodeId: string) => {
    const content = nodeContents[nodeId];
    if (!content) return;
    setLoadingFeedback(prev => ({...prev, [nodeId]: true }));
    const aiResponse = await onAiAction('critique-node', { nodeId, nodeContent: content });
    const parsed = parseFeedback(aiResponse);
    setLoadingFeedback(prev => ({...prev, [nodeId]: false }));
    if (parsed.rating) {
        onEvaluationUpdate(nodeId, { rating: parsed.rating, comment: parsed.comment });
    }
  };

  const handleGetExample = async (nodeId: string) => {
    setLoadingExamples(prev => ({ ...prev, [nodeId]: true }));
    setHiddenExamples(prev => ({ ...prev, [nodeId]: false }));
    const exampleText = await onAiAction('generate-example', { nodeId });
    onExampleUpdate(nodeId, exampleText);
    setLoadingExamples(prev => ({ ...prev, [nodeId]: false }));
  }

  const handleSynthesize = async () => {
     const finalNodeId = task.practicalNodes?.[task.practicalNodes.length - 1]?.id;
     if (!finalNodeId) return;
     setLoadingFeedback(prev => ({...prev, [finalNodeId]: true }));
     const nodesToSummarize = { ...nodeContents };
     delete nodesToSummarize[finalNodeId];
     const aiResponse = await onAiAction('synthesize-idea', { nodeId: finalNodeId, allNodesContent: nodesToSummarize });
     handleContentChange(finalNodeId, aiResponse);
     setLoadingFeedback(prev => ({...prev, [finalNodeId]: false }));
  }

  return (
    <div className="space-y-10">
      <div className="sber-card overflow-hidden">
        <div className="p-6 border-b border-brand-border bg-slate-50/50">
          <h2 className="text-sm font-black text-brand-dark uppercase tracking-widest">Блок 2: Практика</h2>
          <p className="text-slate-500 mt-1 text-sm">{task.educationalContent}</p>
        </div>
        <div className="divide-y divide-brand-border">
          {task.practicalNodes?.map((node, index) => {
              const nodeEvaluation = evaluations[node.id];
              const nodeExample = examples[node.id];
              const isExampleVisible = (loadingExamples[node.id] || nodeExample) && !hiddenExamples[node.id];
              
              const isSummaryNode = ['summary', 'idea', 'final_artifact'].includes(node.id);
              
              let isSynthesisEnabled = false;
              if (isSummaryNode) {
                  const finalNodeValue = nodeContents[node.id]?.trim() || '';
                  // synthesis available ONLY if textbox is empty
                  if (finalNodeValue.length === 0) {
                      if (task.id === 10) {
                          isSynthesisEnabled = hasAtLeastOneArtifact;
                      } else {
                          const firstNodeId = task.practicalNodes?.[0]?.id;
                          const secondNodeId = task.practicalNodes?.[1]?.id;
                          isSynthesisEnabled = !!(nodeContents[firstNodeId]?.trim() && nodeContents[secondNodeId]?.trim());
                      }
                  }
              }

              return (
                  <div key={node.id} className="p-6 space-y-4">
                      <div className="flex items-start justify-between">
                          <h3 className="font-black text-brand-dark flex items-center gap-3">
                             <span className="w-7 h-7 rounded-full bg-brand-dark text-white text-xs flex items-center justify-center shrink-0">{index + 1}</span>
                             {node.title}
                          </h3>
                          {nodeEvaluation?.rating && (
                              <div className={`px-3 py-1 text-xs font-bold rounded-full ${nodeEvaluation.rating === 'Отлично' ? 'bg-green-100 text-green-700' : nodeEvaluation.rating === 'Хорошо' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                                  {nodeEvaluation.rating}
                              </div>
                          )}
                      </div>
                      <div className="flex items-start gap-4">
                          <p className="flex-1 text-sm text-slate-500 font-medium leading-relaxed">{node.description}</p>
                           {!isSummaryNode && (
                              <button onClick={() => handleGetExample(node.id)} disabled={loadingExamples[node.id] || isLoading} className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-brand-orange transition-colors shrink-0">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
                                  Пример от Макса
                              </button>
                           )}
                      </div>
                      
                      {isExampleVisible && (
                          <div className="p-6 bg-blue-50 border border-blue-200 rounded-2xl animate-in slide-in-from-bottom-2 duration-300 relative group">
                              <span className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-2 block">Пример от Макса:</span>
                              {loadingExamples[node.id] ? <div className="animate-pulse text-sm">Думаю...</div> : <SimpleMarkdown text={nodeExample || ''} />}
                          </div>
                      )}

                      <textarea
                          placeholder={node.placeholder}
                          className="w-full min-h-[140px] p-6 text-sm font-medium bg-white border border-brand-border rounded-2xl focus:border-brand-orange outline-none transition-all shadow-inner"
                          value={nodeContents[node.id] || ''}
                          onChange={(e) => handleContentChange(node.id, e.target.value)}
                          disabled={isLoading && (loadingFeedback[node.id] || (isSummaryNode && index === task.practicalNodes.length - 1))}
                      />

                      <div className="flex gap-4">
                          {isSummaryNode ? (
                              <button 
                                onClick={handleSynthesize} 
                                disabled={isLoading || !isSynthesisEnabled} 
                                title={nodeContents[node.id]?.trim() ? "Кнопка недоступна, так как вы уже ввели текст. Очистите поле, чтобы сгенерировать заново." : ""}
                                className={`px-6 py-3 bg-brand-green text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all ${!isSynthesisEnabled ? 'opacity-30 cursor-not-allowed grayscale' : 'hover:scale-105 active:scale-95 shadow-md'}`}
                              >
                                  {loadingFeedback[node.id] ? 'Сборка...' : (task.id === 10 ? 'Собрать финальный питч-дек' : 'Собрать результат')}
                              </button>
                          ) : (
                              <button 
                                onClick={() => handleGetFeedback(node.id)} 
                                disabled={!nodeContents[node.id] || isLoading} 
                                className="px-6 py-3 bg-brand-dark text-white rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 hover:bg-black transition-all"
                              >
                                  {loadingFeedback[node.id] ? 'Проверка...' : 'Проверить шаг'}
                              </button>
                          )}
                      </div>

                      {nodeEvaluation?.comment && !loadingFeedback[node.id] && (
                          <div className="p-6 bg-brand-gray border border-brand-border rounded-2xl">
                              <span className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2 block">Фидбэк от Макса:</span>
                              <SimpleMarkdown text={nodeEvaluation.comment} />
                          </div>
                      )}
                  </div>
              )
          })}
        </div>
      </div>
    </div>
  );
};

export default PracticalBlock;
