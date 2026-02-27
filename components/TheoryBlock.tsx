
import React, { useState, useEffect, useRef } from 'react';
import { Task } from '../types';

interface TheoryBlockProps {
  task: Task;
}

const SimpleMarkdown: React.FC<{ text: string }> = ({ text }) => {
    const formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/^### (.*$)/gim, '<h3 class="text-md font-bold text-slate-800 mt-2 mb-1">$1</h3>')
        .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-slate-900 mt-3 mb-2">$1</h2>');

    return <div className="text-sm font-medium text-slate-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: formattedText.replace(/\n/g, '<br />') }} />;
};

const TheoryBlock: React.FC<TheoryBlockProps> = ({ task }) => {
  const [activeTab, setActiveTab] = useState<'video' | 'summary' | 'materials'>('video');
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [dragState, setDragState] = useState({ isDragging: false, startX: 0, currentOffset: 0 });
  const [hasMoved, setHasMoved] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const videoCount = task.videos?.length || 0;

  useEffect(() => {
    setCurrentVideoIndex(0);
    setShowVideo(false);
  }, [task.id]);

  const handleDragStart = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (videoCount <= 1) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    setDragState({ isDragging: true, startX: clientX, currentOffset: 0 });
    setHasMoved(false);
    if (containerRef.current) {
      containerRef.current.style.transition = 'none';
    }
  };

  const handleDragMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!dragState.isDragging) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const offset = clientX - dragState.startX;
    
    if (Math.abs(offset) > 5) {
        setHasMoved(true);
    }
    
    setDragState(prev => ({ ...prev, currentOffset: offset }));
  };

  const handleDragEnd = () => {
    if (!dragState.isDragging) return;
    
    const finalOffset = dragState.currentOffset;
    setDragState({ isDragging: false, startX: 0, currentOffset: 0 });

    if (containerRef.current) {
      containerRef.current.style.transition = 'transform 0.3s ease-in-out';
    }

    const threshold = 50;
    let newIndex = currentVideoIndex;

    if (finalOffset < -threshold && currentVideoIndex < videoCount - 1) {
      newIndex++;
      setShowVideo(false);
    } else if (finalOffset > threshold && currentVideoIndex > 0) {
      newIndex--;
      setShowVideo(false);
    }
    
    setCurrentVideoIndex(newIndex);
  };

  const handleThumbnailClick = (e: React.MouseEvent) => {
    // Если был значительный сдвиг (свайп), не открываем видео
    if (hasMoved) return;
    setShowVideo(true);
  };


  const currentVideo = task.videos?.[currentVideoIndex];

  return (
    <div className="sber-card">
      <div className="p-6">
        <h2 className="text-sm font-black text-brand-dark uppercase tracking-widest">Блок 1: Теория</h2>
        <p className="text-slate-500 mt-1 text-sm">{task.introText}</p>
      </div>
      <div className="flex border-t border-b border-brand-border">
        <TabButton id="video" activeTab={activeTab} setActiveTab={setActiveTab} label="Видеоуроки" />
        <TabButton id="summary" activeTab={activeTab} setActiveTab={setActiveTab} label="Резюме" />
        <TabButton id="materials" activeTab={activeTab} setActiveTab={setActiveTab} label="Материалы" />
      </div>
      <div className="p-6">
        {activeTab === 'video' && (
          <div className="space-y-4">
            <div 
              onMouseDown={handleDragStart}
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              onTouchStart={handleDragStart}
              onTouchMove={handleDragMove}
              onTouchEnd={handleDragEnd}
              className="aspect-video bg-slate-100 rounded-xl overflow-hidden shadow-inner relative group cursor-grab active:cursor-grabbing"
            >
              {videoCount > 0 ? (
                <div
                  ref={containerRef} 
                  className="flex h-full w-full"
                  style={{ 
                    transform: `translateX(calc(-${currentVideoIndex * 100}% + ${dragState.currentOffset}px))`,
                    transition: dragState.isDragging ? 'none' : 'transform 0.3s ease-in-out',
                  }}
                >
                  {task.videos?.map((video, index) => (
                    <div key={index} className="w-full h-full flex-shrink-0">
                      {showVideo && index === currentVideoIndex ? (
                        <iframe
                          className="w-full h-full"
                          src={`${video.url}?autoplay=1`}
                          title="YouTube video player"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        ></iframe>
                      ) : (
                        <div onClick={handleThumbnailClick} className="w-full h-full cursor-pointer relative">
                          <img 
                            src={`https://images.unsplash.com/photo-1556761175-b413da4baf72?q=80&w=1974&auto=format&fit=crop&seed=${task.id}-${index}`}
                            alt="Обложка видео" 
                            className="w-full h-full object-cover"
                            draggable="false"
                          />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300">
                            <div className="w-20 h-20 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                              <svg className="w-10 h-10 text-white ml-1" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z"></path></svg>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-center text-slate-400 p-4">
                  <p className="font-bold">Видеоуроки скоро появятся...</p>
                </div>
              )}
            </div>
            {videoCount > 0 && (
              <div className="space-y-2">
                 <p className="text-xs font-bold text-brand-dark text-center min-h-[16px]">{currentVideo?.title}</p>
                 <div className="flex items-center justify-center gap-2">
                    {task.videos?.map((video, index) => (
                      <button 
                        key={index}
                        onClick={() => {
                          setCurrentVideoIndex(index);
                          setShowVideo(false);
                        }}
                        className={`w-6 h-1.5 rounded-full transition-all ${currentVideoIndex === index ? 'bg-brand-orange w-10' : 'bg-slate-200 hover:bg-slate-300'}`}
                      />
                    ))}
                 </div>
              </div>
            )}
          </div>
        )}
        {activeTab === 'summary' && (
          <div className="prose prose-sm prose-slate max-w-none">
             <SimpleMarkdown text={task.videoSummary || 'Резюме скоро появится...'} />
          </div>
        )}
        {activeTab === 'materials' && (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {task.downloadableResources?.map((res, idx) => (
                <a 
                  key={idx} 
                  href={res.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-4 bg-slate-50 border border-brand-border rounded-xl hover:bg-brand-orange/5 hover:border-brand-orange/30 transition-all group"
                >
                   <svg className="w-6 h-6 text-slate-400 group-hover:text-brand-orange transition-colors shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
                  <span className="text-sm font-bold text-brand-dark">{res.label}</span>
                </a>
              ))}
              {(!task.downloadableResources || task.downloadableResources.length === 0) && <p className="text-slate-400 italic text-sm">Дополнительные материалы скоро появятся...</p>}
            </div>
        )}
      </div>
    </div>
  );
};

const TabButton: React.FC<{id: any, activeTab: any, setActiveTab: any, label: string}> = ({ id, activeTab, setActiveTab, label}) => (
    <button
        onClick={() => setActiveTab(id)}
        className={`flex-1 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
            activeTab === id ? 'text-brand-orange border-brand-orange' : 'text-slate-400 border-transparent hover:bg-slate-50'
        }`}
    >
        {label}
    </button>
)

export default TheoryBlock;
