'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import Image from 'next/image';
import {
  ArrowLeft,
  Upload,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Film,
  Crop,
  Scissors,
  Image as ImageIcon,
  MapPin,
  Users,
  Smile,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Loader2,
  Layers,
  Type,
  MessageSquare,
  Subtitles,
  Sticker,
  Music,
  ArrowRight,
  Check,
  Share2,
  Save,
} from 'lucide-react';
import { scanVideoFile } from '@/lib/moderation/nsfw-checker';
import type { NSFWCheckResult } from '@/types/video';
import { useAuth } from '@/app/providers';

export interface VideoEditorOutput {
  file: File;
  title: string;
  description: string;
  category: 'kampus_yasami' | 'proje_sunumu' | 'notlar_dersler' | 'etkinlik' | 'diger';
  aspectRatio: '9:16' | '1:1' | '16:9' | 'original';
  startTime: number;
  endTime: number;
  duration: number;
  coverImage?: string | File;
  isMuted: boolean;
  location?: string;
  collaborators?: string;
  videoType: 'spot' | 'project';
}

/**
 * Trims a video file on the client side using Canvas & MediaRecorder.
 */
async function trimVideoFile(
  file: File,
  startTime: number,
  endTime: number,
  onProgress?: (progress: number) => void
): Promise<File> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      return resolve(file);
    }

    const video = document.createElement('video');
    const videoUrl = URL.createObjectURL(file);
    video.src = videoUrl + '#t=0.001';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      URL.revokeObjectURL(videoUrl);
      if (video.parentNode) {
        video.parentNode.removeChild(video);
      }
    };

    video.style.position = 'absolute';
    video.style.width = '0px';
    video.style.height = '0px';
    video.style.opacity = '0';
    video.style.pointerEvents = 'none';

    document.body.appendChild(video);

    const timeoutId = setTimeout(() => {
      cleanup();
      resolve(file);
    }, 25000);

    video.onloadedmetadata = () => {
      video.currentTime = startTime;
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 720;
        canvas.height = video.videoHeight || 1280;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          clearTimeout(timeoutId);
          cleanup();
          return resolve(file);
        }

        let stream: MediaStream;
        if ((canvas as any).captureStream) {
          stream = (canvas as any).captureStream(30);
        } else {
          clearTimeout(timeoutId);
          cleanup();
          return resolve(file);
        }

        try {
          if ((video as any).captureStream) {
            const videoStream = (video as any).captureStream();
            const audioTracks = videoStream.getAudioTracks();
            if (audioTracks && audioTracks.length > 0) {
              stream.addTrack(audioTracks[0]);
            }
          }
        } catch (e) {
          // Audio extraction error ignored
        }

        let mimeType = 'video/webm;codecs=vp9';
        if (MediaRecorder.isTypeSupported('video/mp4')) {
          mimeType = 'video/mp4';
        } else if (MediaRecorder.isTypeSupported('video/webm')) {
          mimeType = 'video/webm';
        }

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 2500000,
        });

        const chunks: Blob[] = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = () => {
          clearTimeout(timeoutId);
          cleanup();
          if (chunks.length > 0) {
            const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
            const trimmedBlob = new Blob(chunks, { type: mimeType });
            const trimmedFile = new File([trimmedBlob], `spot_${Date.now()}.${ext}`, {
              type: mimeType,
            });
            resolve(trimmedFile);
          } else {
            resolve(file);
          }
        };

        const targetDuration = Math.max(1, endTime - startTime);
        let animationFrameId: number;

        const drawFrame = () => {
          if (video.currentTime >= endTime || video.ended) {
            cancelAnimationFrame(animationFrameId);
            video.pause();
            if (mediaRecorder.state !== 'inactive') {
              mediaRecorder.stop();
            }
            return;
          }

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          if (onProgress) {
            const elapsed = Math.max(0, video.currentTime - startTime);
            const pct = Math.min(99, Math.round((elapsed / targetDuration) * 100));
            onProgress(pct);
          }

          animationFrameId = requestAnimationFrame(drawFrame);
        };

        mediaRecorder.start(100);
        video.play().then(() => {
          drawFrame();
        }).catch((err) => {
          console.error('Play error during trim:', err);
          clearTimeout(timeoutId);
          cleanup();
          resolve(file);
        });

      } catch (err) {
        console.error('Trimming exception:', err);
        clearTimeout(timeoutId);
        cleanup();
        resolve(file);
      }
    };

    video.onerror = (err) => {
      console.error('Video load error during trim:', err);
      clearTimeout(timeoutId);
      cleanup();
      resolve(file);
    };

    video.load();
  });
}

interface ReelsVideoEditorProps {
  onClose: () => void;
  onSuccess?: (output?: VideoEditorOutput) => void;
  defaultVideoType?: 'spot' | 'project';
  projectId?: string;
  modalTitle?: string;
}

