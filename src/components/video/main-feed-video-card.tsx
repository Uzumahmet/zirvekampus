'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Video, Maximize2, ShieldCheck, Rocket, Heart, MessageCircle, Share2 } from 'lucide-react';
import { HLSPlayer } from './hls-player';
import { VideoCommentsModal } from './video-comments-modal';
import KoleksiyonaEkleButonu from '@/components/shared/koleksiyona-ekle-butonu';
import type { KampüsSpotVideo } from '@/types/video';

import { formatVideoUrl } from '@/lib/utils';

interface MainFeedVideoCardProps {
  video: KampüsSpotVideo;
}

export const MainFeedVideoCard: React.FC<MainFeedVideoCardProps> = ({ video }) => {
  const [isLiked, setIsLiked] = useState(video.is_liked_by_user || false);
  const [likesCount, setLikesCount] = useState(video.likes_count || 0);
  const [commentsCount, setCommentsCount] = useState(video.comments_count || 0);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);

  React.useEffect(() => {
    setIsLiked(video.is_liked_by_user || false);
    setLikesCount(video.likes_count || 0);
    setCommentsCount(video.comments_count || 0);
  }, [video.is_liked_by_user, video.likes_count, video.comments_count]);

  const toggleLike = async () => {
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    setLikesCount((prev) => (newLikedState ? prev + 1 : Math.max(0, prev - 1)));

    try {
      const res = await fetch(`/api/video/${video.id}/like`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.likes_count !== undefined) setLikesCount(data.likes_count);
        if (data.liked !== undefined) setIsLiked(data.liked);
      }
    } catch (err) {
      console.error('Like error:', err);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: video.title,
        text: `${video.title} - ideora Spot`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Video bağlantısı kopyalandı!');
    }
  };

  return (
    <>
      <div className="bg-card border border-border/80 rounded-2xl overflow-hidden shadow-xl mb-6 transition-all hover:border-border">
        {/* Header */}
        <div className="p-3.5 flex items-center justify-between border-b border-border/60 bg-muted/30">
          <div className="flex items-center gap-3">
            <Link href={`/${video.author.username}`} className="relative group">
              <div className="w-10 h-10 rounded-full border-2 border-brand-primary overflow-hidden bg-muted flex items-center justify-center font-bold text-foreground text-xs">
                {video.author.avatar_url ? (
                  <Image src={video.author.avatar_url} alt={video.author.name} fill sizes="40px" className="object-cover" />
                ) : (
                  video.author.name.substring(0, 2).toUpperCase()
                )}
              </div>
              {video.author.is_verified_edu && (
                <div className="absolute -bottom-1 -right-1 bg-blue-600 text-white p-0.5 rounded-full shadow" title="Okul E-postası Onaylı">
                  <ShieldCheck className="w-3 h-3" />
                </div>
              )}
            </Link>

            <div>
              <div className="flex items-center gap-1.5">
                <Link href={`/${video.author.username}`} className="font-bold text-sm text-foreground hover:underline">
                  {video.author.name}
                </Link>
                <span className="text-xs text-muted-foreground font-normal">@{video.author.username}</span>
              </div>
              <p className="text-[11px] text-blue-500 font-medium">{video.author.university || 'Üniversite'}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-brand-primary/10 text-brand-primary px-2.5 py-1 rounded-full text-[11px] font-bold border border-brand-primary/20">
            <Video className="w-3.5 h-3.5" />
            <span>Kampüs Video</span>
          </div>
        </div>

        {/* Embedded HLS Player Container */}
        <div className="relative w-full aspect-[4/5] max-h-[500px] bg-black">
          <HLSPlayer
            src={formatVideoUrl(video.video_url)}
            autoplay={true}
            muted={true}
            className="w-full h-full"
          />
        </div>

        {/* Info & Actions */}
        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-bold text-base text-foreground leading-snug">{video.title}</h3>
            {video.description && (
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mt-1">{video.description}</p>
            )}
          </div>

          {/* Action Bar (Like, Comment, Share, Koleksiyona Ekle, Projeye Git) */}
          <div className="pt-2 flex items-center justify-between border-t border-border/60">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleLike}
                className={`flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 ${
                  isLiked ? 'text-red-500' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Heart className={`w-4.5 h-4.5 ${isLiked ? 'fill-current' : ''}`} />
                <span>{likesCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCommentsOpen(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-all active:scale-95"
              >
                <MessageCircle className="w-4.5 h-4.5" />
                <span>{commentsCount}</span>
              </button>

              <KoleksiyonaEkleButonu
                itemId={video.id}
                itemType="video"
                className="border-0 px-1 py-1 text-muted-foreground hover:text-foreground hover:bg-transparent"
              />

              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-all active:scale-95"
              >
                <Share2 className="w-4.5 h-4.5" />
              </button>
            </div>

            {(video.related_project || video.project_id) && (
              <Link
                href={`/projeler/${video.related_project?.slug || video.project_id}`}
                className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 via-brand-primary to-orange-500 text-white px-3 py-1.5 rounded-xl font-extrabold text-xs shadow-md hover:scale-105 active:scale-95 transition-all"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Projeye Git</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Video Comments Modal */}
      <VideoCommentsModal
        isOpen={isCommentsOpen}
        onClose={() => setIsCommentsOpen(false)}
        videoId={video.id}
        commentsCount={commentsCount}
        onCommentAdded={() => setCommentsCount((prev) => prev + 1)}
        onCommentDeleted={() => setCommentsCount((prev) => Math.max(0, prev - 1))}
      />
    </>
  );
};

