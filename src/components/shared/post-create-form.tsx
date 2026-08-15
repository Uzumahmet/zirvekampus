'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image as ImageIcon,
  Smile,
  Hash,
  Users,
  X,
  Plus,
  Loader2,
  Share2,
  Trash2,
  AlertCircle,
  AtSign,
  ArrowLeft,
  Video,
  Film,
  Play,
  Type,
  Sparkles,
  Sliders,
  Maximize2,
  MapPin,
  UserPlus,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  ZoomIn,
  Layers,
  RotateCcw,
  Check,
  Volume2,
  VolumeX,
  Pause,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/providers';
import MentionTextarea from './mention-textarea';

import Image from 'next/image';
import { generateVideoThumbnail } from '@/lib/video-thumbnail';
import { uploadFileToServer } from '@/lib/upload-helper';

interface PostCreateFormProps {
  onSuccess: (post: unknown) => void;
  onCancel?: () => void;
  placeholder?: string;
  inline?: boolean;
  title?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  color: string;
  bgColor: string;
  animation: 'none' | 'glow' | 'bounce' | 'pulse';
  position: 'top' | 'center' | 'bottom';
}

export interface TaggedUser {
  id: string;
  username: string;
  displayName?: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export interface MediaItemAdjustments {
  brightness: number;  // -100 to 100
  contrast: number;    // -100 to 100
  fade: number;        // 0 to 100
  saturation: number;  // -100 to 100
  temperature: number; // -100 to 100
}

export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  localUrl: string;
  file?: File;
  mimeType?: string;
  remoteUrl?: string;
  thumbnailLocalUrl?: string;
  thumbnailFile?: File;
  remoteThumbnailUrl?: string;
  isUploading: boolean;
  isThumbnailUploading?: boolean;
  progress: number;
  error?: string;
  aspectRatio: '1:1' | '4:5' | '16:9' | '9:16' | 'original';
  zoom: number;
  pan: { x: number; y: number };
  filter: string; // Preset name e.g. 'Orijinal', 'Clarendon'
  adjustments: MediaItemAdjustments;
  taggedUsers: TaggedUser[];
  overlays: TextOverlay[];
  altText?: string;
}

export const FILTER_PRESETS = [
  { name: 'Orijinal', filter: 'none' },
  { name: 'Aden', filter: 'hue-rotate(-20deg) contrast(0.9) saturate(0.85) brightness(1.2)' },
  { name: 'Clarendon', filter: 'contrast(1.2) saturate(1.35)' },
  { name: 'Crema', filter: 'sepia(0.2) contrast(0.9) brightness(1.1) saturate(0.9)' },
  { name: 'Gingham', filter: 'hue-rotate(-10deg) contrast(0.9) brightness(1.05)' },
  { name: 'Juno', filter: 'contrast(1.15) saturate(1.4) sepia(0.1)' },
  { name: 'Lark', filter: 'contrast(0.9) saturate(1.2) brightness(1.1)' },
  { name: 'Ludwig', filter: 'brightness(1.05) contrast(1.05) saturate(1.1)' },
  { name: 'Moon', filter: 'grayscale(1) contrast(1.1) brightness(1.1)' },
  { name: 'Reyes', filter: 'sepia(0.22) brightness(1.1) contrast(0.85) saturate(0.75)' },
  { name: 'Slumber', filter: 'saturate(0.66) brightness(1.05) contrast(0.9) sepia(0.15)' },
];

export function getCombinedCssFilter(filterPresetName: string, adjustments: MediaItemAdjustments) {
  const preset = FILTER_PRESETS.find((p) => p.name === filterPresetName);
  const baseFilter = preset && preset.filter !== 'none' ? preset.filter : '';

  const b = 1 + (adjustments?.brightness || 0) / 100;
  const c = 1 + (adjustments?.contrast || 0) / 100;
  const s = 1 + (adjustments?.saturation || 0) / 100;
  const temp = adjustments?.temperature || 0;
  const fade = (adjustments?.fade || 0) / 100;

  const adjParts: string[] = [];
  if (adjustments?.brightness !== 0) adjParts.push(`brightness(${b})`);
  if (adjustments?.contrast !== 0) adjParts.push(`contrast(${c})`);
  if (adjustments?.saturation !== 0) adjParts.push(`saturate(${s})`);
  if (temp !== 0) {
    if (temp > 0) adjParts.push(`sepia(${temp / 150}) hue-rotate(-10deg)`);
    else adjParts.push(`hue-rotate(15deg) saturate(1.1)`);
  }
  if (fade > 0) adjParts.push(`opacity(${1 - fade * 0.4})`);

  return [baseFilter, ...adjParts].join(' ').trim() || 'none';
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function PreviewVideoPlayer({
  file,
  filterStyle,
  isVideoMuted,
  onVideoRef,
  onPlayStateChange,
  onTimeUpdate,
  onDurationChange,
}: {
  file?: File;
  filterStyle?: React.CSSProperties;
  isVideoMuted: boolean;
  onVideoRef?: (v: HTMLVideoElement | null) => void;
  onPlayStateChange?: (playing: boolean) => void;
  onTimeUpdate?: (time: number) => void;
  onDurationChange?: (dur: number) => void;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Create blob URL from File — separate effect with proper cleanup
  // Handles React 18 StrictMode: mount→unmount→remount all get fresh URLs
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBlobUrl(url);
    setIsLoading(true);
    return () => {
      URL.revokeObjectURL(url);
      setBlobUrl(null);
    };
  }, [file]);

  const handleRef = (v: HTMLVideoElement | null) => {
    videoRef.current = v;
    if (onVideoRef) onVideoRef(v);
    if (v) {
      // React has a known bug: the `muted` JSX prop does NOT set the DOM property.
      // We must set it directly on the DOM node to ensure autoplay works.
      v.muted = isVideoMuted;
      v.volume = isVideoMuted ? 0 : 1;
    }
  };

  // Sync muted state imperatively (React can't do this reliably via JSX)
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isVideoMuted;
      videoRef.current.volume = isVideoMuted ? 0 : 1;
    }
  }, [isVideoMuted]);

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch((err) => console.warn('play() failed:', err));
    } else {
      v.pause();
    }
  };

  if (!blobUrl) {
    // No file yet — show spinner
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-black">
        <div className="w-12 h-12 rounded-full border-4 border-white/20 border-t-white animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black group overflow-hidden select-none">
      {/*
        KEY PROP = blobUrl forces React to fully unmount & remount the <video> element
        whenever the source changes. This is THE most reliable fix for black-screen issues
        because the browser reinitializes its entire media pipeline from scratch.
        No need to call v.load() manually.
      */}
      <video
        key={blobUrl}
        ref={handleRef}
        src={blobUrl}
        playsInline
        loop
        autoPlay
        preload="auto"
        className="w-full h-full object-contain z-10 cursor-pointer"
        style={filterStyle}
        onClick={togglePlay}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (onDurationChange && isFinite(v.duration)) onDurationChange(v.duration);
        }}
        onLoadedData={(e) => {
          // First frame rendered — safe to hide spinner
          setIsLoading(false);
          const v = e.currentTarget;
          if (onDurationChange && isFinite(v.duration)) onDurationChange(v.duration);
        }}
        onTimeUpdate={(e) => {
          if (onTimeUpdate) onTimeUpdate(e.currentTarget.currentTime);
        }}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onPlaying={(e) => {
          setIsLoading(false);
          setIsPlaying(true);
          if (onPlayStateChange) onPlayStateChange(true);
          if (onDurationChange) {
            const d = e.currentTarget.duration;
            if (isFinite(d)) onDurationChange(d);
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          if (onPlayStateChange) onPlayStateChange(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          if (onPlayStateChange) onPlayStateChange(false);
        }}
        onError={(e) => {
          const v = e.currentTarget;
          console.error('Video error:', v.error?.code, v.error?.message);
          setIsLoading(false);
        }}
      />

      {/* Buffering Spinner */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 pointer-events-none">
          <div className="w-12 h-12 rounded-full border-4 border-white/20 border-t-white animate-spin" />
        </div>
      )}

      {/* Play/Pause Center Overlay — hidden while loading */}
      {!isLoading && (
        <button
          type="button"
          onClick={togglePlay}
          className={cn(
            "absolute z-30 p-4 rounded-full bg-black/60 text-white backdrop-blur-md transition-all border border-white/20 transform hover:scale-110 active:scale-95 shadow-2xl pointer-events-auto",
            isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-100 scale-105"
          )}
          title={isPlaying ? 'Duraklat' : 'Oynat'}
        >
          {isPlaying ? <Pause className="w-7 h-7 text-white" /> : <Play className="w-7 h-7 text-white fill-white ml-0.5" />}
        </button>
      )}
    </div>
  );
}