export const ReelsVideoEditor: React.FC<ReelsVideoEditorProps> = ({
  onClose,
  onSuccess,
  defaultVideoType = 'spot',
  projectId,
  modalTitle,
}) => {
  const { dbUser, firebaseUser } = useAuth();

  // Multi-step: 'select' -> 'crop' -> 'edit' -> 'details'
  const [step, setStep] = useState<'select' | 'crop' | 'edit' | 'details'>('select');

  // Video File & Player States
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [rawDuration, setRawDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);

  // Editor Specs
  const [videoType, setVideoType] = useState<'spot' | 'project'>(defaultVideoType);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1' | '16:9' | 'original'>('9:16');
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(30);

  // Cover Image Selection
  const [thumbnails, setThumbnails] = useState<{ time: number; dataUrl: string }[]>([]);
  const [selectedCoverTime, setSelectedCoverTime] = useState<number>(0);
  const [customCoverFile, setCustomCoverFile] = useState<File | null>(null);
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);

  // Form Details (Instagram style)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'kampus_yasami' | 'proje_sunumu' | 'notlar_dersler' | 'etkinlik' | 'diger'>('kampus_yasami');
  const [locationTag, setLocationTag] = useState('');
  const [collaboratorsTag, setCollaboratorsTag] = useState('');

  // UI Accordions
  const [showLocationInput, setShowLocationInput] = useState(false);
  const [showCollabInput, setShowCollabInput] = useState(false);

  // AI Moderation States
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ scanned: 0, total: 0 });
  const [scanResult, setScanResult] = useState<NSFWCheckResult | null>(null);

  // Uploading States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Mobile edit tab ('trim' | 'cover' | 'sound')
  const [mobileEditTab, setMobileEditTab] = useState<'trim' | 'cover' | 'sound'>('trim');

  // Drag & Drop
  const [isDragOver, setIsDragOver] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customCoverInputRef = useRef<HTMLInputElement | null>(null);

  // Spot video length constraints: 10 to 30 seconds
  const minSpotLength = 10;
  const maxSpotLength = 30;
  const maxProjectLength = 180; // 3 mins

  const currentDuration = Math.max(0, Math.round((endTime - startTime) * 10) / 10);
  const isSpotValidLength = videoType !== 'spot' || (currentDuration >= minSpotLength && currentDuration <= maxSpotLength);

  // Dynamic slider bounds for range controls
  const minStartTime = videoType === 'spot' ? Math.max(0, endTime - maxSpotLength) : 0;
  const maxStartTime = videoType === 'spot' ? Math.max(0, endTime - minSpotLength) : Math.max(0, endTime - 1);
  const minEndTime = videoType === 'spot' ? startTime + minSpotLength : startTime + 1;
  const maxEndTime = videoType === 'spot' ? Math.min(rawDuration, startTime + maxSpotLength) : rawDuration;

  // Cleanup Blob URLs on unmount
  useEffect(() => {
    return () => {
      if (videoSrc) URL.revokeObjectURL(videoSrc);
      if (customCoverUrl) URL.revokeObjectURL(customCoverUrl);
    };
  }, [videoSrc, customCoverUrl]);

  // Handle Video File Selection
  const processFile = useCallback(async (selected: File) => {
    setErrorMessage(null);
    setScanResult(null);

    // Size limit check
    const maxSize = videoType === 'project' ? 250 * 1024 * 1024 : 100 * 1024 * 1024;
    if (selected.size > maxSize) {
      setErrorMessage(`Dosya boyutu maksimum ${videoType === 'project' ? '250 MB' : '100 MB'} olabilir.`);
      return;
    }

    const objectUrl = URL.createObjectURL(selected);
    setFile(selected);
    setVideoSrc(objectUrl);

    // Detect duration and setup thumbnails using Safari-compatible DOM element & source tag
    const tempVid = document.createElement('video');
    tempVid.preload = 'metadata';
    tempVid.muted = true;
    tempVid.playsInline = true;
    tempVid.style.position = 'absolute';
    tempVid.style.width = '0px';
    tempVid.style.height = '0px';
    tempVid.style.opacity = '0';
    tempVid.style.pointerEvents = 'none';

    let metadataProcessed = false;

    const cleanupTempVideo = () => {
      try {
        if (tempVid.parentNode) {
          tempVid.parentNode.removeChild(tempVid);
        }
      } catch (err) {
        console.error('Error cleaning up temp video element:', err);
      }
    };

    const handleLoadedMetadata = () => {
      if (metadataProcessed) return;
      metadataProcessed = true;

      let dur = Math.round(tempVid.duration);

      // Cleanup temp video after reading duration
      cleanupTempVideo();
      if (!isFinite(dur) || isNaN(dur) || dur <= 0) {
        dur = 30; // fallback duration if undetermined
      }

      // Duration validation for spot video: if shorter than 10 seconds, warn and abort
      if (videoType === 'spot' && dur < minSpotLength) {
        setErrorMessage('Video çok kısa, yenisini yükleyin.');
        setFile(null);
        setVideoSrc(null);
        return;
      }

      setRawDuration(dur);
      setStartTime(0);

      // Auto trim for spot videos (max 30s)
      if (videoType === 'spot') {
        setEndTime(Math.min(dur, maxSpotLength));
      } else {
        setEndTime(Math.min(dur, maxProjectLength));
      }

      try {
        generateThumbnails(selected, dur);
      } catch (err) {
        console.error('Error generating thumbnails:', err);
      }

      setStep('crop');

      // Start AI moderation scan in background
      setIsScanning(true);
      scanVideoFile(selected, (scanned, total) => {
        setScanProgress({ scanned, total });
      })
        .then((result) => {
          setScanResult(result);
          if (!result.isSafe) {
            setErrorMessage(result.unsafeReason || 'Videoda uygunsuz içerik tespit edildi.');
          }
        })
        .catch((err) => console.error('AI Moderation scan error:', err))
        .finally(() => setIsScanning(false));
    };

    tempVid.onloadedmetadata = handleLoadedMetadata;

    tempVid.onerror = (errEvent) => {
      console.error('tempVid loadedmetadata error:', errEvent);
      if (metadataProcessed) return;
      metadataProcessed = true;
      cleanupTempVideo();
      setErrorMessage('Video dosyası işlenemedi veya desteklenmeyen bir format. Lütfen geçerli bir MP4, MOV veya WebM dosyası yükleyin.');
    };

    // Fallback timeout in case metadata loading stalls
    setTimeout(() => {
      if (!metadataProcessed) {
        handleLoadedMetadata();
      }
    }, 4000);

    // Append source element with fragment hack for WebKit/Safari compatibility
    const tempSource = document.createElement('source');
    tempSource.src = objectUrl + '#t=0.001';
    tempSource.type = selected.type || 'video/mp4';
    tempVid.appendChild(tempSource);

    document.body.appendChild(tempVid);
    tempVid.load();
  }, [videoType]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    processFile(selected);
    e.target.value = '';
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && droppedFile.type.startsWith('video/')) {
      processFile(droppedFile);
    }
  };

  // Generate timeline thumbnails for filmstrip cover selection
  const generateThumbnails = (videoFile: File, durationSec: number) => {
    if (!isFinite(durationSec) || durationSec <= 0) durationSec = 30;
    const count = 8;
    const tempVideo = document.createElement('video');
    const tempUrl = URL.createObjectURL(videoFile);
    tempVideo.preload = 'auto';
    tempVideo.muted = true;
    tempVideo.playsInline = true;
    tempVideo.style.position = 'absolute';
    tempVideo.style.width = '0px';
    tempVideo.style.height = '0px';
    tempVideo.style.opacity = '0';
    tempVideo.style.pointerEvents = 'none';

    const tempSource = document.createElement('source');
    tempSource.src = tempUrl + '#t=0.001';
    tempSource.type = videoFile.type || 'video/mp4';
    tempVideo.appendChild(tempSource);

    const cleanupTempVideo = () => {
      try {
        if (tempVideo.parentNode) {
          tempVideo.parentNode.removeChild(tempVideo);
        }
      } catch (err) {
        console.error('Error cleaning up thumbnail video element:', err);
      }
    };

    const thumbTimeout = setTimeout(() => {
      URL.revokeObjectURL(tempUrl);
      cleanupTempVideo();
    }, 15000);

    tempVideo.onloadedmetadata = async () => {
      try {
        const thumbs: { time: number; dataUrl: string }[] = [];
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');

        const interval = durationSec / Math.max(1, count - 1);
        for (let i = 0; i < count; i++) {
          const time = Math.min(durationSec, i * interval);
          tempVideo.currentTime = time;
          await new Promise((res) => {
            let seeked = false;
            const onSeeked = () => {
              if (seeked) return;
              seeked = true;
              tempVideo.removeEventListener('seeked', onSeeked);
              res(true);
            };
            tempVideo.addEventListener('seeked', onSeeked);
            setTimeout(onSeeked, 1200);
          });

          if (ctx) {
            ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
            thumbs.push({ time, dataUrl: canvas.toDataURL('image/jpeg', 0.75) });
          }
        }

        setThumbnails(thumbs);
        if (thumbs.length > 0) setSelectedCoverTime(thumbs[0].time);
      } catch (err) {
        console.error('Thumbnail inner error:', err);
      } finally {
        clearTimeout(thumbTimeout);
        URL.revokeObjectURL(tempUrl);
        cleanupTempVideo();
      }
    };

    tempVideo.onerror = (e) => {
      console.error('Thumbnail generator video error:', e);
      clearTimeout(thumbTimeout);
      URL.revokeObjectURL(tempUrl);
      cleanupTempVideo();
    };

    document.body.appendChild(tempVideo);
    tempVideo.load();
  };

  // Custom cover photo upload handler
  const handleCustomCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Lütfen geçerli bir görsel dosyası seçin.');
      return;
    }
    setCustomCoverFile(file);
    const url = URL.createObjectURL(file);
    setCustomCoverUrl(url);
  };

  // Video Time Update Listener
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const curr = videoRef.current.currentTime;
    setCurrentTime(curr);

    // Loop within trim range during preview
    if (curr >= endTime) {
      videoRef.current.currentTime = startTime;
    }
  };

  // Toggle Video Play / Pause
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      if (videoRef.current.currentTime < startTime || videoRef.current.currentTime >= endTime) {
        videoRef.current.currentTime = startTime;
      }
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  // Handle final Submit / Save action
  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;

    if (scanResult && !scanResult.isSafe) {
      setErrorMessage('Uygunsuz içerik tespiti nedeniyle bu video yüklenemez.');
      return;
    }

    if (!isSpotValidLength) {
      setErrorMessage(`Spot videoları 10 ile 30 saniye arasında olmalıdır (Şu anki: ${currentDuration} sn).`);
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      let fileToUpload = file;

      // Perform client-side video trimming if spot video requires trimming
      const needsTrim = videoType === 'spot' && (rawDuration > maxSpotLength || startTime > 0 || endTime < rawDuration);
      if (needsTrim && videoSrc) {
        setUploadProgress(0);
        try {
          fileToUpload = await trimVideoFile(file, startTime, endTime, (pct) => {
            setUploadProgress(Math.round(pct * 0.35)); // First 35% is video trimming phase
          });
        } catch (trimErr) {
          console.warn('Trim failed, proceeding with original file:', trimErr);
        }
      }

      // 1. Get R2 upload URL
      const presignRes = await fetch('/api/video/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: fileToUpload.name,
          contentType: fileToUpload.type,
          durationSeconds: currentDuration,
          videoType,
        }),
      });

      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(presignData.error || 'Upload izni alınamadı.');
      }

      // 2. Upload file directly to Cloudflare R2
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', presignData.uploadUrl, true);
      xhr.setRequestHeader('Content-Type', fileToUpload.type);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          const rawPct = Math.round((evt.loaded / evt.total) * 100);
          const percent = needsTrim ? 35 + Math.round(rawPct * 0.65) : rawPct;
          setUploadProgress(percent);
        }
      };

      await new Promise((resolve, reject) => {
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(true);
          } else {
            reject(new Error('R2 depolama yükleme hatası.'));
          }
        };
        xhr.onerror = () => reject(new Error('Ağ bağlantı hatası.'));
        xhr.send(fileToUpload);
      });

      // 3. Post video metadata to Supabase DB
      const saveRes = await fetch('/api/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          video_url: presignData.publicVideoUrl,
          duration_seconds: currentDuration,
          project_id: projectId || null,
          video_type: videoType,
          thumbnail_url: customCoverUrl || null,
        }),
      });

      if (!saveRes.ok) {
        const saveErr = await saveRes.json();
        throw new Error(saveErr.error || 'Video veritabanına kaydedilemedi.');
      }

      if (onSuccess) {
        onSuccess({
          file,
          title,
          description,
          category,
          aspectRatio,
          startTime,
          endTime,
          duration: currentDuration,
          coverImage: customCoverFile || customCoverUrl || undefined,
          isMuted,
          location: locationTag,
          collaborators: collaboratorsTag,
          videoType,
        });
      }
      onClose();
    } catch (err: any) {
      console.error('Video Editor Upload Error:', err);
      setErrorMessage(err.message || 'Yükleme sırasında hata oluştu.');
    } finally {
      setIsUploading(false);
    }
  };

  // Render aspect ratio container style
  const getAspectRatioClass = (mobile?: boolean) => {
    if (mobile) {
      switch (aspectRatio) {
        case '9:16': return 'aspect-[9/16] max-h-[60vh] w-auto';
        case '1:1': return 'aspect-square max-h-[55vh] w-auto';
        case '16:9': return 'aspect-video max-h-[40vh] w-full';
        default: return 'max-h-[55vh] w-auto';
      }
    }
    switch (aspectRatio) {
      case '9:16': return 'aspect-[9/16] max-h-[65vh] w-auto';
      case '1:1': return 'aspect-square max-h-[60vh] w-auto';
      case '16:9': return 'aspect-video max-h-[50vh] w-full';
      default: return 'max-h-[65vh] w-auto';
    }
  };

  // Format seconds to mm:ss
  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.round(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Step labels
  const stepLabels = {
    select: 'Seç',
    crop: 'Kırp',
    edit: 'Düzenle',
    details: 'Paylaş',
  };
  const stepIndex = { select: 0, crop: 1, edit: 2, details: 3 };

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Hidden File Inputs for Video & Custom Cover (placed at root level for single ref attachment) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,video/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      <input
        ref={customCoverInputRef}
        type="file"
        accept="image/*"
        onChange={handleCustomCoverSelect}
        className="hidden"
      />
      {/* ===== DESKTOP LAYOUT (Tema Duyarlı Pop-Up Modal) ===== */}
      <div className="hidden md:flex relative w-full max-w-3xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden text-card-foreground flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* HEADER BAR */}
        <div className="h-14 px-5 border-b border-border flex items-center justify-between bg-card/95 backdrop-blur-md flex-shrink-0 z-20">
          <div className="flex items-center gap-3">
            {step !== 'select' && (
              <button
                type="button"
                onClick={() => {
                  if (step === 'crop') setStep('select');
                  else if (step === 'edit') setStep('crop');
                  else if (step === 'details') setStep('edit');
                }}
                className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                title="Geri"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="font-extrabold text-sm tracking-tight text-foreground flex items-center gap-2">
              {modalTitle || (videoType === 'spot' ? 'Yeni Spot Videosu' : 'Proje Sunum Videosu')}
              {videoType === 'spot' && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-500 text-[10px] font-extrabold uppercase">
                  10-30 sn Spot
                </span>
              )}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Step Progress Dots */}
            <div className="hidden sm:flex items-center gap-1 mr-2">
              {(['select','crop','edit','details'] as const).map((s, i) => (
                <div key={s} className="flex items-center gap-1">
                  <div className={`w-2 h-2 rounded-full transition-all duration-300 ${stepIndex[step] >= i ? 'bg-blue-600 scale-110' : 'bg-muted-foreground/30'}`} />
                  {i < 3 && <div className={`w-4 h-0.5 transition-all duration-300 ${stepIndex[step] > i ? 'bg-blue-600' : 'bg-border'}`} />}
                </div>
              ))}
            </div>

            {step === 'crop' && (
              <button type="button" onClick={() => setStep('edit')} className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs transition-all shadow-md">
                İleri
              </button>
            )}
            {step === 'edit' && (
              <button type="button" onClick={() => setStep('details')} disabled={!isSpotValidLength} className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs disabled:opacity-40 transition-all shadow-md">
                İleri
              </button>
            )}
            {step === 'details' && (
              <button type="button" onClick={handleFinalSubmit} disabled={!file || !title.trim() || isUploading || isScanning || (scanResult !== null && !scanResult.isSafe)} className="px-5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs disabled:opacity-40 transition-all shadow-lg shadow-blue-600/20">
                {isUploading ? 'Paylaşılıyor...' : 'Paylaş'}
              </button>
            )}
            <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error Alert Banner */}
        {errorMessage && (
          <div className="p-3 bg-red-500/10 border-b border-red-500/20 text-red-500 dark:text-red-400 text-xs flex items-center gap-2 px-5 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
        )}

        {/* ===================== STEP 0: SELECT (Desktop) ===================== */}
        {step === 'select' && (
          <div
            className={`p-8 sm:p-12 flex-1 flex flex-col items-center justify-center text-center space-y-6 transition-colors bg-card ${isDragOver ? 'bg-blue-500/10' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className={`w-20 h-20 rounded-3xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500 shadow-inner transition-transform ${isDragOver ? 'scale-110 border-blue-500/50' : ''}`}>
              <Film className="w-10 h-10" />
            </div>

            <div className="max-w-sm space-y-2">
              <h3 className="text-lg font-extrabold text-foreground">Videoyu buraya sürükleyin</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Kampüs Spot için 10-30 saniye arası dikey video yükleyebilirsiniz.
              </p>
            </div>

            <button type="button" onClick={() => fileInputRef.current?.click()} className="px-7 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs transition-all shadow-lg shadow-blue-600/25 flex items-center gap-2">
              <Upload className="w-4 h-4" />
              <span>Bilgisayardan Seç</span>
            </button>
          </div>
        )}

        {/* ===================== STEP 1: CROP (Desktop) ===================== */}
        {step === 'crop' && videoSrc && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 bg-black/90 relative overflow-hidden">
            <div className={`relative rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/15 flex items-center justify-center ${getAspectRatioClass()}`}>
              <video key={videoSrc || 'crop-desktop'} ref={videoRef} muted={isMuted} onTimeUpdate={handleTimeUpdate} onClick={togglePlay} className="w-full h-full object-cover cursor-pointer" playsInline preload="auto">
                <source src={videoSrc ? `${videoSrc}#t=0.001` : undefined} type={file?.type || 'video/mp4'} />
              </video>
              {!isPlaying && (
                <button type="button" onClick={togglePlay} className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white shadow-xl hover:scale-110 transition-transform">
                  <Play className="w-8 h-8 fill-current ml-1" />
                </button>
              )}
            </div>

            {/* Bottom Controls: Aspect Ratio Presets */}
            <div className="mt-6 flex items-center gap-2 bg-card/95 backdrop-blur-md p-2 rounded-2xl border border-border shadow-xl">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-3 flex items-center gap-1.5">
                <Crop className="w-3.5 h-3.5 text-erciyes-red" /> Kırpma Oranı:
              </span>
              {[
                { key: '9:16', label: '9:16 Dikey' },
                { key: '1:1', label: '1:1 Kare' },
                { key: '16:9', label: '16:9 Yatay' },
                { key: 'original', label: 'Orijinal' },
              ].map((ratio) => (
                <button
                  key={ratio.key}
                  type="button"
                  onClick={() => setAspectRatio(ratio.key as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                    aspectRatio === ratio.key ? 'bg-erciyes-red text-white shadow-md' : 'text-foreground hover:bg-secondary'
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ===================== STEP 2: EDIT (Desktop) ===================== */}
        {step === 'edit' && videoSrc && (
          <div className="flex-1 grid grid-cols-12 overflow-y-auto">
            {/* Left: Video Player */}
            <div className="col-span-7 p-6 bg-black/90 flex flex-col items-center justify-center relative min-h-[350px]">
              <div className={`relative rounded-2xl overflow-hidden bg-black border border-white/15 ${getAspectRatioClass()}`}>
                <video key={videoSrc || 'edit-desktop'} ref={videoRef} muted={isMuted} onTimeUpdate={handleTimeUpdate} onClick={togglePlay} className="w-full h-full object-cover cursor-pointer" playsInline preload="auto">
                  <source src={videoSrc ? `${videoSrc}#t=0.001` : undefined} type={file?.type || 'video/mp4'} />
                </video>
                {!isPlaying && (
                  <button type="button" onClick={togglePlay} className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:scale-110 transition-transform">
                    <Play className="w-7 h-7 fill-current ml-1" />
                  </button>
                )}
              </div>
            </div>

            {/* Right Sidebar: Timeline Controls */}
            <div className="col-span-5 p-6 space-y-6 bg-card border-l border-border flex flex-col justify-between text-card-foreground">
              <div className="space-y-6">
                {/* Cover Photo */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-erciyes-red" /> Kapak Fotoğrafı
                    </label>
                    <button type="button" onClick={() => customCoverInputRef.current?.click()} className="text-[11px] font-bold text-erciyes-red hover:underline transition-colors">
                      Bilgisayardan seç
                    </button>
                  </div>
                  {customCoverUrl ? (
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-erciyes-red/50 group">
                      <Image src={customCoverUrl} alt="Kapak" fill className="object-cover" />
                      <button type="button" onClick={() => { setCustomCoverFile(null); setCustomCoverUrl(null); }} className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 text-white hover:text-red-400 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-6 gap-1.5 p-1.5 rounded-2xl bg-secondary border border-border">
                      {thumbnails.map((t, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setSelectedCoverTime(t.time);
                            if (videoRef.current) videoRef.current.currentTime = t.time;
                          }}
                          className={`relative aspect-[3/4] rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${
                            Math.abs(selectedCoverTime - t.time) < 1
                              ? 'border-erciyes-red scale-105 shadow-md'
                              : 'border-transparent opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={t.dataUrl} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Trim */}
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-erciyes-red" /> Videoyu Kes
                    </label>
                    <span className={`text-xs font-black px-2 py-0.5 rounded-md ${isSpotValidLength ? 'bg-erciyes-red/10 text-erciyes-red border border-erciyes-red/30' : 'bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/30'}`}>
                      {currentDuration} Saniye
                    </span>
                  </div>

                  {videoType === 'spot' && !isSpotValidLength && (
                    <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                      ⚠️ Spot videoları 10 ile 30 saniye arasında olmak zorundadır.
                    </p>
                  )}

                  <div className="space-y-3 bg-secondary/50 p-3.5 rounded-2xl border border-border">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-muted-foreground font-semibold">
                        <span>Başlangıç: {fmtTime(startTime)}</span>
                        <span>Bitiş: {fmtTime(endTime)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="range"
                          min={minStartTime}
                          max={maxStartTime}
                          step={0.5}
                          value={startTime}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setStartTime(val);
                            if (videoRef.current) videoRef.current.currentTime = val;
                          }}
                          className="w-full accent-erciyes-red cursor-pointer"
                        />
                        <input
                          type="range"
                          min={minEndTime}
                          max={maxEndTime}
                          step={0.5}
                          value={endTime}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setEndTime(val);
                            if (videoRef.current) videoRef.current.currentTime = val;
                          }}
                          className="w-full accent-erciyes-red cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sound toggle */}
                <div className="pt-2 border-t border-border flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-2">
                    {isMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-erciyes-red" />}
                    Orijinal Ses
                  </span>
                  <button type="button" onClick={() => setIsMuted(!isMuted)} className={`w-12 h-6 rounded-full p-1 transition-colors ${!isMuted ? 'bg-erciyes-red' : 'bg-muted-foreground/30'}`}>
                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${!isMuted ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== STEP 3: DETAILS (Desktop) ===================== */}
        {step === 'details' && videoSrc && (
          <div className="flex-1 grid grid-cols-12 overflow-y-auto">
            {/* Left: Video Preview Card */}
            <div className="col-span-5 p-6 bg-black/90 flex flex-col items-center justify-center border-r border-border relative">
              <div className="relative aspect-[9/16] w-full max-w-[240px] rounded-3xl overflow-hidden border border-white/20 shadow-2xl group">
                <video key={videoSrc || 'details-desktop'} ref={videoRef} muted={isMuted} onTimeUpdate={handleTimeUpdate} onClick={togglePlay} className="w-full h-full object-cover cursor-pointer" playsInline preload="auto">
                  <source src={videoSrc ? `${videoSrc}#t=0.001` : undefined} type={file?.type || 'video/mp4'} />
                </video>
                {!isPlaying && (
                  <button type="button" onClick={togglePlay} className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white">
                    <Play className="w-6 h-6 fill-current ml-1" />
                  </button>
                )}
                <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 text-[10px] font-bold text-white flex items-center gap-1.5 shadow-md">
                  <Users className="w-3 h-3 text-erciyes-red" />
                  <span>Kişileri etiketle</span>
                </div>
              </div>
            </div>

            {/* Right: Form */}
            <div className="col-span-7 p-6 space-y-5 bg-card text-card-foreground flex flex-col justify-between">
              <div className="space-y-5">
                {/* User Profile */}
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-erciyes-red/20 border border-erciyes-red/40 flex items-center justify-center font-bold text-erciyes-red text-xs overflow-hidden">
                    {dbUser?.avatar_url ? (
                      <Image src={dbUser.avatar_url} alt="" width={36} height={36} className="object-cover" />
                    ) : (
                      (dbUser?.display_name || 'U').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="font-extrabold text-xs text-foreground">{dbUser?.display_name || 'Kullanıcı'}</p>
                    <p className="text-[10px] text-muted-foreground">@{dbUser?.username || 'kampuslu'}</p>
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Video Başlığı *</label>
                  <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Örn: AI Tabanlı Kampüs Asistanı Demomuz!" className="w-full bg-secondary border border-border rounded-2xl px-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-erciyes-red transition-all" />
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-muted-foreground">
                    <label>Açıklama & Hashtag&apos;ler</label>
                    <span className="text-[10px] text-muted-foreground font-normal">{description.length}/2.200</span>
                  </div>
                  <div className="relative">
                    <textarea value={description} onChange={(e) => setDescription(e.target.value.slice(0, 2200))} placeholder="Açıklama yazın... #zirvekampus #proje" className="w-full bg-secondary border border-border rounded-2xl p-3.5 pr-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-erciyes-red transition-all min-h-[90px] resize-none" />
                    <button type="button" className="absolute bottom-3 right-3 text-muted-foreground hover:text-foreground transition-colors" title="Emoji ekle">
                      <Smile className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Kategori</label>
                  <select value={category} onChange={(e: any) => setCategory(e.target.value)} className="w-full bg-secondary border border-border rounded-2xl px-4 py-2.5 text-xs text-foreground focus:outline-none focus:border-erciyes-red transition-all cursor-pointer">
                    <option value="kampus_yasami">🏫 Kampüs Yaşamı</option>
                    <option value="proje_sunumu">🚀 Proje Sunumu</option>
                    <option value="notlar_dersler">📚 Notlar & Dersler</option>
                    <option value="etkinlik">🎉 Etkinlikler</option>
                    <option value="diger">✨ Diğer</option>
                  </select>
                </div>

                {/* Location */}
                <button type="button" onClick={() => setShowLocationInput(!showLocationInput)} className="w-full flex items-center justify-between text-xs font-bold text-foreground hover:text-erciyes-red py-1 transition-colors">
                  <span className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-erciyes-red" /> Konum ekle
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showLocationInput ? 'rotate-180' : ''}`} />
                </button>
                {showLocationInput && (
                  <input type="text" value={locationTag} onChange={(e) => setLocationTag(e.target.value)} placeholder="Örn: Erciyes Üniversitesi" className="mt-2 w-full bg-secondary border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-erciyes-red animate-in fade-in" />
                )}

                {/* Collaborators */}
                <div className="border-t border-border pt-3">
                  <button type="button" onClick={() => setShowCollabInput(!showCollabInput)} className="w-full flex items-center justify-between text-xs font-bold text-foreground hover:text-erciyes-red py-1 transition-colors">
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-500" /> Katkıda bulunanlar
                    </span>
                    {showCollabInput ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {showCollabInput && (
                    <input type="text" value={collaboratorsTag} onChange={(e) => setCollaboratorsTag(e.target.value)} placeholder="Örn: @ahmet, @mehmet" className="mt-2 w-full bg-secondary border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-erciyes-red animate-in fade-in" />
                  )}
                </div>

                {/* AI Safety Badge */}
                {isScanning ? (
                  <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-600 dark:text-purple-300 flex items-center gap-3 animate-pulse">
                    <Sparkles className="w-4 h-4 text-purple-500 shrink-0" />
                    <div>
                      <p className="font-bold">AI İçerik Güvenlik Taraması...</p>
                      <p className="text-[10px]">Kare: {scanProgress.scanned} / {scanProgress.total}</p>
                    </div>
                  </div>
                ) : scanResult && scanResult.isSafe ? (
                  <div className="p-2.5 rounded-2xl bg-erciyes-red/10 border border-erciyes-red/30 text-xs text-erciyes-red flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-erciyes-red" />
                    <span>AI İçerik Filtresi: Videonuz Güvenli.</span>
                  </div>
                ) : null}

                {/* Upload Progress */}
                {isUploading && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-xs text-muted-foreground font-bold">
                      <span>Yükleniyor...</span>
                      <span>%{uploadProgress}</span>
                    </div>
                    <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-600 via-erciyes-red to-orange-500 h-full transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* ===== MOBILE LAYOUT (Tema Duyarlı Mobil Modal) ================= */}
      {/* ================================================================ */}
      <div className="md:hidden w-full h-full max-h-[100dvh] bg-card text-card-foreground flex flex-col animate-in fade-in zoom-in-95 duration-200">

        {/* ── MOBILE TOP BAR ────────────────────────────── */}
        <div className="h-12 px-3 flex items-center justify-between bg-card/95 backdrop-blur-md flex-shrink-0 z-30 border-b border-border safe-area-top">
          <button
            type="button"
            onClick={() => {
              if (step === 'select') onClose();
              else if (step === 'crop') setStep('select');
              else if (step === 'edit') setStep('crop');
              else if (step === 'details') setStep('edit');
            }}
            className="p-2 -ml-1 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground active:scale-90 transition-all"
          >
            {step === 'select' ? <X className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-1.5">
            <h2 className="font-extrabold text-xs text-foreground tracking-tight">
              {step === 'select' && (videoType === 'spot' ? 'Spot Yükle' : 'Video Yükle')}
              {step === 'crop' && 'Kırp'}
              {step === 'edit' && 'Düzenle'}
              {step === 'details' && 'Paylaş'}
            </h2>
            {videoType === 'spot' && step !== 'select' && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[9px] font-black">
                REEL
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {step === 'crop' && (
              <button type="button" onClick={() => setStep('edit')} className="px-3 py-1.5 rounded-xl bg-erciyes-red text-white font-extrabold text-[11px] active:scale-95 transition-all">
                İleri <ArrowRight className="w-3 h-3 inline ml-0.5" />
              </button>
            )}
            {step === 'edit' && (
              <button type="button" onClick={() => setStep('details')} disabled={!isSpotValidLength} className="px-3 py-1.5 rounded-xl bg-erciyes-red text-white font-extrabold text-[11px] active:scale-95 disabled:opacity-40 transition-all">
                İleri <ArrowRight className="w-3 h-3 inline ml-0.5" />
              </button>
            )}
            {step === 'details' && (
              <div className="w-6" />
            )}
            {step === 'select' && (
              <div className="w-6" />
            )}
          </div>
        </div>

        {/* Step Progress Bar */}
        {step !== 'select' && (
          <div className="h-0.5 bg-border flex-shrink-0">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-erciyes-red to-orange-500 transition-all duration-500"
              style={{ width: `${((stepIndex[step]) / 3) * 100}%` }}
            />
          </div>
        )}

        {/* Mobile Error Banner */}
        {errorMessage && (
          <div className="p-2.5 bg-red-500/10 text-red-500 dark:text-red-400 text-[11px] flex items-center gap-2 px-4 flex-shrink-0 animate-in slide-in-from-top">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="font-semibold line-clamp-2">{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage(null)} className="ml-auto p-1">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* ── MOBILE STEP 0: FILE SELECT ────────────────── */}
        {step === 'select' && (
          <div
            className={`flex-1 flex flex-col items-center justify-center px-6 text-center space-y-5 transition-colors bg-card ${isDragOver ? 'bg-blue-500/10' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* Animated upload icon */}
            <div className="relative">
              <div className="w-24 h-24 rounded-[28px] bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
                <Film className="w-11 h-11 text-blue-500" />
              </div>
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30 animate-bounce text-white">
                <Upload className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="space-y-1.5 max-w-[280px]">
              <h3 className="text-base font-black text-foreground">Video Yükle</h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Kampüs Spot için 10-30 saniye arası dikey video yükle
              </p>
            </div>

            {/* Upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full max-w-[260px] py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm active:scale-95 transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2"
            >
              <Upload className="w-4.5 h-4.5" />
              Galeriden Seç
            </button>

            <p className="text-[10px] text-muted-foreground font-medium">MP4, MOV, WebM • Maks 100 MB</p>
          </div>
        )}

        {/* ── MOBILE STEP 1: CROP ───────────────────────── */}
        {step === 'crop' && videoSrc && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 flex items-center justify-center bg-black px-3 py-3 min-h-0">
              <div className={`relative rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10 flex items-center justify-center mx-auto ${getAspectRatioClass(true)}`}>
                <video key={videoSrc || 'crop-mobile'} ref={videoRef} muted={isMuted} onTimeUpdate={handleTimeUpdate} onClick={togglePlay} className="w-full h-full object-cover" playsInline preload="auto">
                  <source src={videoSrc ? `${videoSrc}#t=0.001` : undefined} type={file?.type || 'video/mp4'} />
                </video>
                {!isPlaying && (
                  <button type="button" onClick={togglePlay} className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform">
                    <Play className="w-7 h-7 fill-current ml-1" />
                  </button>
                )}
              </div>
            </div>

            {/* Bottom: Aspect ratio pills */}
            <div className="flex-shrink-0 px-3 pb-4 pt-3 bg-card border-t border-border">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {[
                  { key: '9:16', label: '9:16', icon: '📱' },
                  { key: '1:1', label: '1:1', icon: '⬜' },
                  { key: '16:9', label: '16:9', icon: '🖥️' },
                  { key: 'original', label: 'Orijinal', icon: '🎞️' },
                ].map((ratio) => (
                  <button
                    key={ratio.key}
                    type="button"
                    onClick={() => setAspectRatio(ratio.key as any)}
                    className={`px-3.5 py-2 rounded-xl text-[11px] font-extrabold transition-all active:scale-95 ${
                      aspectRatio === ratio.key
                        ? 'bg-erciyes-red text-white shadow-md'
                        : 'bg-secondary text-foreground border border-border'
                    }`}
                  >
                    {ratio.icon} {ratio.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── MOBILE STEP 2: EDIT ───────────────────────── */}
        {step === 'edit' && videoSrc && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Video Preview */}
            <div className="flex-1 flex items-center justify-center bg-black px-3 py-2 min-h-0 relative">
              <div className={`relative rounded-2xl overflow-hidden bg-black shadow-xl border border-white/10 mx-auto ${getAspectRatioClass(true)}`}>
                <video key={videoSrc || 'edit-mobile'} ref={videoRef} muted={isMuted} onTimeUpdate={handleTimeUpdate} onClick={togglePlay} className="w-full h-full object-cover" playsInline preload="auto">
                  <source src={videoSrc ? `${videoSrc}#t=0.001` : undefined} type={file?.type || 'video/mp4'} />
                </video>
                {!isPlaying && (
                  <button type="button" onClick={togglePlay} className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform">
                    <Play className="w-7 h-7 fill-current ml-1" />
                  </button>
                )}
                {/* Duration badge on video */}
                <div className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-sm border border-white/15 text-[10px] font-black text-white">
                  {fmtTime(currentTime)} / {fmtTime(endTime - startTime)}
                </div>
              </div>

              {/* Right side tool buttons */}
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-3">
                <button type="button" onClick={() => setIsMuted(!isMuted)} className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white active:scale-90 transition-all">
                  {isMuted ? <VolumeX className="w-4.5 h-4.5 text-red-400" /> : <Volume2 className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Bottom Edit Panel */}
            <div className="flex-shrink-0 bg-card border-t border-border rounded-t-3xl overflow-hidden">
              {/* Tab Bar */}
              <div className="flex border-b border-border">
                {[
                  { key: 'trim' as const, label: 'Kes', icon: Scissors },
                  { key: 'cover' as const, label: 'Kapak', icon: ImageIcon },
                  { key: 'sound' as const, label: 'Ses', icon: Volume2 },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setMobileEditTab(tab.key)}
                    className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
                      mobileEditTab === tab.key ? 'text-erciyes-red border-b-2 border-erciyes-red' : 'text-muted-foreground'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="px-4 py-3">
                {/* Trim Tab */}
                {mobileEditTab === 'trim' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-muted-foreground">Kırpma Aralığı</span>
                      <span className={`text-[11px] font-black px-2 py-0.5 rounded-md ${isSpotValidLength ? 'bg-erciyes-red/10 text-erciyes-red border border-erciyes-red/30' : 'bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/30'}`}>
                        {currentDuration} sn
                      </span>
                    </div>

                    {videoType === 'spot' && !isSpotValidLength && (
                      <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
                        ⚠️ 10-30 saniye arası olmalıdır
                      </p>
                    )}

                    {/* Filmstrip timeline */}
                    <div className="relative">
                      <div className="flex gap-0.5 rounded-xl overflow-hidden">
                        {thumbnails.map((t, idx) => (
                          <div key={idx} className="flex-1 aspect-[3/2] relative">
                            <img src={t.dataUrl} alt="" className="w-full h-full object-cover" />
                          </div>
                        ))}
                        {/* Trim overlay */}
                        <div className="absolute inset-0 flex pointer-events-none">
                          <div className="bg-black/60" style={{ width: `${(startTime / rawDuration) * 100}%` }} />
                          <div className="border-2 border-erciyes-red rounded-lg flex-shrink-0" style={{ width: `${((endTime - startTime) / rawDuration) * 100}%` }} />
                          <div className="bg-black/60 flex-1" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <span className="text-[10px] text-muted-foreground font-semibold">Başlangıç: {fmtTime(startTime)}</span>
                        <input type="range" min={minStartTime} max={maxStartTime} step={0.5} value={startTime}
                          onChange={(e) => { const v = parseFloat(e.target.value); setStartTime(v); if (videoRef.current) videoRef.current.currentTime = v; }}
                          className="w-full accent-erciyes-red h-1"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-muted-foreground font-semibold">Bitiş: {fmtTime(endTime)}</span>
                        <input type="range" min={minEndTime} max={maxEndTime} step={0.5} value={endTime}
                          onChange={(e) => { const v = parseFloat(e.target.value); setEndTime(v); if (videoRef.current) videoRef.current.currentTime = v; }}
                          className="w-full accent-erciyes-red h-1"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Cover Tab */}
                {mobileEditTab === 'cover' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-muted-foreground">Kapak Fotoğrafı Seç</span>
                      <button type="button" onClick={() => customCoverInputRef.current?.click()} className="text-[10px] font-bold text-erciyes-red active:underline">
                        📷 Galeriden
                      </button>
                    </div>

                    {customCoverUrl ? (
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-erciyes-red/50">
                        <Image src={customCoverUrl} alt="Kapak" fill className="object-cover" />
                        <button type="button" onClick={() => { setCustomCoverFile(null); setCustomCoverUrl(null); }} className="absolute top-2 right-2 p-1 rounded-full bg-black/80 text-white">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-1.5">
                        {thumbnails.map((t, idx) => (
                          <div
                            key={idx}
                            onClick={() => { setSelectedCoverTime(t.time); if (videoRef.current) videoRef.current.currentTime = t.time; }}
                            className={`relative aspect-[3/4] rounded-lg overflow-hidden cursor-pointer border-2 transition-all active:scale-95 ${
                              Math.abs(selectedCoverTime - t.time) < 1 ? 'border-erciyes-red shadow-md' : 'border-transparent opacity-60'
                            }`}
                          >
                            <img src={t.dataUrl} alt="" className="w-full h-full object-cover" />
                            {Math.abs(selectedCoverTime - t.time) < 1 && (
                              <div className="absolute inset-0 bg-erciyes-red/10 flex items-center justify-center">
                                <Check className="w-5 h-5 text-erciyes-red" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Sound Tab */}
                {mobileEditTab === 'sound' && (
                  <div className="space-y-4 py-2">
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary border border-border">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isMuted ? 'bg-red-500/10 border border-red-500/20' : 'bg-erciyes-red/10 border border-erciyes-red/20'}`}>
                          {isMuted ? <VolumeX className="w-5 h-5 text-red-500" /> : <Volume2 className="w-5 h-5 text-erciyes-red" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">{isMuted ? 'Ses Kapalı' : 'Ses Açık'}</p>
                          <p className="text-[10px] text-muted-foreground">Orijinal video sesi</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => setIsMuted(!isMuted)} className={`w-12 h-7 rounded-full p-1 transition-colors ${!isMuted ? 'bg-erciyes-red' : 'bg-muted-foreground/30'}`}>
                        <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${!isMuted ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── MOBILE STEP 3: DETAILS ── */}
        {step === 'details' && videoSrc && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <div className="px-4 pt-4 pb-28 space-y-4">

                {/* Video Preview Card */}
                <div className="flex justify-center">
                  <div className="relative aspect-[9/16] w-[140px] rounded-2xl overflow-hidden border border-white/15 shadow-xl bg-black">
                    <video key={videoSrc || 'details-mobile'} muted className="w-full h-full object-cover" playsInline preload="auto">
                      <source src={videoSrc ? `${videoSrc}#t=0.001` : undefined} type={file?.type || 'video/mp4'} />
                    </video>
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                      <p className="text-[9px] font-bold text-white text-center">{fmtTime(currentDuration)} • {aspectRatio}</p>
                    </div>
                  </div>
                </div>

                {/* User Profile */}
                <div className="flex items-center gap-2.5 pt-1">
                  <div className="w-8 h-8 rounded-full bg-erciyes-red/20 border border-erciyes-red/40 flex items-center justify-center font-bold text-erciyes-red text-[10px] overflow-hidden">
                    {dbUser?.avatar_url ? (
                      <Image src={dbUser.avatar_url} alt="" width={32} height={32} className="object-cover" />
                    ) : (
                      (dbUser?.display_name || 'U').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="font-extrabold text-[11px] text-foreground">{dbUser?.display_name || 'Kullanıcı'}</p>
                    <p className="text-[9px] text-muted-foreground">@{dbUser?.username || 'kampuslu'}</p>
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Başlık *</label>
                  <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Video başlığını yaz..." className="w-full bg-secondary border border-border rounded-xl px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-erciyes-red transition-all" />
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-muted-foreground">
                    <label>Açıklama</label>
                    <span className="font-normal">{description.length}/2.200</span>
                  </div>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value.slice(0, 2200))} placeholder="Açıklama ekleyin..." className="w-full bg-secondary border border-border rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-erciyes-red transition-all min-h-[75px] resize-none" />
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Kategori</label>
                  <select value={category} onChange={(e: any) => setCategory(e.target.value)} className="w-full bg-secondary border border-border rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:border-erciyes-red transition-all">
                    <option value="kampus_yasami">🏫 Kampüs Yaşamı</option>
                    <option value="proje_sunumu">🚀 Proje Sunumu</option>
                    <option value="notlar_dersler">📚 Notlar & Dersler</option>
                    <option value="etkinlik">🎉 Etkinlikler</option>
                    <option value="diger">✨ Diğer</option>
                  </select>
                </div>

                {/* Location */}
                <button type="button" onClick={() => setShowLocationInput(!showLocationInput)} className="w-full flex items-center justify-between py-3 border-t border-border text-xs font-semibold text-foreground">
                  <span className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-erciyes-red" /> Konum ekle
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showLocationInput ? 'rotate-180' : ''}`} />
                </button>
                {showLocationInput && (
                  <input type="text" value={locationTag} onChange={(e) => setLocationTag(e.target.value)} placeholder="Üniversite, şehir..." className="w-full bg-secondary border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-erciyes-red animate-in slide-in-from-top-2" />
                )}

                {/* Collaborators */}
                <button type="button" onClick={() => setShowCollabInput(!showCollabInput)} className="w-full flex items-center justify-between py-3 border-t border-border text-xs font-semibold text-foreground">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-500" /> Kişileri etiketle
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showCollabInput ? 'rotate-180' : ''}`} />
                </button>
                {showCollabInput && (
                  <input type="text" value={collaboratorsTag} onChange={(e) => setCollaboratorsTag(e.target.value)} placeholder="@kullanıcı" className="w-full bg-secondary border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-erciyes-red animate-in slide-in-from-top-2" />
                )}

                {/* AI Safety */}
                {isScanning ? (
                  <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[11px] text-purple-600 dark:text-purple-300 flex items-center gap-2 animate-pulse">
                    <Sparkles className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <span className="font-bold">AI Tarama... {scanProgress.scanned}/{scanProgress.total}</span>
                  </div>
                ) : scanResult && scanResult.isSafe ? (
                  <div className="p-2 rounded-xl bg-erciyes-red/10 border border-erciyes-red/30 text-[11px] text-erciyes-red flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>İçerik güvenli ✓</span>
                  </div>
                ) : null}

                {/* Upload Progress */}
                {isUploading && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] text-muted-foreground font-bold">
                      <span>Yükleniyor...</span>
                      <span>%{uploadProgress}</span>
                    </div>
                    <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-600 via-erciyes-red to-orange-500 h-full transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Bottom Action Bar */}
            <div className="flex-shrink-0 px-4 py-3 bg-card/95 backdrop-blur-xl border-t border-border flex items-center gap-3 safe-area-bottom">
              <button
                type="button"
                onClick={() => { onClose(); }}
                className="flex-1 py-3 rounded-xl bg-secondary border border-border text-xs font-bold text-foreground active:scale-95 transition-all flex items-center justify-center gap-1.5"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={!file || !title.trim() || isUploading || isScanning || (scanResult !== null && !scanResult.isSafe)}
                className="flex-[2] py-3 rounded-xl bg-gradient-to-r from-blue-600 via-erciyes-red to-orange-500 text-white font-black text-sm active:scale-95 disabled:opacity-40 transition-all shadow-lg shadow-erciyes-red/20 flex items-center justify-center gap-1.5"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Yükleniyor...
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Paylaş
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
