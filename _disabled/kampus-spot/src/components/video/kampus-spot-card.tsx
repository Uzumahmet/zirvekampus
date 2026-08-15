'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Share2, ShieldCheck, Rocket, UserCheck, MoreHorizontal } from 'lucide-react';
import { HLSPlayer } from './hls-player';
import { VideoCommentsModal } from './video-comments-modal';
import type { KampüsSpotVideo } from '@/types/video';

interface KampüsSpotCardProps {
  video: KampüsSpotVideo;
  isCurrent?: boolean;
}

export const KampüsSpotCard: React.FC<KampüsSpotCardProps> = ({ video, isCurrent = true }) => {
  const [isLiked, setIsLiked] = useState(video.is_liked_by_user || false);
  const [likesCount, setLikesCount] = useState(video.likes_count || 0);
  const [commentsCount, setCommentsCount] = useState(video.comments_count || 0);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleLike = async () => {
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    setLikesCount((prev) => (newLikedState ? prev + 1 : prev - 1));

    try {
      await fetch(`/api/video/${video.id}/like`, { method: 'POST' });
    } catch (err) {
      console.error('Like error:', err);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: video.title,
        text: `${video.title} - Zirve Kampüs Spot`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Video bağlantısı kopyalandı!');
    }
  };

  return (
    <>
      <div className="relative w-full h-full max-w-md mx-auto bg-black rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl border border-border/60 flex flex-col select-none">
        {/* Video Stream Player */}
        <HLSPlayer
          src={video.video_url}
          autoplay={isCurrent}
          onDoubleTapLike={toggleLike}
          className="w-full h-full"
        />

        {/* Top Bar Overlay */}
        <div className="absolute top-4 inset-x-4 flex items-center justify-between z-20 pointer-events-none">
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 pointer-events-auto">
            <span className="w-2 h-2 rounded-full bg-erciyes-red animate-ping" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Spot</span>
          </div>
        </div>

        {/* Right Action Sidebar (Buttons) */}
        <div className="absolute right-4 bottom-24 flex flex-col items-center gap-5 z-20">
          {/* Author Avatar */}
          <Link href={`/${video.author.username}`} className="group relative">
            <div className="w-11 h-11 rounded-full border-2 border-erciyes-red overflow-hidden bg-zinc-800 flex items-center justify-center font-bold text-white shadow-lg">
              {video.author.avatar_url ? (
                <img src={video.author.avatar_url} alt={video.author.name} className="w-full h-full object-cover" />
              ) : (
                video.author.name.substring(0, 2).toUpperCase()
              )}
            </div>
            {video.author.is_verified_edu && (
              <div className="absolute -bottom-1 -right-1 bg-erciyes-red text-white p-0.5 rounded-full shadow" title="Okul E-postası Onaylı">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
            )}
          </Link>

          {/* Like Button */}
          <button
            onClick={toggleLike}
            className="flex flex-col items-center gap-1 group text-white hover:scale-110 transition-transform"
          >
            <div className={`p-3 rounded-full backdrop-blur-md border transition-all ${
              isLiked
                ? 'bg-red-500/20 border-red-500 text-red-500'
                : 'bg-black/40 border-white/10 text-white hover:bg-black/60'
            }`}>
              <Heart className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} />
            </div>
            <span className="text-xs font-bold text-white drop-shadow">{likesCount}</span>
          </button>

          {/* Comment Button */}
          <button
            onClick={() => setIsCommentsOpen(true)}
            className="flex flex-col items-center gap-1 group text-white hover:scale-110 transition-transform"
          >
            <div className="p-3 rounded-full bg-black/40 border border-white/10 backdrop-blur-md hover:bg-black/60 text-white transition-all">
              <MessageCircle className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-white drop-shadow">{commentsCount}</span>
          </button>

          {/* Share Button */}
          <button
            onClick={handleShare}
            className="flex flex-col items-center gap-1 group text-white hover:scale-110 transition-transform"
          >
            <div className="p-3 rounded-full bg-black/40 border border-white/10 backdrop-blur-md hover:bg-black/60 text-white transition-all">
              <Share2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-white drop-shadow">Paylaş</span>
          </button>
        </div>

        {/* Bottom Info Overlay */}
        <div className="absolute bottom-4 inset-x-4 pr-16 z-20 flex flex-col gap-2 pointer-events-auto">
          {/* Author details */}
          <div className="flex items-center gap-2">
            <Link href={`/${video.author.username}`} className="font-bold text-white text-sm hover:underline flex items-center gap-1.5 drop-shadow">
              @{video.author.username}
              {video.author.is_verified_edu && (
                <span className="bg-white/10 text-white text-[10px] px-1.5 py-0.5 rounded-full border border-white/20 flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-blue-400" />
                  {video.author.university || 'Erciyes Üni'}
                </span>
              )}
            </Link>
          </div>

          {/* Video Title & Description with 3 Dots Expand */}
          <div className="text-white drop-shadow">
            <h4 className={`text-sm font-semibold leading-snug ${isExpanded ? '' : 'line-clamp-2'}`}>
              {video.title}
            </h4>

            {video.description && (
              <div className="mt-1">
                <p className={`text-xs text-zinc-200 font-normal leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                  {video.description}
                </p>
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-zinc-300 hover:text-white transition-colors"
                >
                  {isExpanded ? (
                    'Daha az göster'
                  ) : (
                    <>
                      <span>daha fazla</span>
                      <MoreHorizontal className="w-3.5 h-3.5 inline" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Linked Project Badge */}
          {(video.related_project || video.project_id) && (
            <Link
              href={`/projeler/${video.related_project?.slug || video.project_id}`}
              className="mt-1 self-start inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 via-erciyes-red to-orange-500 text-white border border-white/30 px-3.5 py-1.5 rounded-xl font-black text-xs shadow-lg hover:scale-105 active:scale-95 transition-all"
            >
              <Rocket className="w-4 h-4" />
              <span>Projeye Git {video.related_project?.title ? `(${video.related_project.title})` : ''}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Video Comments Modal / Drawer */}
      <VideoCommentsModal
        isOpen={isCommentsOpen}
        onClose={() => setIsCommentsOpen(false)}
        videoId={video.id}
        commentsCount={commentsCount}
        onCommentAdded={() => setCommentsCount((prev) => prev + 1)}
      />
    </>
  );
};
