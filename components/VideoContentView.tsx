import React, { useState } from 'react';
import { STARTUP_TASKS } from '../constants';

interface VideoContentViewProps {
  onClose: () => void;
}

const VideoContentView: React.FC<VideoContentViewProps> = ({ onClose }) => {
  const [activeVideo, setActiveVideo] = useState<{ url: string; title: string; taskTitle: string } | null>(null);

  // Собираем все видео из задач
  const allVideos = STARTUP_TASKS
    .filter(task => task.videos && task.videos.length > 0)
    .flatMap(task =>
      (task.videos || []).map(video => ({
        url: video.url,
        title: video.title,
        taskTitle: task.title,
        taskIcon: task.icon,
        taskId: task.id,
      }))
    );

  return (
    <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M4 6h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2z"/>
              </svg>
            </div>
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Видеоконтент</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Список видео */}
          <div className="w-72 shrink-0 border-r border-slate-100 overflow-y-auto">
            {allVideos.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-sm">
                Видео пока не добавлены
              </div>
            ) : (
              <div className="p-3 space-y-1">
                {allVideos.map((video, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveVideo(video)}
                    className={`w-full text-left px-3 py-3 rounded-xl transition-all ${
                      activeVideo?.url === video.url
                        ? 'bg-orange-50 border border-orange-200'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl shrink-0 mt-0.5">{video.taskIcon}</span>
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate ${activeVideo?.url === video.url ? 'text-orange-600' : 'text-slate-700'}`}>
                          {video.title}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{video.taskTitle}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Плеер */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {activeVideo ? (
              <div className="flex flex-col h-full">
                <div className="px-5 py-3 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-800">{activeVideo.title}</p>
                  <p className="text-xs text-slate-400">{activeVideo.taskTitle}</p>
                </div>
                <div className="flex-1 p-4">
                  <iframe
                    src={`${activeVideo.url}?autoplay=1`}
                    title={activeVideo.title}
                    className="w-full h-full rounded-xl"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </div>
                <p className="font-bold text-sm">Выберите видео</p>
                <p className="text-xs mt-1">Нажмите на видео из списка слева</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoContentView;