const POPULAR_EMOJIS = ['🎓', '📚', '🏫', '☕', '🔥', '💻', '🙌', '🎉', '📝', '🎯', '✨', '💬', '❤️', '👍', '🥳', '🚀'];

const DEFAULT_ADJUSTMENTS: MediaItemAdjustments = {
  brightness: 0,
  contrast: 0,
  fade: 0,
  saturation: 0,
  temperature: 0,
};

export default function PostCreateForm({
  onSuccess,
  onCancel,
  placeholder = 'Kampüste neler oluyor? Açıklama ekle...',
  inline = false,
  title = 'Yeni gönderi oluştur',
}: PostCreateFormProps) {
  const { firebaseUser, dbUser } = useAuth();

  // Wizard Steps: 'select' | 'crop' | 'edit' | 'details'
  const [step, setStep] = useState<'select' | 'crop' | 'edit' | 'details'>('select');

  // Media items state (photos + videos multi selection)
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isVideoMuted, setIsVideoMuted] = useState(true);

  // Object URL Tracking for Memory Leak Prevention
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const trackUrl = (url: string) => {
    if (url && url.startsWith('blob:')) {
      createdUrlsRef.current.add(url);
    }
    return url;
  };

  const revokeUrl = (url?: string) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
      createdUrlsRef.current.delete(url);
    }
  };

  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((url) => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
      createdUrlsRef.current.clear();
    };
  }, []);

  // Form states
  const [content, setContent] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 2 (Crop) Overlays & Menus
  const [showCropMenu, setShowCropMenu] = useState(false);
  const [showZoomMenu, setShowZoomMenu] = useState(false);
  const [showGalleryBar, setShowGalleryBar] = useState(false);

  // Video playback states
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoCurrentTime, setVideoCurrentTime] = useState(0);
  const [videoIsPlaying, setVideoIsPlaying] = useState(false);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  // Step 3 (Edit) Sidebar Tabs: 'filters' | 'adjustments'
  const [editTab, setEditTab] = useState<'filters' | 'adjustments'>('filters');

  // Step 4 (Details) Accordions & Tagging State
  const [openShareAccordion, setOpenShareAccordion] = useState(true);
  const [shareToThreads, setShareToThreads] = useState(false);
  const [openAccessibility, setOpenAccessibility] = useState(false);

  const [taggingMode, setTaggingMode] = useState(false);
  const [tagPosition, setTagPosition] = useState<{ x: number; y: number } | null>(null);
  const [tagSearchQuery, setTagSearchQuery] = useState('');
  const [tagSearchResults, setTagSearchResults] = useState<{ id: string; username: string; display_name?: string; avatar_url?: string }[]>([]);

  // Drag-to-pan states
  const [isPanning, setIsPanning] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });

  // Emoji & Advanced options toggles
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Contributors states
  const [showContributorSearch, setShowContributorSearch] = useState(false);
  const [contributorSearch, setContributorSearch] = useState('');
  const [contributorResults, setContributorResults] = useState<{ id: string; username: string; display_name?: string; avatar_url?: string }[]>([]);
  const [selectedContributors, setSelectedContributors] = useState<{ id: string; username: string; display_name?: string; avatar_url?: string }[]>([]);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
    };
    checkMobile();
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Persistent File Input Refs
  const dragRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  const customCoverInputRef = useRef<HTMLInputElement>(null);
  const mediaContainerRef = useRef<HTMLDivElement>(null);

  const activeMedia = mediaItems[activeIndex] || null;

  // Search contributors / tag search logic
  useEffect(() => {
    if (!contributorSearch.trim()) {
      setContributorResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/users?q=${encodeURIComponent(contributorSearch)}`);
        if (res.ok) {
          const data = await res.json();
          setContributorResults(data || []);
        }
      } catch (err) {
        console.error('Kullanıcı arama hatası:', err);
      }
    }, 200);

    return () => clearTimeout(delayDebounce);
  }, [contributorSearch]);

  useEffect(() => {
    if (!tagSearchQuery.trim()) {
      setTagSearchResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/users?q=${encodeURIComponent(tagSearchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setTagSearchResults(data || []);
        }
      } catch (err) {
        console.error('Etiket arama hatası:', err);
      }
    }, 200);

    return () => clearTimeout(delayDebounce);
  }, [tagSearchQuery]);

  // Pan handlers for image zoom/crop
  const handleImageMouseDown = (e: React.MouseEvent) => {
    if (!activeMedia || activeMedia.zoom <= 1 || activeMedia.type === 'video') return;
    e.preventDefault();
    setIsPanning(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...activeMedia.pan };
  };

  const handleImageTouchStart = (e: React.TouchEvent) => {
    if (!activeMedia || activeMedia.zoom <= 1 || activeMedia.type === 'video' || e.touches.length !== 1) return;
    setIsPanning(true);
    dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    panStartRef.current = { ...activeMedia.pan };
  };

  useEffect(() => {
    if (!isPanning || !activeMedia) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = (e.clientX - dragStartRef.current.x) / activeMedia.zoom;
      const dy = (e.clientY - dragStartRef.current.y) / activeMedia.zoom;
      updateActiveMedia({
        pan: {
          x: panStartRef.current.x + dx,
          y: panStartRef.current.y + dy,
        },
      });
    };

    const handleMouseUp = () => setIsPanning(false);

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const dx = (e.touches[0].clientX - dragStartRef.current.x) / activeMedia.zoom;
      const dy = (e.touches[0].clientY - dragStartRef.current.y) / activeMedia.zoom;
      updateActiveMedia({
        pan: {
          x: panStartRef.current.x + dx,
          y: panStartRef.current.y + dy,
        },
      });
    };

    const handleTouchEnd = () => setIsPanning(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isPanning, activeMedia]);

  const updateActiveMedia = (updates: Partial<MediaItem>) => {
    setMediaItems((prev) =>
      prev.map((item, idx) => (idx === activeIndex ? { ...item, ...updates } : item))
    );
  };

  const updateActiveAdjustments = (updates: Partial<MediaItemAdjustments>) => {
    if (!activeMedia) return;
    updateActiveMedia({
      adjustments: { ...activeMedia.adjustments, ...updates },
    });
  };

  // Tagging logic
  const handlePhotoClickForTag = (e: React.MouseEvent<HTMLDivElement>) => {
    if (step !== 'details' || !mediaContainerRef.current || activeMedia?.type === 'video') return;
    const rect = mediaContainerRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setTagPosition({ x, y });
    setTagSearchQuery('');
    setTagSearchResults([]);
    setTaggingMode(true);
  };

  const handleAddTag = (user: { id: string; username: string; display_name?: string }) => {
    if (!activeMedia || !tagPosition) return;
    const newTag: TaggedUser = {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      x: tagPosition.x,
      y: tagPosition.y,
    };
    updateActiveMedia({
      taggedUsers: [...(activeMedia.taggedUsers || []), newTag],
    });
    setTaggingMode(false);
    setTagPosition(null);
  };

  const handleRemoveTag = (tagId: string) => {
    if (!activeMedia) return;
    updateActiveMedia({
      taggedUsers: activeMedia.taggedUsers.filter((t) => t.id !== tagId),
    });
  };

  // Handle multi-media select / drop
  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0 || !firebaseUser) return;
    setError(null);

    const newItems: MediaItem[] = [];

    Array.from(files).forEach((file) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isImage && !isVideo) return;

      const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > maxSize) {
        setError(isVideo ? 'Video boyutu en fazla 50MB olabilir.' : 'Görsel boyutu en fazla 10MB olabilir.');
        return;
      }

      // Video için maksimum 60 saniye (Reels/Shorts formatı) kontrolü
      if (isVideo) {
        const tempVid = document.createElement('video');
        tempVid.preload = 'metadata';
        const tempUrl = URL.createObjectURL(file);
        tempVid.onloadedmetadata = () => {
          URL.revokeObjectURL(tempUrl);
          if (tempVid.duration > 60.5) {
            setError('Videolar maksimum 60 saniye (Reels formatında) olabilir.');
          }
        };
        tempVid.src = tempUrl;
      }

      const itemId = Math.random().toString(36).substring(2, 9) + Date.now();
      const localUrl = trackUrl(URL.createObjectURL(file));

      const item: MediaItem = {
        id: itemId,
        type: isVideo ? 'video' : 'image',
        localUrl,
        file,
        mimeType: file.type || (isVideo ? 'video/mp4' : 'image/png'),
        isUploading: false,
        progress: 100,
        aspectRatio: isVideo ? '9:16' : '1:1',
        zoom: 1,
        pan: { x: 0, y: 0 },
        filter: 'Orijinal',
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        taggedUsers: [],
        overlays: [],
      };

      newItems.push(item);

      // If video, generate automatic cover thumbnail locally via HTML5 canvas
      if (isVideo) {
        generateVideoThumbnail(file, 0.75)
          .then(({ file: thumbFile, thumbnailUrl: thumbLocalUrl }) => {
            trackUrl(thumbLocalUrl);

            setMediaItems((prev) =>
              prev.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      thumbnailLocalUrl: thumbLocalUrl,
                      thumbnailFile: thumbFile,
                      isThumbnailUploading: false,
                    }
                  : it
              )
            );
          })
          .catch((err) => {
            console.error('Otomatik kapak görseli oluşturulamadı:', err);
          });
      }
    });

    if (newItems.length > 0) {
      setMediaItems((prev) => {
        const updated = [...prev, ...newItems];
        setActiveIndex(updated.length - newItems.length);
        return updated;
      });

      if (!inline) {
        setStep('crop');
      }
    }
  };

  // Manual Cover Image Selection
  const handleCustomCoverSelect = (files: FileList | null) => {
    if (!files || files.length === 0 || !activeMedia || activeMedia.type !== 'video' || !firebaseUser) return;
    const customFile = files[0];
    if (!customFile.type.startsWith('image/')) {
      setError('Lütfen kapak görseli için geçerli bir resim dosyası seçin.');
      return;
    }

    if (activeMedia.thumbnailLocalUrl) {
      revokeUrl(activeMedia.thumbnailLocalUrl);
    }

    const newThumbLocalUrl = trackUrl(URL.createObjectURL(customFile));
    const targetItemId = activeMedia.id;

    updateActiveMedia({
      thumbnailLocalUrl: newThumbLocalUrl,
      thumbnailFile: customFile,
      isThumbnailUploading: false,
    });
  };

  const handleRemoveMediaItem = (id: string) => {
    setMediaItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) {
        revokeUrl(target.localUrl);
        revokeUrl(target.thumbnailLocalUrl);
      }
      const filtered = prev.filter((it) => it.id !== id);
      if (filtered.length === 0) {
        if (!inline) setStep('select');
        setActiveIndex(0);
      } else if (activeIndex >= filtered.length) {
        setActiveIndex(filtered.length - 1);
      }
      return filtered;
    });
  };

  // Drag over handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const handleSelectEmoji = (emoji: string) => {
    setContent((prev) => prev + emoji);
    setShowEmojiPicker(false);
  };

  // Submit post submission
  const handleSubmit = async () => {
    if (isSubmitting) return;

    const hasText = content.trim().length > 0;
    const hasMedia = mediaItems.length > 0;

    if (!firebaseUser || (!hasText && !hasMedia)) return;

    setIsSubmitting(true);
    setError(null);

    // Step 1: Ensure all media items have valid persistent server URLs (upload any pending or blob item now!)
    const uploadedRemoteUrls: string[] = [];
    let uploadedThumbnailUrl: string | null = null;

    try {
      for (const item of mediaItems) {
        let finalRemoteUrl = item.remoteUrl;
        if (!finalRemoteUrl || finalRemoteUrl.startsWith('blob:')) {
          if (item.file) {
            setMediaItems((prev) =>
              prev.map((it) => (it.id === item.id ? { ...it, isUploading: true, progress: 0 } : it))
            );
            finalRemoteUrl = await uploadFileToServer(
              item.file,
              firebaseUser.idToken,
              item.type === 'video' ? 'videos' : 'posts',
              (progress) => {
                setMediaItems((prev) =>
                  prev.map((it) => (it.id === item.id ? { ...it, progress } : it))
                );
              }
            );
            item.remoteUrl = finalRemoteUrl;
            setMediaItems((prev) =>
              prev.map((it) => (it.id === item.id ? { ...it, isUploading: false, progress: 100 } : it))
            );
          } else {
            throw new Error('Geçerli bir medya dosyası bulunamadı.');
          }
        }
        if (finalRemoteUrl) {
          uploadedRemoteUrls.push(finalRemoteUrl);
        }

        if (item.type === 'video') {
          let finalThumbUrl = item.remoteThumbnailUrl;
          if ((!finalThumbUrl || finalThumbUrl.startsWith('blob:')) && item.thumbnailFile) {
            try {
              finalThumbUrl = await uploadFileToServer(
                item.thumbnailFile,
                firebaseUser.idToken,
                'thumbnails'
              );
              item.remoteThumbnailUrl = finalThumbUrl;
            } catch (thumbErr) {
              console.warn('Thumbnail upload warning:', thumbErr);
            }
          }
          if (finalThumbUrl && !finalThumbUrl.startsWith('blob:')) {
            uploadedThumbnailUrl = finalThumbUrl;
          }
        }
      }
    } catch (uploadError: unknown) {
      console.error('Yükleme doğrulaması hatası:', uploadError);
      setIsSubmitting(false);
      setError((uploadError as Error).message || 'Medya sunucuya yüklenirken bir hata oluştu.');
      return;
    }

    if (hasMedia && uploadedRemoteUrls.length === 0) {
      setIsSubmitting(false);
      setError('Lütfen medyanın sunucuya yüklenmesini bekleyin veya tekrar deneyin.');
      return;
    }

    const mentionRegex = /@([a-zA-Z0-9_.-]+)/g;
    const matches = Array.from(content.matchAll(mentionRegex));
    const extractedMentions = Array.from(new Set(matches.map((m) => m[1])));

    try {
      const res = await fetch('/api/user/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          content,
          location: location.trim() || null,
          imageUrls: uploadedRemoteUrls,
          thumbnailUrl: uploadedThumbnailUrl,
          thumbnail_url: uploadedThumbnailUrl,
          mentions: extractedMentions,
          contributors: selectedContributors.map((c) => c.id),
          aspectRatio: activeMedia?.aspectRatio || '1:1',
          taggedUsers: mediaItems.flatMap((m) => m.taggedUsers || []),
        }),
      });

      if (res.ok) {
        const json = await res.json();

        onSuccess({
          ...json.post,
          author: {
            id: dbUser?.id,
            username: dbUser?.username,
            display_name: dbUser?.display_name,
            avatar_url: dbUser?.avatar_url,
            role: dbUser?.role,
          },
        });

        // Reset state & revoke blob URLs
        mediaItems.forEach((it) => {
          revokeUrl(it.localUrl);
          revokeUrl(it.thumbnailLocalUrl);
        });
        setContent('');
        setLocation('');
        setMediaItems([]);
        setActiveIndex(0);
        setSelectedContributors([]);
        setContributorSearch('');
        setStep('select');
      } else {
        const json = await res.json();
        setError(json.error || 'Gönderi paylaşılamadı.');
      }
    } catch (err) {
      setError('Sunucu bağlantı hatası oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasContent = content.trim().length > 0 || mediaItems.length > 0;

  return (
    <div
      ref={dragRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex flex-col bg-background text-foreground transition-all duration-300 w-full rounded-3xl border border-border shadow-2xl overflow-hidden max-h-[85vh] sm:max-h-[90vh] overscroll-contain"
      data-lenis-prevent="true"
    >
      {/* PERSISTENT HIDDEN FILE INPUTS */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
      />
      <input
        ref={addMoreInputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
      />
      <input
        ref={customCoverInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => handleCustomCoverSelect(e.target.files)}
        className="hidden"
      />

      {/* Full-screen drag drop zone overlay */}
      <AnimatePresence>
        {isDragging && step === 'select' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-background/90 backdrop-blur-md z-[100] rounded-3xl flex flex-col items-center justify-center border-2 border-dashed border-blue-500 m-2 pointer-events-none"
          >
            <ImageIcon className="w-16 h-16 text-blue-500 animate-bounce mb-3" />
            <p className="text-base font-bold text-foreground">Fotoğraf & Videoları Buraya Bırakın</p>
            <p className="text-xs text-muted-foreground mt-1">Aynı anda çoklu fotoğraf ve video seçimi desteklenir</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────────────
          STEP 1: SELECT ("Yeni gönderi oluştur" - Instagram Yükleme Ekranı)
          ──────────────────────────────────────────────────────────────────────── */}
      {step === 'select' && (
        <div className="flex flex-col h-[460px] max-h-[85vh] bg-card text-foreground overflow-y-auto overscroll-contain">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-3.5 border-b border-border bg-card">
            <div className="w-8" />
            <h3 className="text-base font-bold text-foreground text-center flex-1">
              {title}
            </h3>
            {onCancel ? (
              <button
                type="button"
                onClick={onCancel}
                className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                title="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-8" />
            )}
          </div>

          {/* Body */}
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-6 relative">
            <div className="relative w-28 h-24 flex items-center justify-center animate-in fade-in zoom-in-95 duration-200">
              <div className="absolute -left-3 top-0 w-16 h-16 rounded-2xl border-2 border-foreground/80 bg-card shadow-sm transform -rotate-12 flex items-center justify-center">
                <ImageIcon className="w-8 h-8 text-foreground" />
              </div>
              <div className="absolute right-0 bottom-0 w-16 h-16 rounded-2xl border-2 border-foreground bg-card shadow-lg transform rotate-6 z-10 flex items-center justify-center">
                <Play className="w-8 h-8 text-foreground fill-foreground/10" />
              </div>
            </div>

            <div>
              <p className="text-xl font-normal text-foreground tracking-tight">
                Fotoğrafları ve videoları buraya sürükle
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-[#0095f6] hover:bg-[#1877f2] text-white text-sm font-semibold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              {isMobile ? 'Galeriden seç' : 'Bilgisayardan seç'}
            </button>

            {error && (
              <p className="text-xs font-semibold text-destructive flex items-center gap-1 justify-center bg-destructive/10 px-4 py-2 rounded-2xl border border-destructive/20 mt-2">
                <AlertCircle className="w-4 h-4" />
                {error}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────
          STEP 2: CROP ("Kırp" - Instagram Görüntü Oranı & Çoklu Galeri Ekranı)
          ──────────────────────────────────────────────────────────────────────── */}
      {step === 'crop' && activeMedia && (
        <div className="flex flex-col h-[520px] max-h-[85vh] bg-black text-white overflow-y-auto overscroll-contain">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-background text-foreground z-10">
            <button
              type="button"
              onClick={() => {
                setStep('select');
                mediaItems.forEach((it) => {
                  revokeUrl(it.localUrl);
                  revokeUrl(it.thumbnailLocalUrl);
                });
                setMediaItems([]);
                setActiveIndex(0);
              }}
              className="p-1 text-foreground hover:opacity-70 transition-opacity"
              title="Geri Git"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>

            <h3 className="text-base font-bold text-foreground">Kırp</h3>

            <button
              type="button"
              onClick={() => setStep('edit')}
              className="text-sm font-semibold text-[#0095f6] hover:text-[#00376b] transition-colors"
            >
              İleri
            </button>
          </div>

          {/* Main Canvas / Viewport — theme-aware background, NOT always black */}
          <div className="relative flex-1 bg-background flex items-center justify-center overflow-hidden">
            {/* Multi-Media Carousel Navigation Overlay (Sol/Sağ Yana Kaydır Okları) */}
            {mediaItems.length > 1 && (
              <>
                {activeIndex > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex((prev) => Math.max(0, prev - 1));
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-40 p-2.5 rounded-full bg-black/75 hover:bg-black/95 text-white transition-all backdrop-blur-md shadow-xl border border-white/20 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto"
                    title="Önceki Medya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                {activeIndex < mediaItems.length - 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex((prev) => Math.min(mediaItems.length - 1, prev + 1));
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-40 p-2.5 rounded-full bg-black/75 hover:bg-black/95 text-white transition-all backdrop-blur-md shadow-xl border border-white/20 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto"
                    title="Sonraki Medya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}

                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-mono font-bold shadow-lg pointer-events-none">
                  {activeIndex + 1} / {mediaItems.length}
                </div>
              </>
            )}

            {/* Video Cover Badge on Preview (Top-Left) */}
            {activeMedia.type === 'video' && (
              <div className="absolute top-4 left-4 z-40 flex items-center gap-2 bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 text-white text-xs font-semibold shadow-lg">
                {activeMedia.thumbnailLocalUrl || activeMedia.remoteThumbnailUrl ? (
                  <img
                    src={activeMedia.thumbnailLocalUrl || activeMedia.remoteThumbnailUrl}
                    alt="Kapak"
                    className="w-6 h-6 rounded-md object-cover border border-white/40 flex-shrink-0"
                  />
                ) : (
                  <Film className="w-4 h-4 text-blue-400 animate-pulse flex-shrink-0" />
                )}
                <span>{activeMedia.isThumbnailUploading ? 'Kapak Yükleniyor...' : 'Video Kapak Görseli'}</span>
                <button
                  type="button"
                  onClick={() => customCoverInputRef.current?.click()}
                  className="ml-1 px-2.5 py-0.5 rounded-md bg-blue-600 hover:bg-blue-500 text-[11px] font-bold text-white transition-colors cursor-pointer"
                >
                  Kapağı Değiştir
                </button>
              </div>
            )}

            {/* Top-Right Corner Controls: Mute + Videoyu Sil */}
            {activeMedia.type === 'video' && (
              <div className="absolute top-4 right-4 z-40 flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => setIsVideoMuted((prev) => !prev)}
                  className="p-2 rounded-full bg-black/75 hover:bg-black/90 text-white transition-all backdrop-blur-md shadow border border-white/20 flex items-center justify-center cursor-pointer"
                  title={isVideoMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                >
                  {isVideoMuted ? <VolumeX className="w-4 h-4 text-gray-300" /> : <Volume2 className="w-4 h-4 text-blue-400" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleRemoveMediaItem(activeMedia.id)}
                  className="px-3 py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white font-bold text-xs transition-all backdrop-blur-md shadow border border-white/20 flex items-center gap-1.5 cursor-pointer"
                  title="Videoyu Sil"
                >
                  <Trash2 className="w-3.5 h-3.5 text-white" />
                  <span>Videoyu Sil</span>
                </button>
              </div>
            )}

            {/* Bottom Timeline Control Bar */}
            {activeMedia.type === 'video' && (
              <div className="absolute bottom-4 left-36 right-36 z-40 flex items-center gap-2.5 bg-black/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10 opacity-90 hover:opacity-100 transition-opacity pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    if (videoElementRef.current) {
                      if (videoElementRef.current.paused) videoElementRef.current.play().catch(() => {});
                      else videoElementRef.current.pause();
                    }
                  }}
                  className="text-white hover:text-blue-400 transition-colors p-0.5"
                >
                  {videoIsPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                </button>

                <input
                  type="range"
                  min={0}
                  max={videoDuration || 100}
                  step={0.1}
                  value={videoCurrentTime}
                  onChange={(e) => {
                    if (videoElementRef.current) {
                      videoElementRef.current.currentTime = parseFloat(e.target.value);
                    }
                  }}
                  className="flex-1 accent-blue-500 h-1 rounded-lg bg-white/20 cursor-pointer"
                />

                <span className="text-[10px] font-mono text-gray-200 whitespace-nowrap">
                  {formatTime(videoCurrentTime)} / {formatTime(videoDuration)}
                </span>
              </div>
            )}

            {/* Media Render Container — with theme-aware border so edges are visible */}
            <div
              ref={mediaContainerRef}
              className={cn(
                "relative overflow-hidden flex items-center justify-center transition-all duration-200",
                "ring-1 ring-border/50",
                activeMedia.aspectRatio === '1:1' ? "aspect-square h-full max-h-[460px] w-auto" :
                activeMedia.aspectRatio === '4:5' ? "aspect-[4/5] h-full max-h-[460px] w-auto" :
                activeMedia.aspectRatio === '16:9' ? "aspect-[16/9] w-full max-w-[480px] h-auto" :
                activeMedia.aspectRatio === '9:16' ? "aspect-[9/16] h-full max-h-[460px] w-auto" :
                "max-h-[460px] w-auto"
              )}
            >
              {/* Black background inside media container (letterbox effect) */}
              <div className="absolute inset-0 bg-black" />

              {activeMedia.type === 'video' ? (
                <PreviewVideoPlayer
                  key={activeMedia.id}
                  file={activeMedia.file}
                  isVideoMuted={isVideoMuted}
                  onVideoRef={(v) => { videoElementRef.current = v; }}
                  onPlayStateChange={(p) => setVideoIsPlaying(p)}
                  onTimeUpdate={(t) => setVideoCurrentTime(t)}
                  onDurationChange={(d) => setVideoDuration(d)}
                />
              ) : (
                <img
                  src={activeMedia.localUrl}
                  alt="Önizleme"
                  draggable={false}
                  className={cn(
                    "relative z-10 w-full h-full object-cover select-none",
                    activeMedia.zoom > 1 ? "cursor-move" : "cursor-default"
                  )}
                  style={{
                    transform: `scale(${activeMedia.zoom}) translate(${activeMedia.pan.x}px, ${activeMedia.pan.y}px)`,
                    transformOrigin: 'center center',
                    transition: isPanning ? 'none' : 'transform 0.15s ease-out',
                  }}
                  onMouseDown={handleImageMouseDown}
                  onTouchStart={handleImageTouchStart}
                />
              )}

              {/* Crop Grid Overlay — rule-of-thirds lines on the media frame */}
              <div className="absolute inset-0 z-20 pointer-events-none" aria-hidden>
                {/* Vertical thirds */}
                <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/25" />
                <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/25" />
                {/* Horizontal thirds */}
                <div className="absolute left-0 right-0 top-1/3 h-px bg-white/25" />
                <div className="absolute left-0 right-0 top-2/3 h-px bg-white/25" />
                {/* Corner markers */}
                <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-white/60" />
                <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-white/60" />
                <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-white/60" />
                <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-white/60" />
              </div>
            </div>

            {/* Bottom-Left Controls: Crop Ratio & Zoom */}
            <div className="absolute bottom-4 left-4 z-30 flex items-center gap-3">
              {/* Crop Ratio Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowCropMenu(!showCropMenu);
                    setShowZoomMenu(false);
                    setShowGalleryBar(false);
                  }}
                  className="p-2.5 rounded-full bg-black/70 hover:bg-black/90 text-white transition-all backdrop-blur-md shadow-lg border border-white/10"
                  title="Görüntü Oranı"
                >
                  <Maximize2 className="w-5 h-5" />
                </button>

                {/* Aspect Ratio Popup Menu */}
                {showCropMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowCropMenu(false)} />
                    <div className="absolute bottom-12 left-0 z-50 bg-[#1f1f1f]/95 backdrop-blur-md border border-white/10 rounded-xl p-1.5 min-w-[140px] text-white shadow-2xl">
                      {[
                        { label: 'Orijinal', value: 'original', icon: <ImageIcon className="w-5 h-5" /> },
                        { label: '1:1', value: '1:1', icon: <div className="w-4 h-4 border-2 border-current rounded-xs" /> },
                        { label: '4:5', value: '4:5', icon: <div className="w-3.5 h-4 border-2 border-current rounded-xs" /> },
                        { label: '16:9', value: '16:9', icon: <div className="w-4.5 h-3 border-2 border-current rounded-xs" /> },
                        { label: '9:16 (Dikey)', value: '9:16', icon: <div className="w-3 h-4.5 border-2 border-current rounded-xs" /> },
                      ].map((r) => (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => {
                            setMediaItems((prev) =>
                              prev.map((item) => ({
                                ...item,
                                aspectRatio: r.value as MediaItem['aspectRatio'],
                                zoom: 1,
                                pan: { x: 0, y: 0 },
                              }))
                            );
                            setShowCropMenu(false);
                          }}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold rounded-lg hover:bg-white/10 transition-colors border-b border-white/5 last:border-0",
                            activeMedia.aspectRatio === r.value ? "text-white font-bold" : "text-gray-400"
                          )}
                        >
                          <span>{r.label}</span>
                          <span className="text-gray-300">{r.icon}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Zoom Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowZoomMenu(!showZoomMenu);
                    setShowCropMenu(false);
                    setShowGalleryBar(false);
                  }}
                  className="p-2.5 rounded-full bg-black/70 hover:bg-black/90 text-white transition-all backdrop-blur-md shadow-lg border border-white/10"
                  title="Yakınlaştır"
                >
                  <ZoomIn className="w-5 h-5" />
                </button>

                {/* Zoom Slider Popup */}
                {showZoomMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowZoomMenu(false)} />
                    <div className="absolute bottom-12 left-0 z-50 bg-[#1f1f1f]/95 backdrop-blur-md border border-white/10 rounded-xl p-3 min-w-[180px] text-white shadow-2xl flex items-center gap-2">
                      <input
                        type="range"
                        min="1"
                        max="2"
                        step="0.05"
                        value={activeMedia.zoom}
                        onChange={(e) => updateActiveMedia({ zoom: parseFloat(e.target.value) })}
                        className="w-full accent-[#0095f6] cursor-pointer"
                      />
                      <span className="text-xs font-mono">{Math.round(activeMedia.zoom * 100)}%</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Bottom-Right Controls: Multi-Media Gallery Bar */}
            <div className="absolute bottom-4 right-4 z-30 flex items-center">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowGalleryBar(!showGalleryBar);
                    setShowCropMenu(false);
                    setShowZoomMenu(false);
                  }}
                  className="p-2.5 rounded-full bg-black/70 hover:bg-black/90 text-white transition-all backdrop-blur-md shadow-lg border border-white/10"
                  title="Çoklu Medya Galerisi"
                >
                  <Layers className="w-5 h-5" />
                </button>

                {/* Multi-Media Gallery Overlay Panel */}
                {showGalleryBar && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowGalleryBar(false)} />
                    <div className="absolute bottom-12 right-0 z-50 bg-[#1f1f1f]/95 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-white shadow-2xl flex flex-col items-center gap-2">
                      <span className="text-[11px] font-semibold text-gray-300 text-center whitespace-nowrap px-2">
                        Yeniden sıralamak için tıkla ve sürükle
                      </span>

                      {/* Thumbnail List */}
                      <div className="flex items-center gap-2 max-w-[280px] overflow-x-auto p-1">
                        {mediaItems.map((item, idx) => (
                          <div
                            key={item.id}
                            onClick={() => setActiveIndex(idx)}
                            className={cn(
                              "relative flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 cursor-pointer transition-all bg-black group",
                              idx === activeIndex ? "border-white scale-105" : "border-transparent opacity-60 hover:opacity-100"
                            )}
                          >
                            {item.type === 'video' ? (
                              <div className="w-full h-full flex items-center justify-center relative bg-black">
                                {item.thumbnailLocalUrl || item.remoteThumbnailUrl ? (
                                  <img
                                    src={item.thumbnailLocalUrl || item.remoteThumbnailUrl}
                                    alt="Kapak Görseli"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <video src={item.localUrl} preload="metadata" muted className="w-full h-full object-cover" />
                                )}
                                <Play className="w-4 h-4 text-white fill-white absolute drop-shadow-md" />
                              </div>
                            ) : (
                              <img src={item.localUrl} alt="" className="w-full h-full object-cover" />
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveMediaItem(item.id);
                              }}
                              className="absolute top-1 right-1 p-0.5 rounded-full bg-black/80 text-white hover:text-red-400 transition-colors shadow"
                              title="Sil"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {/* Plus Add Button */}
                        <button
                          type="button"
                          onClick={() => addMoreInputRef.current?.click()}
                          className="flex-shrink-0 w-12 h-12 rounded-full border border-white/40 hover:border-white hover:bg-white/10 flex items-center justify-center text-white transition-all cursor-pointer shadow-sm"
                          title="Daha Fazla Fotoğraf/Video Ekle"
                        >
                          <Plus className="w-6 h-6" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────
          STEP 3: EDIT ("Düzenle" - Instagram Filtreler & Ayarlamalar Ekranı)
          ──────────────────────────────────────────────────────────────────────── */}
      {step === 'edit' && activeMedia && (
        <div className="flex flex-col h-[560px] max-h-[85vh] sm:max-h-[90vh] bg-background text-foreground overflow-y-auto sm:overflow-hidden overscroll-contain">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card z-10">
            <button
              type="button"
              onClick={() => setStep('crop')}
              className="p-1 text-foreground hover:opacity-70 transition-opacity"
              title="Geri Git"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>

            <h3 className="text-base font-bold text-foreground">Düzenle</h3>

            <button
              type="button"
              onClick={() => setStep('details')}
              className="text-sm font-semibold text-[#0095f6] hover:text-[#00376b] transition-colors"
            >
              İleri
            </button>
          </div>

          {/* Split Layout Body */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left: Media Preview with CSS Filters Applied */}
            <div className="flex-1 bg-black flex items-center justify-center p-4 overflow-hidden relative">
              {/* Multi-Media Carousel Navigation Overlay */}
              {mediaItems.length > 1 && (
                <>
                  {activeIndex > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex((prev) => Math.max(0, prev - 1));
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-40 p-2.5 rounded-full bg-black/75 hover:bg-black/95 text-white transition-all backdrop-blur-md shadow-xl border border-white/20 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto"
                      title="Önceki Medya"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  )}

                  {activeIndex < mediaItems.length - 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex((prev) => Math.min(mediaItems.length - 1, prev + 1));
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-40 p-2.5 rounded-full bg-black/75 hover:bg-black/95 text-white transition-all backdrop-blur-md shadow-xl border border-white/20 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto"
                      title="Sonraki Medya"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  )}

                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-mono font-bold shadow-lg pointer-events-none">
                    {activeIndex + 1} / {mediaItems.length}
                  </div>
                </>
              )}

              {/* Top-Right Corner Controls: Mute + Videoyu Sil */}
              {activeMedia.type === 'video' && (
                <div className="absolute top-4 right-4 z-40 flex items-center gap-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => setIsVideoMuted((prev) => !prev)}
                    className="p-2 rounded-full bg-black/75 hover:bg-black/90 text-white transition-all backdrop-blur-md shadow border border-white/20 flex items-center justify-center cursor-pointer"
                    title={isVideoMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                  >
                    {isVideoMuted ? <VolumeX className="w-4 h-4 text-gray-300" /> : <Volume2 className="w-4 h-4 text-blue-400" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveMediaItem(activeMedia.id)}
                    className="px-3 py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white font-bold text-xs transition-all backdrop-blur-md shadow border border-white/20 flex items-center gap-1.5 cursor-pointer"
                    title="Videoyu Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-white" />
                    <span>Videoyu Sil</span>
                  </button>
                </div>
              )}

              <div
                className={cn(
                  "relative bg-black overflow-hidden flex items-center justify-center transition-all duration-200",
                  activeMedia.aspectRatio === '1:1' ? "aspect-square h-full max-h-[460px] w-auto" :
                  activeMedia.aspectRatio === '4:5' ? "aspect-[4/5] h-full max-h-[460px] w-auto" :
                  activeMedia.aspectRatio === '16:9' ? "aspect-[16/9] w-full max-w-[480px] h-auto" :
                  activeMedia.aspectRatio === '9:16' ? "aspect-[9/16] h-full max-h-[460px] w-auto" :
                  "aspect-auto h-full max-h-[460px] w-auto"
                )}
              >
                {activeMedia.type === 'video' ? (
                  <PreviewVideoPlayer
                    key={activeMedia.id}
                    file={activeMedia.file}
                    isVideoMuted={isVideoMuted}
                    filterStyle={{
                      filter: getCombinedCssFilter(activeMedia.filter, activeMedia.adjustments),
                    }}
                  />
                ) : (
                  <img
                    src={activeMedia.localUrl}
                    alt="Düzenle Önizleme"
                    className="w-full h-full object-cover"
                    style={{
                      filter: getCombinedCssFilter(activeMedia.filter, activeMedia.adjustments),
                      transform: `scale(${activeMedia.zoom}) translate(${activeMedia.pan.x}px, ${activeMedia.pan.y}px)`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Right Sidebar: Tabs ('Filtreler' vs 'Ayarlamalar') */}
            <div className="w-[320px] sm:w-[340px] border-l border-border bg-card flex flex-col h-full overflow-hidden">
              {/* Tabs Bar */}
              <div className="flex border-b border-border text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setEditTab('filters')}
                  className={cn(
                    "flex-1 py-3 text-center transition-colors relative",
                    editTab === 'filters'
                      ? "text-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Filtreler
                  {editTab === 'filters' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setEditTab('adjustments')}
                  className={cn(
                    "flex-1 py-3 text-center transition-colors relative",
                    editTab === 'adjustments'
                      ? "text-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Ayarlamalar
                  {editTab === 'adjustments' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground" />
                  )}
                </button>
              </div>

              {/* TAB 1: FILTERS GRID */}
              {editTab === 'filters' && (
                <div className="flex-1 p-4 overflow-y-auto grid grid-cols-3 gap-3 align-content-start">
                  {FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => updateActiveMedia({ filter: preset.name })}
                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                    >
                      <div
                        className={cn(
                          "relative aspect-square w-full rounded-xl overflow-hidden border-2 transition-all bg-black",
                          activeMedia.filter === preset.name
                            ? "border-[#0095f6] ring-2 ring-[#0095f6]/30"
                            : "border-transparent group-hover:border-border"
                        )}
                      >
                        <img
                          src={
                            activeMedia.type === 'image'
                              ? activeMedia.localUrl
                              : activeMedia.thumbnailLocalUrl || activeMedia.remoteThumbnailUrl || activeMedia.localUrl
                          }
                          alt={preset.name}
                          className="w-full h-full object-cover"
                          style={{ filter: preset.filter }}
                        />
                      </div>
                      <span
                        className={cn(
                          "text-xs text-center truncate w-full",
                          activeMedia.filter === preset.name
                            ? "text-[#0095f6] font-bold"
                            : "text-muted-foreground font-medium"
                        )}
                      >
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* TAB 2: ADJUSTMENTS SLIDERS */}
              {editTab === 'adjustments' && (
                <div className="flex-1 p-5 overflow-y-auto space-y-6 text-sm">
                  {[
                    { label: 'Parlaklık', key: 'brightness', min: -100, max: 100 },
                    { label: 'Kontrast', key: 'contrast', min: -100, max: 100 },
                    { label: 'Soldur', key: 'fade', min: 0, max: 100 },
                    { label: 'Doygunluk', key: 'saturation', min: -100, max: 100 },
                    { label: 'Sıcaklık', key: 'temperature', min: -100, max: 100 },
                  ].map((item) => (
                    <div key={item.key} className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                        <span>{item.label}</span>
                        <span className="text-muted-foreground font-mono">
                          {activeMedia.adjustments[item.key as keyof MediaItemAdjustments]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={item.min}
                        max={item.max}
                        value={activeMedia.adjustments[item.key as keyof MediaItemAdjustments]}
                        onChange={(e) =>
                          updateActiveAdjustments({ [item.key]: parseInt(e.target.value, 10) })
                        }
                        className="w-full accent-foreground cursor-pointer"
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => updateActiveMedia({ adjustments: { ...DEFAULT_ADJUSTMENTS } })}
                    className="w-full py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground border border-border hover:bg-secondary transition-all flex items-center justify-center gap-1.5 mt-4"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ayarları Sıfırla</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────
          STEP 4: DETAILS & SHARE ("Yeni gönderi oluştur" / "Paylaş")
          ──────────────────────────────────────────────────────────────────────── */}
      {step === 'details' && (
        <div className="flex flex-col h-[560px] max-h-[85vh] sm:max-h-[90vh] bg-background text-foreground overflow-y-auto sm:overflow-hidden overscroll-contain">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card z-10">
            <button
              type="button"
              onClick={() => setStep('edit')}
              className="p-1 text-foreground hover:opacity-70 transition-opacity"
              title="Geri Git"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>

            <h3 className="text-base font-bold text-foreground">{title}</h3>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || !hasContent}
              className="text-sm font-semibold text-[#0095f6] hover:text-[#00376b] disabled:opacity-40 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Paylaş'}
            </button>
          </div>

          {/* Error Banner in Details Step */}
          {error && (
            <div className="mx-4 mt-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-xs font-semibold flex items-center justify-between z-20">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="text-red-500 hover:opacity-80">
                <X className="w-4 h-4 text-red-500" />
              </button>
            </div>
          )}

          {/* Split Layout Body */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left: Media Preview */}
            <div
              ref={mediaContainerRef}
              onClick={handlePhotoClickForTag}
              className="flex-1 bg-black flex items-center justify-center p-4 overflow-hidden relative cursor-crosshair group"
            >
              {/* Floating Tooltip at top of photo */}
              {activeMedia?.type === 'image' && (
                <div className="absolute top-6 z-20 px-3 py-1.5 rounded-xl bg-black/85 backdrop-blur-md text-white text-xs font-semibold shadow-xl border border-white/10 pointer-events-none">
                  İnsanları etiketlemek için fotoğrafa tıkla
                </div>
              )}

              {/* Tagging User Input Popover */}
              {taggingMode && tagPosition && (
                <div
                  className="absolute z-50 bg-card border border-border rounded-xl shadow-2xl p-3 w-64 text-xs space-y-2 animate-in fade-in zoom-in-95 duration-150"
                  style={{ top: `${tagPosition.y}%`, left: `${tagPosition.x}%`, transform: 'translate(-50%, 10px)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-border pb-1.5">
                    <span className="font-bold text-foreground">Kişi Etiketle</span>
                    <button type="button" onClick={() => setTaggingMode(false)} className="text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={tagSearchQuery}
                    onChange={(e) => setTagSearchQuery(e.target.value)}
                    placeholder="Kullanıcı adı ara..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-secondary border border-border text-xs text-foreground focus:outline-none focus:border-[#0095f6]"
                    autoFocus
                  />
                  {tagSearchResults.length > 0 && (
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {tagSearchResults.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => handleAddTag(user)}
                          className="w-full flex items-center gap-2 p-1.5 rounded-lg hover:bg-secondary text-left text-foreground"
                        >
                          <span className="font-bold text-xs">@{user.username}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Top-Right Corner Controls: Mute + Videoyu Sil */}
              {activeMedia.type === 'video' && (
                <div className="absolute top-4 right-4 z-40 flex items-center gap-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => setIsVideoMuted((prev) => !prev)}
                    className="p-2 rounded-full bg-black/75 hover:bg-black/90 text-white transition-all backdrop-blur-md shadow border border-white/20 flex items-center justify-center cursor-pointer"
                    title={isVideoMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                  >
                    {isVideoMuted ? <VolumeX className="w-4 h-4 text-gray-300" /> : <Volume2 className="w-4 h-4 text-blue-400" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveMediaItem(activeMedia.id)}
                    className="px-3 py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white font-bold text-xs transition-all backdrop-blur-md shadow border border-white/20 flex items-center gap-1.5 cursor-pointer"
                    title="Videoyu Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-white" />
                    <span>Videoyu Sil</span>
                  </button>
                </div>
              )}

              {/* Media Render */}
              <div
                className={cn(
                  "relative bg-black overflow-hidden flex items-center justify-center transition-all duration-200",
                  activeMedia.aspectRatio === '1:1' ? "aspect-square h-full max-h-[460px] w-auto" :
                  activeMedia.aspectRatio === '4:5' ? "aspect-[4/5] h-full max-h-[460px] w-auto" :
                  activeMedia.aspectRatio === '16:9' ? "aspect-[16/9] w-full max-w-[480px] h-auto" :
                  activeMedia.aspectRatio === '9:16' ? "aspect-[9/16] h-full max-h-[460px] w-auto" :
                  "aspect-auto h-full max-h-[460px] w-auto"
                )}
              >
                {activeMedia.type === 'video' ? (
                  <PreviewVideoPlayer
                    key={activeMedia.id}
                    file={activeMedia.file}
                    isVideoMuted={isVideoMuted}
                    filterStyle={{ filter: getCombinedCssFilter(activeMedia.filter, activeMedia.adjustments) }}
                  />
                ) : (
                  <img
                    src={activeMedia.localUrl}
                    alt="Önizleme"
                    className="w-full h-full object-cover"
                    style={{
                      filter: getCombinedCssFilter(activeMedia.filter, activeMedia.adjustments),
                      transform: `scale(${activeMedia.zoom}) translate(${activeMedia.pan.x}px, ${activeMedia.pan.y}px)`,
                    }}
                  />
                )}

                {/* Rendered Tagged Users Badges */}
                {activeMedia.taggedUsers?.map((tag) => (
                  <div
                    key={tag.id}
                    className="absolute z-30 bg-black/80 text-white px-2 py-1 rounded-md text-[11px] font-bold shadow-lg pointer-events-auto flex items-center gap-1 transform -translate-x-1/2 -translate-y-1/2"
                    style={{ top: `${tag.y}%`, left: `${tag.x}%` }}
                  >
                    <span>@{tag.username}</span>
                    <button type="button" onClick={() => handleRemoveTag(tag.id)} className="hover:text-red-400">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Sidebar Form */}
            <div className="w-[320px] sm:w-[340px] border-l border-border bg-card flex flex-col h-full overflow-y-auto">
              {/* User Profile Info Row */}
              <div className="p-4 flex items-center gap-3 border-b border-border">
                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-border flex-shrink-0 bg-secondary">
                  {dbUser?.avatar_url ? (
                    <Image src={dbUser.avatar_url} alt={dbUser.username} fill sizes="32px" className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-xs uppercase text-foreground">
                      {dbUser?.username?.slice(0, 2) ?? 'U'}
                    </div>
                  )}
                </div>
                <span className="font-semibold text-sm text-foreground">
                  {dbUser?.username ?? 'ahmettuzm_'}
                </span>
              </div>

              {/* Caption Textarea & Emoji Picker */}
              <div className="p-4 border-b border-border space-y-2">
                <MentionTextarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={placeholder}
                  className="w-full min-h-[100px] bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none transition-all resize-none text-sm border-0 focus:ring-0 p-0"
                  rows={4}
                  maxLength={2200}
                />

                <div className="flex items-center justify-between pt-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="text-muted-foreground hover:text-foreground transition-colors p-1"
                      title="Emoji Ekle"
                    >
                      <Smile className="w-5 h-5" />
                    </button>

                    {showEmojiPicker && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setShowEmojiPicker(false)} />
                        <div className="absolute left-0 bottom-full mb-2 bg-card border border-border rounded-xl shadow-2xl p-2 z-50 flex gap-1.5 flex-wrap w-48 text-base">
                          {POPULAR_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleSelectEmoji(emoji)}
                              className="hover:bg-secondary p-1 rounded-md"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <span className="text-xs text-muted-foreground font-mono">
                    {content.length}/2.200
                  </span>
                </div>
              </div>

              {/* Video Cover Image Options Section */}
              {activeMedia?.type === 'video' && (
                <div className="p-4 border-b border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-[#0095f6]" />
                      Video Kapak Görseli
                    </span>
                    <button
                      type="button"
                      onClick={() => customCoverInputRef.current?.click()}
                      className="text-xs font-semibold text-[#0095f6] hover:underline cursor-pointer"
                    >
                      Kapağı Değiştir
                    </button>
                  </div>
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-secondary/50 border border-border">
                    <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-black flex-shrink-0 border border-border">
                      {activeMedia.thumbnailLocalUrl || activeMedia.remoteThumbnailUrl ? (
                        <img
                          src={activeMedia.thumbnailLocalUrl || activeMedia.remoteThumbnailUrl}
                          alt="Kapak"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {activeMedia.thumbnailFile ? 'Kapak Görseli Hazır' : 'Kapak Oluşturuluyor...'}
                      </span>
                      <span className="text-[11px] leading-tight mt-0.5">
                        Video oynatılmadığı zaman kapak olarak görüntülenecektir.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Location Input Row */}
              <div className="p-4 border-b border-border flex items-center justify-between gap-2 text-sm">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Konum ekle"
                  className="w-full bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none text-sm"
                />
                <MapPin className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              </div>

              {/* Katkıda Bulunanlar Ekle Row */}
              <div className="border-b border-border">
                <button
                  type="button"
                  onClick={() => setShowContributorSearch(!showContributorSearch)}
                  className="w-full p-4 flex items-center justify-between text-sm text-foreground hover:bg-secondary/50 transition-colors"
                >
                  <span className="font-normal text-foreground">Katkıda bulunanlar ekle</span>
                  <UserPlus className="w-5 h-5 text-muted-foreground" />
                </button>

                {showContributorSearch && (
                  <div className="p-4 bg-secondary/30 space-y-3">
                    <input
                      type="text"
                      value={contributorSearch}
                      onChange={(e) => setContributorSearch(e.target.value)}
                      placeholder="Ortak yazar ara..."
                      className="w-full px-3 py-1.5 rounded-lg bg-card border border-border text-xs text-foreground focus:outline-none focus:border-[#0095f6]"
                    />
                    {contributorResults.length > 0 && (
                      <div className="bg-card border border-border rounded-lg shadow-lg p-1 max-h-32 overflow-y-auto">
                        {contributorResults.map((user) => (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => {
                              if (!selectedContributors.some((c) => c.id === user.id)) {
                                setSelectedContributors((prev) => [...prev, user]);
                              }
                              setContributorSearch('');
                              setContributorResults([]);
                            }}
                            className="w-full flex items-center gap-2 p-1.5 text-left hover:bg-secondary rounded-md text-xs font-bold text-foreground"
                          >
                            <span>@{user.username}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {selectedContributors.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedContributors.map((user) => (
                          <span
                            key={user.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 text-xs font-bold border border-blue-500/20"
                          >
                            @{user.username}
                            <button
                              type="button"
                              onClick={() => setSelectedContributors((prev) => prev.filter((c) => c.id !== user.id))}
                              className="hover:opacity-70"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
