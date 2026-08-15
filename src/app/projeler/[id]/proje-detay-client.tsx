'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/app/providers';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { useRouter } from 'next/navigation';
import { useModals } from '@/context/modal-context';
import { uploadFileToServer } from '@/lib/upload-helper';

import {
  Heart, MessageSquare, Eye, ChevronLeft, ChevronRight, Send, Trash2, Calendar, Loader2, ArrowLeft, Check,
  Github, Globe, Layers, CheckCircle2, Clock, Play, FileCode, Users, Plus, X, Sparkles, MessageCircle,
  Edit3, UserPlus, UserMinus, Search, ExternalLink, Settings, ShieldCheck, Tag, Video, Pin,
  Paperclip, FileText, Download, Briefcase, Target, Percent, Pencil, UploadCloud, Image as ImageIcon, Flag
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProjeWithAuthor, ProjeUpdateWithAuthor, Kullanici, ProjeStatus, ProjeDocument } from '@/types';
import type { KampüsSpotVideo } from '@/types/video';
import { MainFeedVideoCard } from '@/components/video/main-feed-video-card';
import { HLSPlayer } from '@/components/video/hls-player';
import MentionTextarea from '@/components/shared/mention-textarea';
import PostCreateForm from '@/components/shared/post-create-form';

interface ProjectDetail extends ProjeWithAuthor {
  updates: ProjeUpdateWithAuthor[];
  contributor_profiles: Pick<Kullanici, 'id' | 'username' | 'display_name' | 'avatar_url' | 'role' | 'faculty'>[];
}

interface UserSearchResult {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  role: string;
  fakulte: string | null;
}

