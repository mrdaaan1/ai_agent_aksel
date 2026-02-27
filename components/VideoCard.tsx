
import React from 'react';

interface VideoCardProps {
  videoData: { url: string; title: string };
  videoId: string; // Extracted YouTube video ID
}

const VideoCard: React.FC<VideoCardProps> = ({ videoData, videoId }) => {
  return (
    <div className="max-w-[320px] w-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500 group">
      <div className="aspect-video bg-slate-100 relative">
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=0`}
          title={videoData.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full"
          referrerPolicy="no-referrer"
        ></iframe>
      </div>
      <div className="p-3 bg-slate-50/50 border-t border-slate-100">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[8px] font-black bg-blue-600 text-white px-1.5 py-0.5 rounded uppercase tracking-widest">Курс</span>
          <p className="text-[10px] font-bold text-slate-800 line-clamp-1">{videoData.title}</p>
        </div>
      </div>
    </div>
  );
};

export default VideoCard;