function ProjeUpdateCard({
  update,
  isAuthenticated,
  canFeature,
  onLike,
  onCommentSubmit,
  onFeatureToggle,
}: {
  update: ProjeUpdateWithAuthor;
  isAuthenticated: boolean;
  canFeature?: boolean;
  onLike: (id: string) => void;
  onCommentSubmit: (id: string, content: string) => Promise<boolean>;
  onFeatureToggle?: (id: string) => void;
}) {
  const { dbUser } = useAuth();
  const { openReportModal } = useModals();
  const [expanded, setExpanded] = useState(false);
  const [showFullContent, setShowFullContent] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmitting(true);
    const success = await onCommentSubmit(update.id, commentText.trim());
    setSubmitting(false);
    if (success) {
      setCommentText('');
    }
  };

  const authorName = update.author?.display_name ?? update.author?.username ?? 'Geliştirici';
  const isLongContent = update.content && update.content.length > 280;
  const displayContent = isLongContent && !showFullContent ? update.content.slice(0, 280) + '...' : update.content;

  return (
    <div className={cn(
      "bg-card border rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 hover:border-border/80 transition-all relative",
      update.is_featured ? "border-amber-500/40 bg-amber-500/[0.02]" : "border-border"
    )}>
      {/* Sabitlendi (Instagram-style Pinned) Rozeti */}
      {update.is_featured && (
        <div className="absolute top-4 right-4 flex items-center gap-1 text-[10px] font-extrabold text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20 shadow-2xs">
          <Pin className="w-3 h-3 fill-current rotate-45" />
          <span>Sabitlendi</span>
        </div>
      )}

      {/* Kart Üst Bilgisi */}
      <div className="flex items-center justify-between pr-28">
        <div className="flex items-center gap-3">
          {update.author?.avatar_url ? (
            <div className="relative w-9 h-9 rounded-full overflow-hidden border border-border/80 shadow-2xs flex-shrink-0">
              <Image src={update.author.avatar_url} alt={authorName} fill sizes="36px" className="object-cover" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-xs flex-shrink-0 border border-border">
              {authorName.slice(0, 2)}
            </div>
          )}
          <div>
            <p className="font-bold text-xs sm:text-sm text-foreground">@{update.author?.username || 'user'}</p>
            <p className="text-[10px] text-muted-foreground font-medium">
              {new Date(update.created_at).toLocaleDateString('tr-TR')} • {new Date(update.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>
      </div>

      {/* Kart İçerik */}
      <div className="space-y-1.5">
        <h4 className="font-bold text-sm sm:text-base text-foreground flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          {update.title}
        </h4>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
          {displayContent}
        </p>
        {isLongContent && (
          <button
            type="button"
            onClick={() => setShowFullContent(!showFullContent)}
            className="text-xs font-extrabold text-brand-primary hover:underline mt-1 inline-flex items-center gap-0.5 cursor-pointer"
          >
            {showFullContent ? 'Daha az göster' : 'Devamını oku'}
          </button>
        )}
      </div>

      {/* Kart Görselleri */}
      {update.image_urls && update.image_urls.length > 0 && (
        <div className={cn(
          "grid gap-2 rounded-xl overflow-hidden bg-secondary/10 border border-border/40",
          update.image_urls.length === 1 ? "grid-cols-1" : "grid-cols-2"
        )}>
          {update.image_urls.map((url, idx) => (
            <div key={idx} className="relative aspect-video w-full bg-black/5">
              <Image src={url} alt={`${update.title} görsel ${idx + 1}`} fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover" />
            </div>
          ))}
        </div>
      )}

      {/* Kart Butonları */}
      <div className="border-t border-border/50 pt-3 flex items-center justify-between text-muted-foreground">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onLike(update.id)}
            className={cn(
              "flex items-center gap-1.5 text-xs font-semibold hover:text-destructive transition-colors py-1 px-2 rounded-lg hover:bg-secondary/40",
              update.liked_by_me && "text-destructive font-bold"
            )}
          >
            <Heart className={cn("w-3.5 h-3.5", update.liked_by_me && "fill-current text-destructive")} />
            <span>{update.likes_count} Beğeni</span>
          </button>

          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1.5 text-xs font-semibold hover:text-foreground transition-colors py-1 px-2 rounded-lg hover:bg-secondary/40"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{update.comments?.length || 0} Yorum</span>
          </button>
        </div>

        {canFeature && onFeatureToggle && (
          <button
            onClick={() => onFeatureToggle(update.id)}
            className={cn(
              "flex items-center gap-1 text-[11px] font-semibold transition-all px-2.5 py-1 rounded-lg border shadow-2xs cursor-pointer",
              update.is_featured
                ? "bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/20"
                : "bg-secondary/40 text-muted-foreground border-border/60 hover:text-foreground hover:bg-secondary"
            )}
            title={update.is_featured ? "Sabitlemeyi kaldır" : "Üste tuttur (Sabitle)"}
          >
            <Pin className={cn("w-3 h-3", update.is_featured && "fill-current rotate-45")} />
            <span>{update.is_featured ? 'Sabitlendi 📌' : 'Üste Tuttur'}</span>
          </button>
        )}
      </div>

      {/* Yorumlar Bölümü */}
      {expanded && (
        <div className="border-t border-border/40 pt-4 space-y-4">
          <div className="space-y-3">
            {update.comments && update.comments.length > 0 ? (
              update.comments.map((comment) => {
                const commAuthor = comment.author?.display_name ?? comment.author?.username ?? 'Geliştirici';
                return (
                  <div key={comment.id} className="flex gap-2.5 items-start text-xs">
                    {comment.author?.avatar_url ? (
                      <div className="relative w-6 h-6 rounded-full overflow-hidden flex-shrink-0 border border-border">
                        <Image src={comment.author.avatar_url} alt={commAuthor} fill sizes="24px" className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-[8px] flex-shrink-0">
                        {commAuthor.slice(0, 2)}
                      </div>
                    )}
                    <div className="bg-secondary/35 rounded-xl p-2.5 flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-0.5">
                        <span className="font-bold text-foreground">@{comment.author?.username}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] text-muted-foreground">
                            {new Date(comment.created_at).toLocaleDateString('tr-TR')}
                          </span>
                          {dbUser?.id !== comment.author_id && dbUser && (
                            <button
                              type="button"
                              onClick={() => openReportModal('comment', comment.id)}
                              className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-colors"
                              title="Şikayet Et"
                            >
                              <Flag className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-muted-foreground leading-normal break-words">{comment.content}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-[10px] text-muted-foreground text-center py-2">Henüz yorum yapılmamış.</p>
            )}
          </div>

          {isAuthenticated ? (
            <form onSubmit={handleSubmit} className="flex gap-2 items-center pt-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Bir yanıt yazın..."
                className="flex-1 px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
              />
              <button
                type="submit"
                disabled={submitting || !commentText.trim()}
                className="p-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 transition-colors flex-shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="text-center py-1.5 bg-secondary/15 rounded-xl border border-border/50">
              <span className="text-[10px] text-muted-foreground">Yorum yazmak için giriş yapın.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProjeDetayClient({ params }: { params: { id: string } }) {
  const projectId = params.id;
  const router = useRouter();
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const { t } = useTranslation();
  const { showConfirm, showAlert } = useModals();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'zaman-tuneli' | 'ayrintilar' | 'uyeler'>('zaman-tuneli');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [projectSpotVideos, setProjectSpotVideos] = useState<KampüsSpotVideo[]>([]);

  // Arka Plan Görseli Yükleme Eyaleti
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  // Kapak Resmi Yükleme Eyaleti (Edit Modal içi)
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  // Yeni Güncelleme Paylaşım Eyaletleri & Modalları
  const [isCreateUpdateModalOpen, setIsCreateUpdateModalOpen] = useState(false);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const [newUpdateTitle, setNewUpdateTitle] = useState('');
  const [newUpdateContent, setNewUpdateContent] = useState('');
  const [newUpdateImages, setNewUpdateImages] = useState<string[]>([]);
  const [updateImageUploading, setUpdateImageUploading] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Düzenleme Modalı Eyaletleri
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<ProjeStatus>('in_progress');
  const [editFakulte, setEditFakulte] = useState('');
  const [editCoverImageUrl, setEditCoverImageUrl] = useState('');
  const [editBannerImageUrl, setEditBannerImageUrl] = useState('');
  const [editGithubUrl, setEditGithubUrl] = useState('');
  const [editFigmaUrl, setEditFigmaUrl] = useState('');
  const [editDemoUrl, setEditDemoUrl] = useState('');
  const [editPresentationUrl, setEditPresentationUrl] = useState('');
  const [editProgressPercentage, setEditProgressPercentage] = useState(50);
  const [editTargetGoalsInput, setEditTargetGoalsInput] = useState('');
  const [editTechStackInput, setEditTechStackInput] = useState('');
  const [editTagsInput, setEditTagsInput] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Doküman Yükleme Modalı
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState<'pdf' | 'word' | 'presentation' | 'other'>('pdf');
  const [docUrl, setDocUrl] = useState('');
  const [docUploading, setDocUploading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  // Takım Arkadaşı İlanı Modalı
  const [isRecruitmentModalOpen, setIsRecruitmentModalOpen] = useState(false);
  const [recruitmentPosition, setRecruitmentPosition] = useState('');
  const [recruitmentRequirements, setRecruitmentRequirements] = useState('');
  const [recruitmentContact, setRecruitmentContact] = useState('');
  const [recruitmentSubmitting, setRecruitmentSubmitting] = useState(false);
  const [recruitmentError, setRecruitmentError] = useState<string | null>(null);

  // Durum Paylaşma Modalı
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [statusTagsInput, setStatusTagsInput] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Yöneticilik Devretme Modalı
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [selectedNewManagerId, setSelectedNewManagerId] = useState('');
  const [handoverSubmitting, setHandoverSubmitting] = useState(false);
  const [pendingHandover, setPendingHandover] = useState<any | null>(null);
  const [cancelHandoverLoading, setCancelHandoverLoading] = useState(false);

  // Arka Plan Kaymasını Önleme (Modal Açıldığında Body Scroll Lock)
  const isAnyModalOpen = isEditModalOpen || isTimelineModalOpen || isCreateUpdateModalOpen || isStatusModalOpen || isRecruitmentModalOpen || isDocModalOpen || isHandoverModalOpen;

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isAnyModalOpen]);

  const fetchPendingHandover = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/handover`);
      if (res.ok) {
        const data = await res.json();
        setPendingHandover(data.request || null);
      }
    } catch (err) {
      console.error('Pending handover fetch error:', err);
    }
  };

  // Üye Arama Eyaletleri
  const [userQuery, setUserQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [memberActionLoading, setMemberActionLoading] = useState(false);

  // Davet Durumu Eyaletleri
  const [pendingInvitation, setPendingInvitation] = useState<any | null>(null);
  const [respondingInvitation, setRespondingInvitation] = useState(false);

  const fetchPendingInvitation = async () => {
    if (!firebaseUser) return;
    try {
      const res = await fetch(`/api/contributor-invitations?targetType=project&targetId=${projectId}`, {
        headers: { Authorization: `Bearer ${firebaseUser.idToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        const pending = (data || []).find((i: any) => i.status === 'pending');
        setPendingInvitation(pending || null);
      }
    } catch (err) {
      console.error('Fetch pending invitation error:', err);
    }
  };

  const handleRespondInvitation = async (action: 'accept' | 'decline') => {
    if (!firebaseUser || !pendingInvitation) return;
    setRespondingInvitation(true);
    try {
      const res = await fetch(`/api/contributor-invitations/${pendingInvitation.id}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        setPendingInvitation(null);
        await fetchProjectDetail();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRespondingInvitation(false);
    }
  };

  const fetchProjectDetail = async () => {
    try {
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        headers['Authorization'] = `Bearer ${firebaseUser.idToken}`;
      }
      const res = await fetch(`/api/projects/${projectId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setProject(data);
      } else {
        router.push('/projeler');
      }

      // Fetch project spot videos
      try {
        const vRes = await fetch(`/api/video?projectId=${projectId}`);
        if (vRes.ok) {
          const vData = await vRes.json();
          setProjectSpotVideos(vData.videos || []);
        }
      } catch (err) {
        console.error('Project videos fetch error:', err);
      }
    } catch (e) {
      console.error(e);
      router.push('/projeler');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetail();
    fetchPendingHandover();
    fetchPendingInvitation();
  }, [projectId, firebaseUser]);

  // Kullanıcı Arama
  useEffect(() => {
    if (!userQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(userQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.users || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [userQuery]);

  // Sadece proje yöneticisi düzenleme yapabilir
  const isOwner = Boolean(dbUser && project && dbUser.id === project.author_id);
  const isContributor = Boolean(project?.contributors && project.contributors.includes(dbUser?.id || ''));
  const canEditProject = isOwner; // Sadece proje yöneticisi görebilsin ve düzenleyebilsin! Editör göremesin!
  const canPostUpdate = isOwner || isContributor;

  // Doğrudan Arka Plan Resmini Yükleme (Header Pencil Butonundan)
  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {

    const file = e.target.files?.[0];
    if (!file || !firebaseUser || !project || !isOwner) return;

    if (file.size > 10 * 1024 * 1024) {
      showAlert('Hata', 'Görsel boyutu 10MB\'dan küçük olmalıdır.');
      return;
    }

    setIsUploadingBanner(true);
    try {
      const url = await uploadFileToServer(file, firebaseUser.idToken, 'projects');
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          title: project.title,
          description: project.description,
          bannerImageUrl: url,
        }),
      });

      if (res.ok) {
        await fetchProjectDetail();
        showAlert('Başarılı', 'Arka plan resmi güncellendi.');
      }
    } catch (err: any) {
      console.error(err);
      showAlert('Hata', 'Arka plan resmi yüklenemedi.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  // Modal içinden kapak / arka plan resmi yükleme
  const handleModalImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'cover' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;

    if (file.size > 10 * 1024 * 1024) {
      setEditError('Görsel boyutu 10MB\'dan küçük olmalıdır.');
      return;
    }

    if (target === 'cover') setIsUploadingCover(true);
    else setIsUploadingBanner(true);

    try {
      const folderType = target === 'cover' ? 'covers' : 'projects';
      const url = await uploadFileToServer(file, firebaseUser.idToken, folderType);
      if (target === 'cover') setEditCoverImageUrl(url);
    } finally {
      if (target === 'cover') setIsUploadingCover(false);
      else setIsUploadingBanner(false);
    }
  };
  const [isDeletingProject, setIsDeletingProject] = useState(false);


  // Zaman Akışı & Hedefler Modalı Açma
  const openTimelineModal = () => {
    if (!project || !isOwner) return;
    setEditProgressPercentage(project.progress_percentage ?? 50);
    setEditTargetGoalsInput((project.target_goals || []).join('\n'));
    setEditError(null);
    setIsTimelineModalOpen(true);
  };

  // Düzenleme Modalı Açma
  const openEditModal = () => {
    if (!project || !isOwner) return;
    setEditTitle(project.title || '');
    setEditDescription(project.description || '');
    setEditStatus((project.status as ProjeStatus) || 'in_progress');
    setEditFakulte(project.faculty || '');
    setEditCoverImageUrl(project.cover_image_url || '');
    setEditBannerImageUrl(project.banner_image_url || '');
    setEditGithubUrl(project.github_url || '');
    setEditFigmaUrl(project.figma_url || '');
    setEditDemoUrl(project.demo_url || '');
    setEditPresentationUrl(project.presentation_url || '');
    setEditProgressPercentage(project.progress_percentage ?? 50);
    setEditTargetGoalsInput((project.target_goals || []).join('\n'));
    setEditTechStackInput((project.tech_stack || []).join(', '));
    setEditTagsInput((project.tags || []).join(', '));
    setEditError(null);
    setIsEditModalOpen(true);
  };

  // Düzenleme Formu Gönderme
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !project || !isOwner) return;
    setEditSaving(true);
    setEditError(null);

    const techStackArray = editTechStackInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const tagsArray = editTagsInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter((t) => t.length > 0);

    const targetGoalsArray = editTargetGoalsInput
      .split('\n')
      .map((g) => g.trim())
      .filter((g) => g.length > 0);

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim(),
          status: editStatus,
          fakulte: editFakulte.trim(),
          coverImageUrl: editCoverImageUrl.trim(),
          bannerImageUrl: editBannerImageUrl.trim(),
          githubUrl: editGithubUrl.trim(),
          figmaUrl: editFigmaUrl.trim(),
          demoUrl: editDemoUrl.trim(),
          presentationUrl: editPresentationUrl.trim(),
          progressPercentage: Number(editProgressPercentage),
          targetGoals: targetGoalsArray,
          techStack: techStackArray,
          tags: tagsArray,
        }),
      });

      if (res.ok) {
        setIsEditModalOpen(false);
        await fetchProjectDetail();
        showAlert('Başarılı', 'Proje detayları güncellendi.');
      } else {
        const data = await res.json();
        setEditError(data.error || 'Güncelleme hatası oluştu.');
      }
    } catch (err) {
      setEditError('Bağlantı hatası.');
    } finally {
      setEditSaving(false);
    }
  };

  // Doküman Yükleme İçi Dosya Seçimi
  const handleDocFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {

    const files = e.target.files;
    if (!files || files.length === 0 || !firebaseUser) return;

    const file = files[0];
    if (file.size > 20 * 1024 * 1024) {
      setDocError('Dosya boyutu 20MB\'dan küçük olmalıdır.');
      return;
    }

    setDocUploading(true);
    setDocError(null);

    if (!docName.trim()) {
      setDocName(file.name);
    }

    // Dosya türüne göre type belirle
    if (file.name.endsWith('.pdf')) setDocType('pdf');
    else if (file.name.endsWith('.doc') || file.name.endsWith('.docx')) setDocType('word');
    else if (file.name.endsWith('.ppt') || file.name.endsWith('.pptx')) setDocType('presentation');

    try {
      const downloadUrl = await uploadFileToServer(file, firebaseUser.idToken, 'projects');
      setDocUrl(downloadUrl);
    } catch (error: any) {
      console.error('Doküman yüklenirken hata:', error);
      setDocError('Dosya yüklenemedi: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setDocUploading(false);
    }
  };


  // Doküman Kaydetme
  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !project || !docUrl.trim()) return;

    const newDoc: ProjeDocument = {
      id: `doc_${Date.now()}`,
      name: docName.trim() || 'Doküman',
      url: docUrl.trim(),
      file_type: docType,
      uploaded_at: new Date().toISOString(),
    };

    const existingDocs = project.document_files || [];
    const updatedDocs = [...existingDocs, newDoc];

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          title: project.title,
          description: project.description,
          documentFiles: updatedDocs,
        }),
      });

      if (res.ok) {
        setIsDocModalOpen(false);
        setDocName('');
        setDocUrl('');
        await fetchProjectDetail();
        showAlert('Başarılı', 'Doküman eklendi.');
      } else {
        const data = await res.json();
        setDocError(data.error || 'Doküman eklenemedi.');
      }
    } catch (err) {
      setDocError('Bağlantı hatası.');
    }
  };

  // Doküman Silme
  const handleDeleteDoc = async (docId: string) => {
    if (!firebaseUser || !project) return;
    const updatedDocs = (project.document_files || []).filter((d) => d.id !== docId);

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          title: project.title,
          description: project.description,
          documentFiles: updatedDocs,
        }),
      });

      if (res.ok) {
        await fetchProjectDetail();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Ekip Arkadaşı İlanı Vermek
  const handleRecruitmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !project) return;
    setRecruitmentSubmitting(true);
    setRecruitmentError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}/recruitment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          position: recruitmentPosition.trim(),
          requirements: recruitmentRequirements.trim(),
          contactInfo: recruitmentContact.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setIsRecruitmentModalOpen(false);
        setRecruitmentPosition('');
        setRecruitmentRequirements('');
        setRecruitmentContact('');
        showAlert('Harika!', data.message || 'İlanınız anasayfada yayınlandı.');
      } else {
        const data = await res.json();
        setRecruitmentError(data.error || 'İlan yayınlanamadı.');
      }
    } catch (err) {
      setRecruitmentError('Bağlantı hatası.');
    } finally {
      setRecruitmentSubmitting(false);
    }
  };

  // Durum Güncellemesi Paylaşma
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !project || !statusText.trim()) return;
    setStatusSubmitting(true);
    setStatusError(null);

    const tagsFormatted = statusTagsInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean)
      .map((t) => `#${t}`)
      .join(' ');

    const fullContent = statusText.trim() + (tagsFormatted ? `\n\n${tagsFormatted}` : '');
    const titleText = statusText.trim().length > 40 ? statusText.trim().slice(0, 40) + '...' : statusText.trim();

    try {
      const res = await fetch(`/api/projects/${projectId}/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          title: titleText,
          content: fullContent,
          imageUrls: [],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const newUpdate = data.update;
        setProject((prev) =>
          prev
            ? {
                ...prev,
                updates: [newUpdate, ...(prev.updates || [])],
              }
            : null
        );
        showAlert('Başarılı!', 'Durum güncellemeniz zaman akışında paylaşıldı.');
        setIsStatusModalOpen(false);
        setStatusText('');
        setStatusTagsInput('');
      } else {
        const data = await res.json();
        setStatusError(data.error || 'Durum paylaşılamadı.');
      }
    } catch (err: any) {
      console.error('Status post error:', err);
      setStatusError('Sunucu hatası: ' + (err?.message || 'Bağlantı kurulamadı'));
    } finally {
      setStatusSubmitting(false);
    }
  };

  // Yöneticilik Devre İsteği Gönderme
  const handleHandoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !selectedNewManagerId || !isOwner) return;

    setHandoverSubmitting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/handover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ newManagerId: selectedNewManagerId }),
      });

      if (res.ok) {
        const data = await res.json();
        setIsHandoverModalOpen(false);
        setSelectedNewManagerId('');
        await fetchPendingHandover();
        showAlert('Devir İsteği Gönderildi', data.message);
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Devir isteği gönderilemedi.');
      }
    } catch (err) {
      showAlert('Hata', 'Bağlantı hatası.');
    } finally {
      setHandoverSubmitting(false);
    }
  };

  // Devir İsteğini İptal Etme
  const handleCancelHandover = async () => {
    if (!firebaseUser || !pendingHandover) return;
    setCancelHandoverLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/handover`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ requestId: pendingHandover.id, action: 'cancel' }),
      });

      if (res.ok) {
        const data = await res.json();
        setPendingHandover(null);
        showAlert('İptal Edildi', data.message);
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Devir isteği iptal edilemedi.');
      }
    } catch (err) {
      showAlert('Hata', 'Bağlantı hatası.');
    } finally {
      setCancelHandoverLoading(false);
    }
  };

  // Gönderiyi Öne Çıkar / Kaldır (Pin)
  const handleFeatureToggle = async (updateId: string) => {
    if (!firebaseUser) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/updates/${updateId}/feature`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setProject((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            updates: prev.updates.map((u) =>
              u.id === updateId ? { ...u, is_featured: data.is_featured } : u
            ),
          };
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Ekip Üyesi Ekleme / Çıkarma
  const handleToggleContributor = async (targetUserId: string, action: 'add' | 'remove') => {
    if (!firebaseUser || !project || !isOwner) return;
    setMemberActionLoading(true);

    const currentContributors = project.contributors || [];
    let updatedContributors: string[];

    if (action === 'add') {
      if (currentContributors.includes(targetUserId)) {
        setMemberActionLoading(false);
        return;
      }
      updatedContributors = [...currentContributors, targetUserId];
    } else {
      updatedContributors = currentContributors.filter((id) => id !== targetUserId);
    }

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({
          title: project.title,
          description: project.description,
          contributors: updatedContributors,
        }),
      });

      if (res.ok) {
        setUserQuery('');
        setSearchResults([]);
        await fetchProjectDetail();
        showAlert('Başarılı', action === 'add' ? 'Ekip üyesi eklendi.' : 'Ekip üyesi çıkarıldı.');
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'İşlem gerçekleştirilemedi.');
      }
    } catch (err) {
      showAlert('Hata', 'Bağlantı hatası.');
    } finally {
      setMemberActionLoading(false);
    }
  };

  // Proje Beğenme
  const handleLike = async () => {
    if (!isAuthenticated || !firebaseUser || !project) {
      window.location.href = '/giris-yap';
      return;
    }

    try {
      const res = await fetch(`/api/projects/${projectId}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setProject((prev) =>
          prev
            ? {
                ...prev,
                liked_by_me: data.liked,
                likes_count: data.likes_count,
              }
            : null
        );

        window.dispatchEvent(
          new CustomEvent('post-updated', {
            detail: {
              id: projectId,
              likes_count: data.likes_count,
              liked_by_me: data.liked,
            },
          })
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Yeni Güncelleme Yayınlama
  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateError(null);

    if (!newUpdateTitle.trim() || !newUpdateContent.trim()) {
      setUpdateError('Başlık ve güncelleme içeriği zorunludur.');
      return;
    }

    try {
      const res = await fetch(`/api/projects/${projectId}/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser!.idToken}`,
        },
        body: JSON.stringify({
          title: newUpdateTitle.trim(),
          content: newUpdateContent.trim(),
          imageUrls: newUpdateImages,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setProject((prev) =>
          prev
            ? {
                ...prev,
                updates: [data.update, ...prev.updates],
              }
            : null
        );
        setNewUpdateTitle('');
        setNewUpdateContent('');
        setNewUpdateImages([]);
      } else {
        const data = await res.json();
        setUpdateError(data.error || 'Güncelleme paylaşılamadı.');
      }
    } catch (err) {
      setUpdateError('Bağlantı hatası.');
    }
  };

  // Güncelleme resmi yükleme
  const handleUpdateImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {

    const files = e.target.files;
    if (!files || files.length === 0 || !firebaseUser) return;

    const file = files[0];
    if (file.size > 5 * 1024 * 1024) {
      setUpdateError('Dosya boyutu 5MB\'dan küçük olmalıdır.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setUpdateError('Lütfen geçerli bir resim dosyası seçin.');
      return;
    }

    setUpdateImageUploading(true);
    setUpdateError(null);

    try {
      const downloadUrl = await uploadFileToServer(file, firebaseUser.idToken, 'projects');
      setNewUpdateImages((prev) => [...prev, downloadUrl]);
    } catch (error: any) {
      console.error('Güncelleme görseli yüklenirken hata:', error);
      setUpdateError('Görsel yüklenemedi: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setUpdateImageUploading(false);
    }
  };


  // Timeline Beğeni
  const handleUpdateLike = async (updateId: string) => {
    if (!isAuthenticated || !firebaseUser) {
      window.location.href = '/giris-yap';
      return;
    }

    try {
      const res = await fetch(`/api/projects/${projectId}/updates/${updateId}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setProject((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            updates: prev.updates.map((u) =>
              u.id === updateId
                ? {
                    ...u,
                    liked_by_me: data.liked,
                    likes_count: data.likes_count,
                  }
                : u
            ),
          };
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Timeline Yorum
  const handleUpdateCommentSubmit = async (updateId: string, content: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/updates/${updateId}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser!.idToken}`,
        },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        const data = await res.json();
        setProject((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            updates: prev.updates.map((u) =>
              u.id === updateId
                ? {
                    ...u,
                    comments: [...u.comments, data.comment],
                  }
                : u
            ),
          };
        });
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  // Proje ve Bağlı Tüm Verileri Silme (Sadece Ana Proje Yöneticisi)
  const handleDeleteProject = () => {
    if (!project || !isOwner || !firebaseUser) return;
    const isPost = project.faculty === 'gonderi';

    showConfirm(
      isPost ? 'Gönderiyi Sil ⚠️' : 'Projeyi Sil ⚠️',
      `"${project.title}" ${isPost ? 'gönderisini' : 'projesini'} ve bağlı TÜM gönderileri, görselleri, videoları ve verileri kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz!`,
      async () => {
        setIsDeletingProject(true);
        try {
          const res = await fetch(`/api/projects/${projectId}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${firebaseUser.idToken}`,
            },
          });

          if (res.ok) {
            showAlert('Başarılı', `${isPost ? 'Gönderi' : 'Proje'} ve bağlı tüm görseller/veriler Cloudflare R2 ve veritabanından kalıcı olarak silindi.`);
            router.push(isPost ? '/' : '/projeler');
          } else {
            const data = await res.json();
            showAlert('Hata', data.error || 'Silme işlemi başarısız oldu.');
          }
        } catch (err: any) {
          showAlert('Hata', 'Silme işlemi sırasında hata oluştu: ' + (err?.message || 'Bilinmeyen hata'));
        } finally {
          setIsDeletingProject(false);
        }
      }
    );
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    );
  }

  if (!project) return null;

  const images = project.image_urls || [];
  const authorName = project.author?.display_name ?? project.author?.username ?? 'Geliştirici';

  // Status badge styling
  const statusConfig: Record<string, { label: string; style: string }> = {
    planning: { label: t('projects.statusPlanning') || 'Planlamada', style: 'bg-amber-500/10 text-amber-500 border-amber-500/25' },
    in_progress: { label: t('projects.statusInProgress') || 'Devam Ediyor', style: 'bg-blue-500/10 text-blue-500 border-blue-500/25' },
    completed: { label: t('projects.statusCompleted') || 'Tamamlandı', style: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25' },
    archived: { label: t('projects.statusArchived') || 'Arşivlendi', style: 'bg-zinc-500/10 text-zinc-500 border-zinc-500/25' },
  };
  const currentStatus = statusConfig[project.status || 'in_progress'] || statusConfig.in_progress;

  const featuredUpdates = (project.updates || []).filter((u) => u.is_featured);
  const bannerImage = project.banner_image_url || project.cover_image_url || (images.length > 0 ? images[0] : null);
  const coverImage = project.cover_image_url || (images.length > 0 ? images[0] : null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Bekleyen Katkıda Bulunan Davet Bandı */}
      {pendingInvitation && (
        <div className="bg-gradient-to-r from-brand-primary/20 via-purple-500/20 to-blue-500/20 border border-brand-primary/40 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-brand-primary/20 text-brand-primary flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">
                Sizi bu projeye katkıda bulunan (ekip arkadaşı) olarak davet ettiler.
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Daveti kabul ederek proje ekibinde yer alabilir ve projeye katkı sağlayabilirsiniz.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              disabled={respondingInvitation}
              onClick={() => handleRespondInvitation('accept')}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
            >
              {respondingInvitation ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-4 h-4" />}
              Kabul Et
            </button>
            <button
              type="button"
              disabled={respondingInvitation}
              onClick={() => handleRespondInvitation('decline')}
              className="px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
            >
              <X className="w-4 h-4" />
              Reddet
            </button>
          </div>
        </div>
      )}

      {/* Geri Dönüş Linki */}
      <div className="flex items-center justify-between">
        <Link
          href="/projeler"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          {t('projects.title') || 'Projeler'}
        </Link>

        <div className="flex items-center gap-2">
          {canPostUpdate && (
            <button
              onClick={() => setIsRecruitmentModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-bold border border-brand-primary/30 transition-all shadow-sm"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Eleman / Ekip Arkadaşı Arıyoruz İlanı Ver
            </button>
          )}

          {canEditProject && (
            <button
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary/80 hover:bg-secondary text-foreground text-xs font-semibold border border-border transition-all shadow-sm"
            >
              <Edit3 className="w-3.5 h-3.5 text-brand-primary" />
              Projeyi Düzenle
            </button>
          )}

          {isOwner && (
            <button
              onClick={handleDeleteProject}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors text-xs font-semibold"
              title="Projeyi Sil"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Sil
            </button>
          )}
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. LINKEDIN TARZI PROJE VE KANVAS HEADER KARTI */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-3xl shadow-sm relative">
        {/* Banner Arka Plan Görseli */}
        <div className="relative w-full h-48 sm:h-64 md:h-72 bg-gradient-to-r from-slate-900 via-zinc-900 to-slate-900 rounded-t-3xl overflow-hidden">
          {bannerImage ? (
            <Image
              src={bannerImage}
              alt={project.title}
              fill
              sizes="100vw"
              className="object-cover"
              priority
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-slate-900 via-zinc-900 to-slate-900 flex items-center justify-center">
              <div className="text-muted-foreground/30 font-bold text-lg sm:text-2xl tracking-widest uppercase select-none">
                {project.title}
              </div>
            </div>
          )}

          {/* Banner Üzerindeki Hafif Karartma */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 pointer-events-none" />

          {/* SADECE PROJE YÖNETİCİSİ İÇİN BANNER DEĞİŞTİRME BUTONU */}
          {canEditProject && (
            <div className="absolute top-4 right-4 z-20">
              <label
                htmlFor="banner-image-file-input"
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition-all shadow-lg cursor-pointer group"
                title="Arka Plan Görselini Değiştir"
              >
                {isUploadingBanner ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <Pencil className="w-4 h-4 group-hover:scale-110 transition-transform" />
                )}
                <input
                  type="file"
                  id="banner-image-file-input"
                  accept="image/*"
                  onChange={handleBannerImageUpload}
                  className="hidden"
                  disabled={isUploadingBanner}
                />
              </label>
            </div>
          )}
        </div>

        {/* Kart Alt Gövdesi (Overlapping Avatar & Detaylar) */}
        <div className="px-6 sm:px-8 pb-6 relative z-10">
          {/* Avatar Row: Sol tarafta Banner'a taşan Avatar, sağ tarafta Etkileşim Butonları */}
          <div className="-mt-12 sm:-mt-16 flex flex-wrap items-end justify-between gap-4 mb-4">
            {/* Yönetici Profil Resmi (LinkedIn Tarzı Binen Kart) */}
            <Link
              href={`/${project.author?.username}`}
              className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-4 border-card bg-card shadow-xl ring-1 ring-border/40 flex-shrink-0 group z-20"
              title={`${authorName} Profilini Gör`}
            >
              {project.author?.avatar_url ? (
                <Image
                  src={project.author.avatar_url}
                  alt={authorName}
                  fill
                  sizes="96px"
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-black text-foreground uppercase text-xl sm:text-2xl bg-secondary">
                  {authorName.slice(0, 2)}
                </div>
              )}
            </Link>

            {/* Sağ Taraf: Durum, Beğeni ve Görüntülenme Rozetleri */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 ml-auto pt-2">
              <span className={cn("px-3 py-1.5 rounded-xl text-xs font-extrabold border uppercase tracking-wider shadow-2xs", currentStatus.style)}>
                {currentStatus.label}
              </span>

              <button
                onClick={handleLike}
                className={cn(
                  'flex items-center gap-2 px-4 py-1.5 rounded-xl border transition-all text-xs font-bold shadow-2xs cursor-pointer',
                  project.liked_by_me
                    ? 'bg-destructive/10 border-destructive/30 text-destructive hover:bg-destructive/20'
                    : 'bg-secondary/60 border-border text-foreground hover:bg-secondary'
                )}
              >
                <Heart className={cn('w-4 h-4', project.liked_by_me && 'fill-current text-destructive')} />
                <span>{project.likes_count} Beğeni</span>
              </button>

              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-secondary/40 border border-border text-xs font-semibold text-muted-foreground">
                <Eye className="w-4 h-4 text-muted-foreground/80" />
                <span>{project.views_count} Görüntülenme</span>
              </div>

              {canPostUpdate && (
                <div className="relative z-40">
                  <button
                    type="button"
                    onClick={() => setIsPlusMenuOpen(!isPlusMenuOpen)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Paylaşım Yap</span>
                  </button>

                  {isPlusMenuOpen && (
                    <div
                      className="absolute right-0 mt-2 w-60 bg-card border border-border rounded-2xl shadow-2xl p-1.5 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-150"
                    >
                      <button
                        type="button"
                        onClick={() => { setIsPlusMenuOpen(false); setIsCreateUpdateModalOpen(true); }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-secondary text-xs font-bold flex items-center gap-2.5 text-foreground transition-colors cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-extrabold text-foreground">Proje Gönderisi Paylaş</span>
                          <span className="text-[10px] text-muted-foreground font-normal">Görsel veya detaylı duyuru</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setIsPlusMenuOpen(false); setIsStatusModalOpen(true); }}
                        className="w-full text-left px-3 py-2 hover:bg-secondary rounded-xl text-xs font-bold flex items-center gap-2.5 text-foreground transition-colors cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0">
                          <MessageCircle className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-extrabold text-foreground">Durum Paylaş 💬</span>
                          <span className="text-[10px] text-muted-foreground font-normal">Hızlı anlık gelişme</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setIsPlusMenuOpen(false); setIsRecruitmentModalOpen(true); }}
                        className="w-full text-left px-3 py-2 hover:bg-secondary rounded-xl text-xs font-bold flex items-center gap-2.5 text-foreground transition-colors cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center flex-shrink-0">
                          <UserPlus className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-extrabold text-foreground">Takım Arkadaşı İlanı</span>
                          <span className="text-[10px] text-muted-foreground font-normal">Ekip arayış ilanı oluştur</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Proje Başlığı & Yönetici/Metadata Satırı */}
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight leading-tight">
              {project.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-muted-foreground">
              <Link
                href={`/${project.author?.username}`}
                className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-brand-primary transition-colors group"
              >
                <span>Yönetici:</span>
                <span className="text-brand-primary font-bold group-hover:underline">@{project.author?.username || 'proje'}</span>
              </Link>

              {project.faculty && (
                <>
                  <span className="text-border">•</span>
                  <span className="bg-secondary/60 text-muted-foreground px-2.5 py-0.5 rounded-md font-medium border border-border/50 text-xs">
                    {project.faculty}
                  </span>
                </>
              )}

              <span className="text-border">•</span>
              <span className="text-xs text-muted-foreground/80">
                {new Date(project.created_at).toLocaleDateString('tr-TR')} tarihinde başlatıldı
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. SEKMELİ GEZİNTİ BAR (Tabs Navigation) */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-2xl p-1.5 shadow-sm">
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto scrollbar-none" aria-label="Tabs">
          {[
            { id: 'zaman-tuneli', label: 'Zaman Tüneli ⏳', icon: Clock, count: project.updates?.length },
            { id: 'ayrintilar', label: 'Ayrıntılar', icon: Layers },
            { id: 'uyeler', label: 'Üyeler & Ekip', icon: Users, count: (project.contributor_profiles?.length || 0) + 1 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'zaman-tuneli' | 'ayrintilar' | 'uyeler')}
                className={cn(
                  "py-2.5 px-4 rounded-xl inline-flex items-center gap-2 font-bold text-xs sm:text-sm transition-all whitespace-nowrap",
                  isActive
                    ? "bg-secondary text-foreground border border-border shadow-2xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                )}
              >
                <Icon className={cn("w-4 h-4", isActive ? "text-brand-primary" : "text-muted-foreground")} />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className={cn(
                    "ml-1 text-[10px] px-2 py-0.5 rounded-full font-extrabold",
                    isActive ? "bg-brand-primary/10 text-brand-primary border border-brand-primary/20" : "bg-secondary text-muted-foreground border border-border/50"
                  )}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. SEKME İÇERİKLERİ */}
      {/* ───────────────────────────────────────────────────────────── */}

      {/* SEKME 1: AYRINTILAR (Description, Documents PDF/Word, Presentation & Proje Kapak Resmi) */}
      {activeTab === 'ayrintilar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Sol Kolon: Açıklama, Sunum, Dokümanlar & Proje Kapak Resmi */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Proje Detaylı Açıklaması */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-brand-primary" />
                  Proje Açıklaması & Hakkında
                </h3>
                {canEditProject && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openEditModal}
                      className="px-3.5 py-1.5 rounded-xl bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-bold border border-brand-primary/20 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ayrıntıları Düzenle</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteProject}
                      disabled={isDeletingProject}
                      className="px-3.5 py-1.5 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive text-xs font-bold border border-destructive/30 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-50"
                    >
                      {isDeletingProject ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      <span>Projeyi Sil</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap pt-1">
                {project.description}
              </p>
            </div>

            {/* Proje Sunumu (Video veya Link Oynatıcı) */}
            {(() => {
              const presentationVideoUrl = project.presentation_url || (projectSpotVideos.length > 0 ? (projectSpotVideos.find((v) => v.category === 'proje_sunumu' || v.video_type === 'presentation' || v.video_type === 'spot') || projectSpotVideos[0]).video_url : null);
              const isVideoFile = presentationVideoUrl && (
                presentationVideoUrl.endsWith('.mp4') ||
                presentationVideoUrl.endsWith('.webm') ||
                presentationVideoUrl.endsWith('.mov') ||
                presentationVideoUrl.endsWith('.m3u8') ||
                presentationVideoUrl.includes('r2.dev') ||
                presentationVideoUrl.includes('r2.cloudflarestorage') ||
                presentationVideoUrl.includes('firebasestorage')
              );

              return (
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-2">
                      <Video className="w-4 h-4 text-blue-500" />
                      Proje Sunumu 📽️
                    </h3>
                  </div>

                  {presentationVideoUrl ? (
                    isVideoFile ? (
                      <div className="space-y-3">
                        <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-lg flex items-center justify-center">
                          {presentationVideoUrl.endsWith('.m3u8') ? (
                            <HLSPlayer
                              src={presentationVideoUrl}
                              autoplay={false}
                              className="w-full h-full"
                            />
                          ) : (
                            <video
                              src={presentationVideoUrl}
                              controls
                              playsInline
                              poster={project.cover_image_url || undefined}
                              className="w-full h-full object-contain bg-black"
                            />
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-secondary/30 border border-border flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Video className="w-5 h-5 text-blue-500 flex-shrink-0" />
                          <div>
                            <p className="font-bold text-xs text-foreground">Proje Sunum Bağlantısı / Slaytı</p>
                            <p className="text-[10px] text-muted-foreground truncate max-w-md">{presentationVideoUrl}</p>
                          </div>
                        </div>
                        <a
                          href={presentationVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 flex-shrink-0"
                        >
                          <span>İzle / Aç</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Henüz özel proje sunum bağlantısı veya videosu eklenmemiş.</p>
                  )}
                </div>
              );
            })()}

            {/* PDF veya Word Dosyaları & Dokümanlar */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-amber-500" />
                  PDF, Word ve Proje Dokümanları
                </h3>

                {canEditProject && (
                  <button
                    onClick={() => setIsDocModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 text-xs font-bold border border-amber-500/30 transition-all flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Doküman Ekle
                  </button>
                )}
              </div>

              {project.document_files && project.document_files.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {project.document_files.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 rounded-xl bg-secondary/30 border border-border hover:border-border-hover transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 flex-shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-foreground truncate group-hover:text-amber-500 transition-colors">
                            {doc.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground uppercase">
                            {doc.file_type} • {new Date(doc.uploaded_at).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-secondary hover:bg-amber-500 hover:text-white transition-colors text-muted-foreground"
                          title="İndir / Görüntüle"
                        >
                          <Download className="w-4 h-4" />
                        </a>

                        {canEditProject && (
                          <button
                            onClick={() => handleDeleteDoc(doc.id)}
                            className="p-2 rounded-lg bg-secondary hover:bg-destructive hover:text-white transition-colors text-muted-foreground"
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 border border-dashed border-border rounded-xl bg-secondary/10 space-y-2">
                  <FileText className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <p className="text-xs font-semibold text-foreground">Henüz doküman eklenmemiş.</p>
                  <p className="text-[11px] text-muted-foreground">Proje hakkında PDF, Word veya sunum dosyalarını buraya ekleyebilirsiniz.</p>
                </div>
              )}
            </div>


          </div>

          {/* Sağ Kolon: Bağlantılar & Teknolojiler */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Kullanılan Teknolojiler */}
            {project.tech_stack && project.tech_stack.length > 0 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-brand-primary" />
                  Kullanılan Teknolojiler
                </h4>
                <div className="flex flex-wrap gap-2 pt-1">
                  {project.tech_stack.map((tech) => (
                    <span key={tech} className="bg-secondary text-foreground px-3 py-1 rounded-xl text-xs font-semibold border border-border">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Proje Etiketleri & Konular */}
            {project.tags && project.tags.length > 0 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-amber-500" />
                  Proje Etiketleri & Konular
                </h4>
                <div className="flex flex-wrap gap-2 pt-1">
                  {project.tags.map((tag) => (
                    <span key={tag} className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-xl text-xs font-bold border border-amber-500/20">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Dış Bağlantılar */}
            {(project.github_url || project.figma_url || project.demo_url) && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-brand-primary" />
                  Proje Bağlantıları
                </h4>
                <div className="space-y-2.5 pt-1">
                  {project.github_url && (
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border hover:bg-secondary transition-all text-xs font-semibold group"
                    >
                      <span className="flex items-center gap-2.5">
                        <Github className="w-4 h-4 text-foreground" />
                        GitHub / GitLab Deposu
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </a>
                  )}

                  {project.figma_url && (
                    <a
                      href={project.figma_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border hover:bg-secondary transition-all text-xs font-semibold group"
                    >
                      <span className="flex items-center gap-2.5">
                        <Layers className="w-4 h-4 text-purple-400" />
                        Figma Tasarımı
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </a>
                  )}

                  {project.demo_url && (
                    <a
                      href={project.demo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border hover:bg-secondary transition-all text-xs font-semibold group"
                    >
                      <span className="flex items-center gap-2.5">
                        <Globe className="w-4 h-4 text-emerald-400" />
                        Canlı Demo
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SEKME 1: ZAMAN TÜNELİ (Tüm Gönderiler, Durum Güncellemeleri & Takım Arkadaşı İlanları) */}
      {activeTab === 'zaman-tuneli' && (
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Üst Eylem Barı & Hızlı Paylaş Butonları */}
          <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                <Clock className="w-4.5 h-4.5 text-brand-primary" />
                Zaman Tüneli Gönderileri & Duyurular
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Projede kaydedilen tüm ilerlemeler, duyurular, durum güncellemeleri ve sabitlenmiş gönderiler.
              </p>
            </div>

            {canPostUpdate && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setIsCreateUpdateModalOpen(true)}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Gönderi Paylaş</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(true)}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs font-extrabold transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer border border-emerald-400/30"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Durum Paylaş</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsRecruitmentModalOpen(true)}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-extrabold transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer border border-amber-400/30"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Takım Arkadaşı İlanı Paylaş</span>
                </button>
              </div>
            )}
          </div>

          {/* Dikey Akış Gönderiler Listesi (Sabitlenmiş Gönderiler En Üstte) */}
          <div className="flex flex-col gap-4">
            {project.updates && project.updates.length > 0 ? (
              [...project.updates]
                .sort((a, b) => {
                  if (a.is_featured && !b.is_featured) return -1;
                  if (!a.is_featured && b.is_featured) return 1;
                  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                })
                .map((update) => (
                  <ProjeUpdateCard
                    key={update.id}
                    update={update}
                    isAuthenticated={isAuthenticated}
                    canFeature={canPostUpdate}
                    onLike={handleUpdateLike}
                    onCommentSubmit={handleUpdateCommentSubmit}
                    onFeatureToggle={handleFeatureToggle}
                  />
                ))
            ) : (
              <div className="bg-card border border-dashed border-border rounded-2xl p-12 text-center space-y-3">
                <MessageSquare className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                <p className="text-sm font-semibold text-foreground">Henüz zaman akışında bir gönderi paylaşılmamış.</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Proje ekibi geliştirme süreciyle ilgili duyuru, fotoğraf ve videoları burada zaman akışı şeklinde yayınlar.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SEKME 5: ÜYELER & YÖNETİCİLİK DEVRETME */}
      {activeTab === 'uyeler' && (
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Proje Ekip Üyeleri Ekleme Paneli */}
          {canEditProject && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-brand-primary" />
                Projeye Yeni Ekip Üyesi Ekle
              </h3>

              <div className="relative">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Kullanıcı adına veya ada göre ara (Örn: ahmet)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                  {searchLoading && (
                    <Loader2 className="w-4 h-4 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-primary" />
                  )}
                </div>

                {/* Arama Sonuçları Listesi */}
                {searchResults.length > 0 && (
                  <div className="absolute z-20 top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-xl overflow-hidden divide-y divide-border/50 max-h-60 overflow-y-auto">
                    {searchResults.map((user) => {
                      const isAlreadyContributor = project.contributors?.includes(user.id);
                      const isProjectOwner = user.id === project.author_id;
                      return (
                        <div key={user.id} className="p-3 flex items-center justify-between hover:bg-secondary/40 transition-colors">
                          <div className="flex items-center gap-3">
                            {user.avatar_url ? (
                              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-border">
                                <Image src={user.avatar_url} alt={user.display_name || user.username} fill sizes="32px" className="object-cover" />
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-[10px]">
                                {(user.display_name || user.username).slice(0, 2)}
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-xs text-foreground">
                                {user.display_name || user.username}
                              </p>
                              <p className="text-[10px] text-muted-foreground">@{user.username}</p>
                            </div>
                          </div>

                          {isProjectOwner ? (
                            <span className="text-[9px] font-bold text-muted-foreground">Proje Yöneticisi</span>
                          ) : isAlreadyContributor ? (
                            <span className="text-[9px] font-bold text-emerald-500">Zaten Ekipte</span>
                          ) : (
                            <button
                              onClick={() => handleToggleContributor(user.id, 'add')}
                              disabled={memberActionLoading}
                              className="px-3 py-1.5 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-colors disabled:opacity-50"
                            >
                              Ekip Üyesi Yap
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ekip Listesi */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground pl-1">
                Proje Ekip Kadrosu
              </h3>

              {canEditProject && project.contributor_profiles && project.contributor_profiles.length > 0 && (
                <button
                  onClick={() => setIsHandoverModalOpen(true)}
                  className="text-xs font-bold text-amber-500 hover:underline flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Yöneticiliği Başkasına Devret
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Proje Sahibi Kartı */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4">
                <Link href={`/${project.author?.username}`} className="flex items-center gap-3.5 group min-w-0">
                  {project.author?.avatar_url ? (
                    <div className="relative w-11 h-11 rounded-full overflow-hidden border border-border flex-shrink-0">
                      <Image src={project.author.avatar_url} alt={authorName} fill sizes="44px" className="object-cover" />
                    </div>
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-xs flex-shrink-0">
                      {authorName.slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors truncate">
                      {authorName}
                    </p>
                    <p className="text-xs text-muted-foreground">@{project.author?.username}</p>
                  </div>
                </Link>

                <span className="text-[9px] font-extrabold uppercase tracking-wider bg-brand-primary/10 text-brand-primary border border-brand-primary/20 px-2.5 py-1 rounded-lg flex-shrink-0">
                  Proje Yöneticisi
                </span>
              </div>

              {/* Katkıda Bulunan Ekip Üyeleri Kartları */}
              {project.contributor_profiles && project.contributor_profiles.length > 0 ? (
                project.contributor_profiles.map((profile) => {
                  const name = profile.display_name ?? profile.username ?? 'Geliştirici';
                  return (
                    <div key={profile.id} className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4">
                      <Link href={`/${profile.username}`} className="flex items-center gap-3.5 group min-w-0">
                        {profile.avatar_url ? (
                          <div className="relative w-11 h-11 rounded-full overflow-hidden border border-border flex-shrink-0">
                            <Image src={profile.avatar_url} alt={name} fill sizes="44px" className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-xs flex-shrink-0">
                            {name.slice(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors truncate">
                            {name}
                          </p>
                          <p className="text-xs text-muted-foreground">@{profile.username}</p>
                        </div>
                      </Link>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider bg-secondary text-muted-foreground border border-border px-2.5 py-1 rounded-lg">
                          Ekip Üyesi
                        </span>

                        {canEditProject && (
                          <button
                            onClick={() => {
                              setSelectedNewManagerId(profile.id);
                              setIsHandoverModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg border border-border hover:bg-amber-500/10 text-muted-foreground hover:text-amber-500 transition-colors"
                            title="Yöneticiliği Devret"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canEditProject && (
                          <button
                            onClick={() => handleToggleContributor(profile.id, 'remove')}
                            disabled={memberActionLoading}
                            className="p-1.5 rounded-lg border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                            title="Ekip Üyesini Çıkar"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODALLAR */}
      {/* ───────────────────────────────────────────────────────────── */}

      {/* 1. DOKÜMAN YÜKLEME MODALI */}
      {isDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Paperclip className="w-5 h-5 text-amber-500" />
                Doküman / PDF Ekle
              </h3>
              <button onClick={() => setIsDocModalOpen(false)} className="p-1 rounded-xl hover:bg-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            {docError && (
              <div className="p-3 text-xs bg-destructive/10 text-destructive rounded-xl font-semibold">
                {docError}
              </div>
            )}

            <form onSubmit={handleDocSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Doküman Adı</label>
                <input
                  type="text"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Örn: Proje Detaylı Raporu.pdf"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Dosya Türü</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as 'pdf' | 'word' | 'presentation' | 'other')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                >
                  <option value="pdf">PDF Dokümanı</option>
                  <option value="word">Word Belgesi (.doc/.docx)</option>
                  <option value="presentation">Proje Sunumu (.ppt/.pptx)</option>
                  <option value="other">Diğer Dosya</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Dosya Yükle veya Bağlantı Gir</label>
                <div className="space-y-2">
                  <input
                    type="url"
                    value={docUrl}
                    onChange={(e) => setDocUrl(e.target.value)}
                    placeholder="https://... (veya aşağıdan dosya seçin)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />

                  <div className="relative">
                    <input
                      type="file"
                      id="doc-file-input"
                      onChange={handleDocFileUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="doc-file-input"
                      className="w-full p-3 rounded-xl border border-dashed border-border hover:border-amber-500 hover:bg-secondary/40 transition-all flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer text-muted-foreground"
                    >
                      {docUploading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                      ) : (
                        <UploadCloud className="w-4 h-4 text-amber-500" />
                      )}
                      <span>{docUploading ? 'Yükleniyor...' : 'Cihazdan Dosya Seç (PDF / Word)'}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-bold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={docUploading || !docUrl.trim()}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold disabled:opacity-50"
                >
                  Dokümanı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. ELEMAN / EKİP ARKADAŞI İLANI VERME MODALI */}
      {isRecruitmentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-amber-500" />
                Takım Arkadaşı İlanı Paylaş 🤝
              </h3>
              <button onClick={() => setIsRecruitmentModalOpen(false)} className="p-1 rounded-xl hover:bg-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            {recruitmentError && (
              <div className="p-3 text-xs bg-destructive/10 text-destructive rounded-xl font-semibold">
                {recruitmentError}
              </div>
            )}

            <form onSubmit={handleRecruitmentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Aranan Pozisyon / Unvan *</label>
                <input
                  type="text"
                  value={recruitmentPosition}
                  onChange={(e) => setRecruitmentPosition(e.target.value)}
                  placeholder="Örn: Frontend Geliştirici, Otonom Sürüş Mühendisi, UI/UX Tasarımcısı"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Aranan Nitelikler & Detaylar *</label>
                <textarea
                  value={recruitmentRequirements}
                  onChange={(e) => setRecruitmentRequirements(e.target.value)}
                  rows={4}
                  placeholder="Aradığınız deneyim, kullanılacak teknolojiler ve projede üstleneceği sorumluluklar..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">İletişim / Başvuru Şekli</label>
                <input
                  type="text"
                  value={recruitmentContact}
                  onChange={(e) => setRecruitmentContact(e.target.value)}
                  placeholder="Örn: DM'den yazabilirsiniz veya ahmet@erciyes.edu.tr"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 text-[11px] text-amber-600 dark:text-amber-400 border border-amber-500/20 font-medium">
                💡 **Not:** Bu ilan **Takım Arkadaşı İlanı** olarak projenizin **Zaman Akışında** ve **Anasayfa Akışında** yayınlanacaktır.
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsRecruitmentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-bold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={recruitmentSubmitting}
                  className="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold disabled:opacity-50 flex items-center gap-1.5"
                >
                  {recruitmentSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  İlanı Yayınla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. YÖNETİCİLİK DEVRETME ONAY MODALI */}
      {isHandoverModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                Yöneticiliği Devret
              </h3>
              <button onClick={() => setIsHandoverModalOpen(false)} className="p-1 rounded-xl hover:bg-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            {pendingHandover ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 text-xs font-medium space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-500">
                    <Clock className="w-4 h-4" />
                    <span>Onay Bekleyen Devir İsteği Var</span>
                  </div>
                  <p>
                    <strong>@{pendingHandover.to_user?.username || 'Seçilen kullanıcı'}</strong> kullanıcısına gönderilmiş bekleyen bir devir isteği bulunmaktadır. Karşı taraf onayladığında yöneticilik devredilecektir.
                  </p>
                </div>

                {pendingHandover.from_user_id === firebaseUser?.uid && (
                  <button
                    type="button"
                    onClick={handleCancelHandover}
                    disabled={cancelHandoverLoading}
                    className="w-full py-2.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    {cancelHandoverLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Devir İsteğini İptal Et
                  </button>
                )}

                <div className="flex justify-end pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsHandoverModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-border text-xs font-bold"
                  >
                    Kapat
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleHandoverSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                    Proje Yöneticiliğini Devretmek İstediğiniz Ekip Üyesi:
                  </label>
                  <select
                    value={selectedNewManagerId}
                    onChange={(e) => setSelectedNewManagerId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary font-semibold"
                  >
                    <option value="">Ekip üyesi seçin...</option>
                    {(project.contributor_profiles || []).map((prof) => (
                      <option key={prof.id} value={prof.id}>
                        {prof.display_name || prof.username} (@{prof.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500 text-[11px] font-medium border border-amber-500/20">
                  ℹ️ <strong>Bilgi:</strong> Devir isteği gönderildiğinde karşı tarafa bir bildirim iletilir. İsteği kabul ettiğinde projenin ana yöneticisi değişecek, siz ise ekip üyesi olarak kalacaksınız.
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsHandoverModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-border text-xs font-bold"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={handoverSubmitting || !selectedNewManagerId}
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {handoverSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Devir İsteği Gönder
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 4. PROJE AYRINTILARI & GÖRSELLERİ DÜZENLEME MODALI */}
      {isEditModalOpen && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 max-h-[85vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-primary" />
                Proje Ayrıntılarını & Görsellerini Düzenle
              </h2>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 text-xs bg-destructive/10 border border-destructive/20 text-destructive rounded-xl font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">Proje Adı</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">Proje Açıklaması & Hakkında</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={4}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              {/* Görsel Yükleme Alanları: Kapak Resmi (Vitrin/Gönderi) ve Arka Plan (Banner) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-border py-4 my-2">
                <div>
                  <label className="block text-xs font-extrabold text-foreground mb-0.5">Proje Kapak Resmi (Vitrin)</label>
                  <p className="text-[10px] text-muted-foreground mb-2">Projeler sekmesinde kart resmi ve ilk gönderi resmi olarak kullanılır.</p>
                  <div className="space-y-2">
                    {editCoverImageUrl && (
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-border bg-black/20">
                        <Image src={editCoverImageUrl} alt="Kapak" fill sizes="300px" className="object-cover" />
                      </div>
                    )}
                    <label className="w-full p-2.5 rounded-xl border border-dashed border-border hover:border-brand-primary bg-secondary/30 hover:bg-secondary/60 cursor-pointer flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground transition-all">
                      {isUploadingCover ? <Loader2 className="w-4 h-4 animate-spin text-brand-primary" /> : <UploadCloud className="w-4 h-4 text-brand-primary" />}
                      <span>{isUploadingCover ? 'Yükleniyor...' : 'Kapak Resmi Seç / Değiştir'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleModalImageUpload(e, 'cover')} />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-foreground mb-0.5">Arka Plan Görseli (Hero Banner)</label>
                  <p className="text-[10px] text-muted-foreground mb-2">Proje detay sayfasında en üstte arkada duran başlık kapak görseli.</p>
                  <div className="space-y-2">
                    {editBannerImageUrl && (
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-border bg-black/20">
                        <Image src={editBannerImageUrl} alt="Banner" fill sizes="300px" className="object-cover" />
                      </div>
                    )}
                    <label className="w-full p-2.5 rounded-xl border border-dashed border-border hover:border-brand-primary bg-secondary/30 hover:bg-secondary/60 cursor-pointer flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground transition-all">
                      {isUploadingBanner ? <Loader2 className="w-4 h-4 animate-spin text-brand-primary" /> : <UploadCloud className="w-4 h-4 text-brand-primary" />}
                      <span>{isUploadingBanner ? 'Yükleniyor...' : 'Arka Plan Resmi Seç / Değiştir'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleModalImageUpload(e, 'banner')} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5">Proje Durumu</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ProjeStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  >
                    <option value="planning">Planlamada</option>
                    <option value="in_progress">Devam Ediyor</option>
                    <option value="completed">Tamamlandı</option>
                    <option value="archived">Arşivlendi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5">Fakülte / Kategori</label>
                  <input
                    type="text"
                    value={editFakulte}
                    onChange={(e) => setEditFakulte(e.target.value)}
                    placeholder="Mühendislik Fakültesi"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">Proje Sunumu Video / Slayt URL</label>
                <input
                  type="url"
                  value={editPresentationUrl}
                  onChange={(e) => setEditPresentationUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                  Kullanılan Teknolojiler (Virgülle ayırın)
                </label>
                <input
                  type="text"
                  value={editTechStackInput}
                  onChange={(e) => setEditTechStackInput(e.target.value)}
                  placeholder="React, Next.js, Supabase, TailwindCSS"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                  Proje Etiketleri & Konular (Virgülle ayırın, Örn: yazilim, yapayzeka)
                </label>
                <input
                  type="text"
                  value={editTagsInput}
                  onChange={(e) => setEditTagsInput(e.target.value)}
                  placeholder="yazilim, yapayzeka, otonom"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Proje Bağlantıları</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-muted-foreground mb-1">GitHub / GitLab Deposu</label>
                    <input
                      type="url"
                      value={editGithubUrl}
                      onChange={(e) => setEditGithubUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-muted-foreground mb-1">Figma Adresi</label>
                    <input
                      type="url"
                      value={editFigmaUrl}
                      onChange={(e) => setEditFigmaUrl(e.target.value)}
                      placeholder="https://figma.com/..."
                      className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-muted-foreground mb-1">Canlı Demo Adresi</label>
                    <input
                      type="url"
                      value={editDemoUrl}
                      onChange={(e) => setEditDemoUrl(e.target.value)}
                      placeholder="https://demo.com"
                      className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                {isOwner && (
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    disabled={isDeletingProject}
                    className="px-4 py-2.5 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/30 text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isDeletingProject ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    <span>Projeyi Sil</span>
                  </button>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-border hover:bg-secondary text-xs font-bold transition-colors cursor-pointer"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving || isUploadingCover || isUploadingBanner}
                    className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-colors shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {editSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Değişiklikleri Kaydet
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* ZAMAN AKIŞI & HEDEFLER DÜZENLEME MODALI */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isTimelineModalOpen && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 my-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Target className="w-5 h-5 text-emerald-500" />
                Zaman Akışı & Hedefleri Düzenle 🎯
              </h2>
              <button
                onClick={() => setIsTimelineModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 text-xs bg-destructive/10 border border-destructive/20 text-destructive rounded-xl font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={async (e) => {
              await handleEditSubmit(e);
              setIsTimelineModalOpen(false);
            }} className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between items-center mb-1.5 font-bold">
                  <label className="text-muted-foreground">Proje İlerleme Tamamlanma Yüzdesi (%)</label>
                  <span className="text-emerald-500 font-extrabold text-sm">%{editProgressPercentage}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={editProgressPercentage}
                  onChange={(e) => setEditProgressPercentage(Number(e.target.value))}
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                  Hedeflenen Kilometre Taşları & Ulaşılmak İstenen Seviyeler (Her satıra bir hedef)
                </label>
                <textarea
                  value={editTargetGoalsInput}
                  onChange={(e) => setEditTargetGoalsInput(e.target.value)}
                  rows={4}
                  placeholder="Örn: Otonom sürüş algoritmalarının tamamlanması&#10;Motor sürücü kartlarının üretimi&#10;Saha testlerinin başlatılması"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-emerald-500 resize-none font-medium"
                />
              </div>

              <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-extrabold text-xs text-foreground flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                    Yeni Kilometre Taşı Duyurusu
                  </p>
                  <p className="text-[11px] text-muted-foreground">Zaman akışına yeni bir güncelleme gönderisi ekleyin.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsTimelineModalOpen(false);
                    setIsCreateUpdateModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold transition-all shadow-xs flex-shrink-0 cursor-pointer"
                >
                  Gönderi Paylaş
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsTimelineModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border hover:bg-secondary text-xs font-bold transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold transition-colors shadow-md flex items-center gap-2 disabled:opacity-50"
                >
                  {editSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Hedefleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. DURUM PAYLAŞMA MODALI */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Hızlı Durum Paylaş 💬</h3>
                  <p className="text-[11px] text-muted-foreground">Projenizdeki anlık gelişmeyi Zaman Tüneli'nde yayınlayın.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStatusModalOpen(false)}
                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {statusError && (
              <div className="p-3 text-xs bg-destructive/10 text-destructive border border-destructive/20 rounded-xl font-semibold">
                {statusError}
              </div>
            )}

            <form onSubmit={handleStatusSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Durum Mesajınız *
                </label>
                <textarea
                  value={statusText}
                  onChange={(e) => setStatusText(e.target.value)}
                  rows={4}
                  placeholder="Bugün projede ne yapıldı, ne gibi bir gelişme kaydedildi?"
                  required
                  className="w-full p-3.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all min-h-[100px] resize-none font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Konu Etiketleri (#yazilim, #yapayzeka)
                </label>
                <div className="relative">
                  <Tag className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={statusTagsInput}
                    onChange={(e) => setStatusTagsInput(e.target.value)}
                    placeholder="yazilim, yapayzeka, otonom (Virgülle ayırın)"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all font-medium"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/80 text-xs text-muted-foreground flex items-start gap-2.5">
                <span className="text-base leading-none">💡</span>
                <span>Paylaştığınız durum güncellemesi <strong>Zaman Tünelinizde</strong> ve anasayfa akışında anında görüntülenecektir.</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(false)}
                  className="px-4 py-2.5 rounded-2xl border border-border hover:bg-secondary text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={statusSubmitting || !statusText.trim()}
                  className="px-6 py-2.5 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {statusSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Durumu Paylaş</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* YENİ PROJE GÖNDERİSİ PAYLAŞMA MODALI (Sitenin Instagram Gönderi Modalı) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isCreateUpdateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto overscroll-contain"
          data-lenis-prevent="true"
          onClick={(e) => { if (e.target === e.currentTarget) setIsCreateUpdateModalOpen(false); }}
        >
          <div
            className="w-full sm:max-w-4xl bg-card border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 overflow-hidden my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <PostCreateForm
              title="Proje Gönderisi Paylaş"
              placeholder="Projenizde ne gibi ilerlemeler kaydettiniz? Açıklama, fotoğraf ve video ekleyebilirsiniz..."
              onCancel={() => setIsCreateUpdateModalOpen(false)}
              onSuccess={async (newPost: any) => {
                setIsCreateUpdateModalOpen(false);
                if (newPost && firebaseUser) {
                  try {
                    const postContent = newPost.content || newPost.title || 'Proje Gönderisi';
                    const postTitle = postContent.length > 50 ? postContent.slice(0, 50) + '...' : postContent;
                    const postImages = newPost.image_urls || newPost.imageUrls || [];

                    const res = await fetch(`/api/projects/${projectId}/updates`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${firebaseUser.idToken}`,
                      },
                      body: JSON.stringify({
                        title: postTitle,
                        content: postContent,
                        imageUrls: postImages,
                      }),
                    });

                    if (res.ok) {
                      const data = await res.json();
                      setProject((prev) =>
                        prev
                          ? {
                              ...prev,
                              updates: [data.update, ...prev.updates],
                            }
                          : null
                      );
                    }
                  } catch (err) {
                    console.error('Proje güncelleme ekleme hatası:', err);
                  }
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
