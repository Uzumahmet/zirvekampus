'use client';

import { useState, useEffect, useTransition } from 'react';
import Image from 'next/image';
import { useAuth } from '@/app/providers';
import { useToast } from '@/components/ui/toast';
import PostCreateForm from '@/components/shared/post-create-form';
import { uploadFileToServer } from '@/lib/upload-helper';

import {
  X,
  FolderCode,
  Upload,
  Trash2,
  Loader2,
  Sparkles,
  Github,
  GraduationCap,
  FileText,
  Plus,
  Film,
  CheckCircle2,
  Video,
  Play,
  Layers,
  Paperclip,
  UploadCloud,
  Globe,
  Figma,
  Code,
  Users,
  Clock,
  Search,
  Tag,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProjeDocument } from '@/types';

const ERU_FAKULTELERI = [
  'Mühendislik Fakültesi',
  'Tıp Fakültesi',
  'Eczacılık Fakültesi',
  'Diş Hekimliği Fakültesi',
  'Mimarlık Fakültesi',
  'Fen Fakültesi',
  'Edebiyat Fakültesi',
  'İktisadi ve İdari Bilimler Fakültesi',
  'İlahiyat Fakültesi',
  'İletişim Fakültesi',
  'Hukuk Fakültesi',
  'Eğitim Fakültesi',
  'Güzel Sanatlar Fakültesi',
  'Veteriner Fakültesi',
  'Ziraat Fakültesi',
  'Spor Bilimleri Fakültesi',
  'Sağlık Bilimleri Fakültesi',
  'Havacılık ve Uzay Bilimleri Fakültesi',
  'Turizm Fakültesi',
  'Görsel Sanatlar ve Tasarım Fakültesi',
  'Diğer',
];

// Global active modal counter to manage body scroll lock safely
let activeModalCount = 0;

function lockBodyScroll() {
  if (activeModalCount === 0) {
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
  }
  activeModalCount++;
}

function unlockBodyScroll() {
  activeModalCount = Math.max(0, activeModalCount - 1);
  if (activeModalCount === 0) {
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
  }
}

export default function GlobalCreateModals() {
  const { firebaseUser, dbUser, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [showPostModal, setShowPostModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showSpotModal, setShowSpotModal] = useState(false);

  // Proje Formu Tab & State'leri
  const [projectTab, setProjectTab] = useState<'bilgiler' | 'spot'>('bilgiler');
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectFaculty, setProjectFaculty] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [figmaUrl, setFigmaUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [status, setStatus] = useState('in_progress');
  const [techStackInput, setTechStackInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [contributorSearch, setContributorSearch] = useState('');
  const [contributorResults, setContributorResults] = useState<{ id: string; username: string; display_name: string | null; avatar_url: string | null }[]>([]);
  const [selectedContributors, setSelectedContributors] = useState<{ id: string; username: string; display_name: string | null; avatar_url: string | null }[]>([]);
  const [projectImages, setProjectImages] = useState<string[]>([]);
  const [bannerImageUrl, setBannerImageUrl] = useState<string>('');
  const [spotVideoUrl, setSpotVideoUrl] = useState<string | null>(null);

  // Proje Görselleri & Medyaları (Gecikmeli Yükleme - File + Local Blob Preview)
  const [projectImageItems, setProjectImageItems] = useState<{ file?: File; previewUrl: string }[]>([]);
  const [bannerImageItem, setBannerImageItem] = useState<{ file?: File; previewUrl: string } | null>(null);
  const [spotVideoItem, setSpotVideoItem] = useState<{ file?: File; previewUrl: string } | null>(null);
  const [projectDocumentItems, setProjectDocumentItems] = useState<{ file?: File; doc: ProjeDocument }[]>([]);

  // Yayımlama Ekranı State'leri
  const [isPublishingProject, setIsPublishingProject] = useState(false);
  const [publishingProgress, setPublishingProgress] = useState<number | null>(null);
  const [publishingStatusText, setPublishingStatusText] = useState<string>('');

  // Doküman Yükleme State'leri
  const [projectDocuments, setProjectDocuments] = useState<ProjeDocument[]>([]);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Editor Modal triggers for Project creation
  const [showProjectSpotEditor, setShowProjectSpotEditor] = useState(false);

  const [projectError, setProjectError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const [isContributorFocused, setIsContributorFocused] = useState(false);

  const resetProjectForm = () => {
    projectImageItems.forEach((item) => {
      if (item.previewUrl.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
    });
    if (bannerImageItem?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(bannerImageItem.previewUrl);
    if (spotVideoItem?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(spotVideoItem.previewUrl);

    setProjectTitle('');
    setProjectDesc('');
    setProjectFaculty('');
    setGithubUrl('');
    setFigmaUrl('');
    setDemoUrl('');
    setStatus('in_progress');
    setTechStackInput('');
    setContributorSearch('');
    setContributorResults([]);
    setSelectedContributors([]);
    setIsContributorFocused(false);
    setProjectImages([]);
    setBannerImageUrl('');
    setSpotVideoUrl(null);
    setProjectDocuments([]);
    setProjectImageItems([]);
    setBannerImageItem(null);
    setSpotVideoItem(null);
    setProjectDocumentItems([]);
    setProjectError(null);
    setIsPublishingProject(false);
    setPublishingProgress(null);
  };

  // Debounced Contributor Arama (Odağa girildiğinde veya arama yapıldığında benzer kullanıcıları getirir)
  useEffect(() => {
    if (!isContributorFocused && contributorSearch.trim().length < 1) {
      setContributorResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/users?q=${encodeURIComponent(contributorSearch.trim())}`);
        if (res.ok) {
          const data = await res.json();
          const filtered = data.filter((u: { display_name?: string; username?: string; id?: string }) =>
            !selectedContributors.some((c) => c.id === u.id) && u.id !== firebaseUser?.uid
          );
          setContributorResults(filtered);
        }
      } catch (err) {
        console.error(err);
      }
    }, 200);

    return () => clearTimeout(delayDebounce);
  }, [contributorSearch, isContributorFocused, selectedContributors, firebaseUser]);

  // Modal açıkken arkaplandaki sayfanın kaymasını engelle (Body scroll lock)
  useEffect(() => {
    if (showPostModal) {
      lockBodyScroll();
      return () => {
        unlockBodyScroll();
      };
    }
  }, [showPostModal]);

  useEffect(() => {
    if (showProjectModal) {
      lockBodyScroll();
      return () => {
        unlockBodyScroll();
      };
    }
  }, [showProjectModal]);

  useEffect(() => {
    if (showSpotModal) {
      lockBodyScroll();
      return () => {
        unlockBodyScroll();
      };
    }
  }, [showSpotModal]);

  useEffect(() => {
    const handleOpenPost = () => {
      if (!isAuthenticated) return;
      setShowPostModal(true);
    };

    const handleOpenProject = () => {
      if (!isAuthenticated) return;
      if (dbUser?.fakulte) {
        setProjectFaculty(dbUser.fakulte);
      }
      setShowProjectModal(true);
    };

    const handleOpenSpot = () => {
      if (!isAuthenticated) return;
      setShowSpotModal(true);
    };

    window.addEventListener('open-post-modal', handleOpenPost);
    window.addEventListener('open-project-modal', handleOpenProject);

    return () => {
      window.removeEventListener('open-post-modal', handleOpenPost);
      window.removeEventListener('open-project-modal', handleOpenProject);
    };
  }, [isAuthenticated]);

  // Görsel Seçimi (Kapak Resmi - 1 Adet, Gecikmeli Yükleme)
  const handleUploadProjectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setProjectError('Dosya 5MB\'dan küçük olmalıdır.'); e.target.value = ''; return; }
    if (!file.type.startsWith('image/')) { setProjectError('Geçerli bir resim seçin.'); e.target.value = ''; return; }

    if (projectImageItems[0]?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(projectImageItems[0].previewUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    setProjectImageItems([{ file, previewUrl }]);
    setProjectError(null);
    e.target.value = '';
  };
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  // Arka plan banner seçimi (Gecikmeli Yükleme)
  const handleUploadBannerImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setProjectError('Dosya 5MB\'dan küçük olmalıdır.'); e.target.value = ''; return; }
    if (!file.type.startsWith('image/')) { setProjectError('Geçerli bir resim seçin.'); e.target.value = ''; return; }

    const previewUrl = URL.createObjectURL(file);
    setBannerImageItem({ file, previewUrl });
    setProjectError(null);
    e.target.value = '';
  };

  // Doküman Seçimi (Gecikmeli Yükleme)
  const handleUploadProjectDocument = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (projectDocumentItems.length >= 3) {
      setProjectError('Bir projeye en fazla 3 adet doküman yükleyebilirsiniz.');
      e.target.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setProjectError('Doküman boyutu en fazla 15MB olabilir. Büyük PDF dosyalarınızı iLovePDF gibi ücretsiz araçlarla küçültebilirsiniz.');
      e.target.value = '';
      return;
    }

    let docType: 'pdf' | 'word' | 'presentation' | 'other' = 'other';
    if (file.name.endsWith('.pdf')) docType = 'pdf';
    else if (file.name.endsWith('.doc') || file.name.endsWith('.docx')) docType = 'word';
    else if (file.name.endsWith('.ppt') || file.name.endsWith('.pptx')) docType = 'presentation';

    const newDoc: ProjeDocument = {
      id: `doc_${Date.now()}`,
      name: file.name,
      url: '',
      file_type: docType,
      size_bytes: file.size,
      uploaded_at: new Date().toISOString(),
    };
    setProjectDocumentItems((prev) => [...prev, { file, doc: newDoc }]);
    setProjectError(null);
    e.target.value = '';
  };

  // Proje Sunum videosu seçimi (Gecikmeli Yükleme - 'presentation' Klasörü)
  const [isUploadingSpotVideo, setIsUploadingSpotVideo] = useState(false);
  const [spotVideoProgress, setSpotVideoProgress] = useState<number | null>(null);
  const [spotVideoPreviewUrl, setSpotVideoPreviewUrl] = useState<string | null>(null);

  const handleUploadSpotVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) { setProjectError('Video boyutu en fazla 100MB olabilir.'); e.target.value = ''; return; }
    if (!file.type.startsWith('video/')) { setProjectError('Lütfen geçerli bir video dosyası seçin.'); e.target.value = ''; return; }

    if (spotVideoItem?.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(spotVideoItem.previewUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    setSpotVideoItem({ file, previewUrl });
    setProjectError(null);
    e.target.value = '';
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setProjectError(null);
    if (!projectTitle.trim() || !projectDesc.trim()) { setProjectError('Başlık ve açıklama zorunludur.'); return; }
    if (!projectFaculty) { setProjectError('Lütfen fakülte seçin.'); return; }
    if (projectImageItems.length === 0) { setProjectError('Lütfen 1 kapak görseli ekleyin.'); return; }
    if (!firebaseUser) return;

    setIsPublishingProject(true);
    setPublishingProgress(5);
    setPublishingStatusText('Proje kapak görseli sunucuya yükleniyor...');

    try {
      // 1. Proje Görselini (Kapak Resmi) Yükle
      const finalImageUrls: string[] = [];
      for (let i = 0; i < projectImageItems.length; i++) {
        const item = projectImageItems[i];
        if (item.file) {
          const url = await uploadFileToServer(item.file, firebaseUser.idToken, 'projects', (pct) => {
            setPublishingProgress(Math.round(((i + pct / 100) / projectImageItems.length) * 50));
          });
          finalImageUrls.push(url);
        } else if (item.previewUrl && !item.previewUrl.startsWith('blob:')) {
          finalImageUrls.push(item.previewUrl);
        }
      }

      // 2. Banner Görselini Yükle
      let finalBannerUrl: string | null = null;
      if (bannerImageItem?.file) {
        setPublishingStatusText('Arka plan görseli yükleniyor...');
        finalBannerUrl = await uploadFileToServer(bannerImageItem.file, firebaseUser.idToken, 'projects');
      } else if (bannerImageItem?.previewUrl && !bannerImageItem.previewUrl.startsWith('blob:')) {
        finalBannerUrl = bannerImageItem.previewUrl;
      }

      // 3. Dokümanları Yükle
      const finalDocs: ProjeDocument[] = [];
      for (let i = 0; i < projectDocumentItems.length; i++) {
        const item = projectDocumentItems[i];
        if (item.file) {
          setPublishingStatusText(`Doküman yükleniyor (${i + 1}/${projectDocumentItems.length})...`);
          const url = await uploadFileToServer(item.file, firebaseUser.idToken, 'projects');
          finalDocs.push({ ...item.doc, url });
        } else if (item.doc.url) {
          finalDocs.push(item.doc);
        }
      }

      // 4. Proje Sunum Videosunu Yükle (R2 'presentation' klasörü)
      let finalPresentationVideoUrl: string | null = null;
      if (spotVideoItem?.file) {
        setPublishingStatusText('Proje sunum videosu yükleniyor...');
        finalPresentationVideoUrl = await uploadFileToServer(spotVideoItem.file, firebaseUser.idToken, 'spot', (pct) => {
          setPublishingProgress(75 + Math.round(pct * 0.2));
        });
      } else if (spotVideoItem?.previewUrl && !spotVideoItem.previewUrl.startsWith('blob:')) {
        finalPresentationVideoUrl = spotVideoItem.previewUrl;
      }

      setPublishingProgress(95);
      setPublishingStatusText('Projeniz yayımlanıyor...');

      const techStack = techStackInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${firebaseUser.idToken}` },
        body: JSON.stringify({
          title: projectTitle,
          description: projectDesc,
          faculty: projectFaculty,
          fakulte: projectFaculty,
          imageUrls: finalImageUrls,
          coverImageUrl: finalImageUrls[0] || null,
          bannerImageUrl: finalBannerUrl,
          githubUrl: githubUrl.trim() || null,
          figmaUrl: figmaUrl.trim() || null,
          demoUrl: demoUrl.trim() || null,
          status: status,
          techStack: techStack,
          tags: tagsArray,
          contributors: selectedContributors.map((c) => c.id),
          presentationVideoUrl: finalPresentationVideoUrl,
          spotVideoUrl: finalPresentationVideoUrl,
          documentFiles: finalDocs,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast('Projeniz başarıyla paylaşıldı!', 'success');
        setShowProjectModal(false);
        resetProjectForm();
        const projectData = data.project || data;
        window.dispatchEvent(
          new CustomEvent('project-created', {
            detail: {
              ...projectData,
              author: projectData.author || {
                id: dbUser?.id,
                username: dbUser?.username,
                display_name: dbUser?.display_name,
                avatar_url: dbUser?.avatar_url,
                role: dbUser?.role,
              },
            },
          })
        );
      } else {
        const data = await res.json();
        setProjectError(data.error || 'Proje paylaşılamadı.');
      }
    } catch (err: any) {
      console.error('Publish error:', err);
      setProjectError('Yükleme hatası: ' + (err?.message || 'Sunucuya bağlanılamadı.'));
    } finally {
      setIsPublishingProject(false);
      setPublishingProgress(null);
    }
  };

  return (
    <>
      {/* Gönderi Paylaş Modal */}
      {showPostModal && isAuthenticated && dbUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto overscroll-contain"
          data-lenis-prevent="true"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPostModal(false); }}
        >
          <div
            className="w-full sm:max-w-4xl bg-card border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 overflow-hidden my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <PostCreateForm
              onCancel={() => setShowPostModal(false)}
              onSuccess={(newPost) => {
                toast('Gönderiniz başarıyla paylaşıldı!', 'success');
                setShowPostModal(false);
                window.dispatchEvent(new CustomEvent('post-created', { detail: newPost }));
              }}
            />
          </div>
        </div>
      )}

      {/* YENİLENMİŞ PROJE EKLEME MODALI (SİTE TEMASI VE FONTLARINA TAM UYUMLU) */}
      {showProjectModal && isAuthenticated && dbUser && (
        <AnimatePresence>
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto overscroll-contain"
            data-lenis-prevent="true"
            onClick={(e) => { if (e.target === e.currentTarget) { setShowProjectModal(false); resetProjectForm(); } }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-2xl bg-card border border-border text-foreground rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[88vh] sm:max-h-[90vh] flex flex-col relative my-0 sm:my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* BACKDROP GLOW EFFECTS */}
              <div className="absolute -top-32 -left-32 w-64 h-64 bg-brand-primary/10 rounded-full blur-3xl pointer-events-none" />

              {/* MODAL HEADER */}
              <div className="p-4 sm:p-5 px-5 sm:px-6 border-b border-border flex items-center justify-between flex-shrink-0 relative z-10 bg-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-brand-primary/10 border border-brand-primary/30 flex items-center justify-center text-brand-primary shadow-inner flex-shrink-0">
                    <FolderCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-foreground">
                      Yeni Proje Paylaş
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground">Ürettiğiniz projeyi detayları, görselleri ve tanıtım videosu ile sergileyin.</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => { setShowProjectModal(false); resetProjectForm(); }}
                  className="p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* TABS NAVIGATION */}
              <div className="flex border-b border-border bg-secondary/30 px-5 sm:px-6 pt-2 gap-2 flex-shrink-0 z-10">
                <button
                  type="button"
                  onClick={() => setProjectTab('bilgiler')}
                  className={`pb-3 px-3 sm:px-4 text-xs font-extrabold flex items-center gap-2 border-b-2 transition-all ${
                    projectTab === 'bilgiler'
                      ? 'border-brand-primary text-brand-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Genel Bilgiler</span>
                </button>
                
                <button
                  type="button"
                  onClick={() => setProjectTab('spot')}
                  className={`pb-3 px-3 sm:px-4 text-xs font-extrabold flex items-center gap-2 border-b-2 transition-all ${
                    projectTab === 'spot'
                      ? 'border-brand-primary text-brand-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Video className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Proje Sunumu 🎥</span>
                </button>
              </div>

              {/* FORM WRAPPER */}
              <form onSubmit={handleSubmitProject} className="flex-1 flex flex-col min-h-0 relative z-10 text-xs overflow-hidden">
                {/* PUBLISHING OVERLAY SCREEN */}
                {isPublishingProject && (
                  <div className="absolute inset-0 bg-card/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in duration-200">
                    <div className="w-16 h-16 rounded-3xl bg-brand-primary/10 border border-brand-primary/30 flex items-center justify-center animate-pulse shadow-xl">
                      <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
                    </div>
                    <div className="space-y-1.5 max-w-xs">
                      <h3 className="font-extrabold text-sm text-foreground">Projeniz Yayımlanıyor 🚀</h3>
                      <p className="text-xs text-muted-foreground font-medium">{publishingStatusText || 'Görseller ve dosyalar sunucuya yükleniyor...'}</p>
                    </div>
                    {publishingProgress !== null && (
                      <div className="w-48 bg-secondary h-2 rounded-full overflow-hidden border border-border">
                        <div className="bg-brand-primary h-full transition-all duration-300" style={{ width: `${publishingProgress}%` }} />
                      </div>
                    )}
                  </div>
                )}

                {/* SCROLLABLE FORM BODY */}
                <div className="p-4 sm:p-6 space-y-5 overflow-y-auto overscroll-contain flex-1 min-h-0 touch-pan-y" style={{ WebkitOverflowScrolling: 'touch' }}>
                  {projectError && (
                    <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-xs font-semibold text-destructive animate-in fade-in duration-150">
                      {projectError}
                    </div>
                  )}

                  {/* TAB 1: GENEL BİLGİLER */}
                  {projectTab === 'bilgiler' && (
                    <div className="space-y-5 animate-in fade-in duration-150">
                      {/* KAPAK GÖRSELİ YÜKLEME (1 ADET KAPAK RESMİ) */}
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Proje Kapak Görseli * (1 Adet)
                        </label>
                        <div className="max-w-xs">
                          {projectImageItems.length > 0 ? (
                            <div className="relative aspect-video rounded-2xl overflow-hidden border border-border group shadow-lg">
                              <Image src={projectImageItems[0].previewUrl} alt="" fill sizes="300px" className="object-cover group-hover:scale-105 transition-transform duration-300" />
                              <button
                                type="button"
                                onClick={() => {
                                  if (projectImageItems[0].previewUrl.startsWith('blob:')) URL.revokeObjectURL(projectImageItems[0].previewUrl);
                                  setProjectImageItems([]);
                                }}
                                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 text-white hover:text-destructive transition-colors shadow-md backdrop-blur-xs"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <label className="aspect-video rounded-2xl border-2 border-dashed border-brand-primary/40 hover:border-brand-primary bg-brand-primary/5 hover:bg-brand-primary/10 cursor-pointer flex flex-col items-center justify-center gap-1.5 transition-all duration-200 group">
                              <div className="p-2.5 rounded-xl bg-brand-primary/10 text-brand-primary group-hover:scale-110 transition-transform">
                                <Plus className="w-5 h-5" />
                              </div>
                              <span className="text-xs text-brand-primary font-extrabold uppercase">Kapak Görseli Seç</span>
                              <input type="file" accept="image/*" className="hidden" onChange={handleUploadProjectImage} />
                            </label>
                          )}
                        </div>
                      </div>

                      {/* PROJE BAŞLIĞI */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Proje Adı *
                        </label>
                        <div className="relative">
                          <FolderCode className="w-4 h-4 text-brand-primary absolute left-3.5 top-3 pointer-events-none" />
                          <input
                            type="text"
                            value={projectTitle}
                            onChange={(e) => setProjectTitle(e.target.value)}
                            placeholder="Örn: AI Destekli Ders Notu Özetleyici"
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all font-semibold"
                            maxLength={100}
                          />
                        </div>
                      </div>

                      {/* FAKÜLTE SEÇİMİ VE DURUM */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Ait Olduğu Fakülte *
                          </label>
                          <div className="relative">
                            <GraduationCap className="w-4 h-4 text-brand-primary absolute left-3.5 top-3 pointer-events-none" />
                            <select
                              value={projectFaculty}
                              onChange={(e) => setProjectFaculty(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground focus:outline-none focus:border-brand-primary transition-all appearance-none cursor-pointer font-semibold"
                            >
                              <option value="">Fakülte Seçiniz...</option>
                              {ERU_FAKULTELERI.map((f: string) => (
                                <option key={f} value={f}>{f}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Proje Durumu
                          </label>
                          <div className="relative">
                            <Clock className="w-4 h-4 text-brand-primary absolute left-3.5 top-3 pointer-events-none" />
                            <select
                              value={status}
                              onChange={(e) => setStatus(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground focus:outline-none focus:border-brand-primary transition-all appearance-none cursor-pointer font-semibold"
                            >
                              <option value="planning">Planlama Aşamasında</option>
                              <option value="in_progress">Geliştiriliyor</option>
                              <option value="completed">Tamamlandı</option>
                              <option value="archived">Arşivlendi</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* PROJE BAĞLANTILARI (GitHub, Figma, Demo) */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            GitHub / GitLab
                          </label>
                          <div className="relative">
                            <Github className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                            <input
                              type="url"
                              value={githubUrl}
                              onChange={(e) => setGithubUrl(e.target.value)}
                              placeholder="https://github.com/..."
                              className="w-full pl-9 pr-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Figma
                          </label>
                          <div className="relative">
                            <Figma className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                            <input
                              type="url"
                              value={figmaUrl}
                              onChange={(e) => setFigmaUrl(e.target.value)}
                              placeholder="https://figma.com/..."
                              className="w-full pl-9 pr-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Canlı Demo
                          </label>
                          <div className="relative">
                            <Globe className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                            <input
                              type="url"
                              value={demoUrl}
                              onChange={(e) => setDemoUrl(e.target.value)}
                              placeholder="https://..."
                              className="w-full pl-9 pr-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all"
                            />
                          </div>
                        </div>
                      </div>

                      {/* KULLANILAN TEKNOLOJİLER */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Kullanılan Teknolojiler
                        </label>
                        <div className="relative">
                          <Code className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
                          <input
                            type="text"
                            value={techStackInput}
                            onChange={(e) => setTechStackInput(e.target.value)}
                            placeholder="React, Next.js, Firebase... (Virgülle ayırın)"
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all font-medium"
                          />
                        </div>
                      </div>

                      {/* PROJE ETİKETLERİ & KONULAR */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Proje Etiketleri & Konular (#yazilim, #yapayzeka)
                        </label>
                        <div className="relative">
                          <Tag className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
                          <input
                            type="text"
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                            placeholder="yazilim, yapayzeka, otonom (Virgülle ayırın)"
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all font-medium"
                          />
                        </div>
                      </div>

                      {/* KATKIDA BULUNANLAR (EKİP ARKADAŞLARI) */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Ekip Arkadaşları / Katkıda Bulunanlar
                        </label>
                        <div className="relative">
                          <Users className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
                          <input
                            type="text"
                            value={contributorSearch}
                            onFocus={() => setIsContributorFocused(true)}
                            onBlur={() => {
                              setTimeout(() => setIsContributorFocused(false), 200);
                            }}
                            onChange={(e) => {
                              setContributorSearch(e.target.value);
                              setIsContributorFocused(true);
                            }}
                            placeholder="Ekip arkadaşı ara (@kullanici_adi)..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all font-medium"
                          />
                          
                          {isContributorFocused && contributorResults.length > 0 && (
                            <div className="absolute left-0 right-0 mt-1.5 bg-card border border-border rounded-2xl shadow-2xl z-30 max-h-[225px] overflow-y-auto overscroll-contain touch-pan-y p-1.5 space-y-1">
                              {contributorResults.map((u) => (
                                <button
                                  key={u.id}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setSelectedContributors((prev) => [...prev, u]);
                                    setContributorSearch('');
                                    setContributorResults([]);
                                    setIsContributorFocused(false);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-secondary rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                  {u.avatar_url ? (
                                    <Image src={u.avatar_url} alt={u.username} width={20} height={20} className="w-5 h-5 rounded-full object-cover" />
                                  ) : (
                                    <div className="w-5 h-5 rounded-full bg-secondary flex items-center justify-center font-bold text-[8px] uppercase">
                                      {u.username.slice(0, 2)}
                                    </div>
                                  )}
                                  <div className="truncate">
                                    <span className="font-semibold text-foreground">@{u.username}</span>
                                    {u.display_name && <span className="text-muted-foreground ml-1.5 font-normal">({u.display_name})</span>}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {selectedContributors.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {selectedContributors.map((c) => (
                              <div key={c.id} className="flex items-center gap-1.5 bg-secondary border border-border px-2.5 py-1 rounded-xl text-[11px] font-semibold text-foreground">
                                <span>@{c.username}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedContributors((prev) => prev.filter((item) => item.id !== c.id));
                                    setContributorSearch('');
                                    setContributorResults([]);
                                    setIsContributorFocused(false);
                                  }}
                                  className="hover:text-destructive text-muted-foreground transition-colors cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* BELGE & DOKÜMAN EKLEME */}
                      <div className="space-y-2 pt-1">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-amber-500">
                            <Paperclip className="w-3.5 h-3.5" />
                            Belge & Doküman Ekle (PDF, DOCX vb.)
                          </span>
                          <span className="text-[10px] text-muted-foreground font-normal lowercase">
                            (En fazla 3 adet{projectDocumentItems.length > 0 ? `, ${projectDocumentItems.length}/3 eklendi` : ''})
                          </span>
                        </label>

                        {projectDocumentItems.length > 0 && (
                          <div className="space-y-2">
                            {projectDocumentItems.map((item, idx) => (
                              <div key={idx} className="p-2.5 rounded-xl bg-secondary/50 border border-border flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <FileText className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                  <span className="text-foreground font-medium truncate">{item.doc.name}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setProjectDocumentItems((prev) => prev.filter((_, i) => i !== idx))}
                                  className="p-1 rounded-lg text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {projectDocumentItems.length < 3 && (
                          <div className="relative">
                            <input
                              type="file"
                              id="modal-doc-file-input"
                              accept=".pdf,.doc,.docx,.ppt,.pptx"
                              onChange={handleUploadProjectDocument}
                              className="hidden"
                            />
                            <label
                              htmlFor="modal-doc-file-input"
                              className="w-full p-3 rounded-2xl border border-dashed border-amber-500/40 hover:border-amber-500 bg-amber-500/5 hover:bg-amber-500/10 cursor-pointer flex items-center justify-center gap-2 text-xs font-bold text-amber-500 transition-all"
                            >
                              <UploadCloud className="w-4 h-4 text-amber-500" />
                              <span>+ PDF / DOCX / PPTX Dosyası Ekle</span>
                            </label>
                          </div>
                        )}
                      </div>

                      {/* AÇIKLAMA */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Proje Detayları & Açıklama *
                        </label>
                        <div className="relative">
                          <FileText className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
                          <textarea
                            value={projectDesc}
                            onChange={(e) => setProjectDesc(e.target.value)}
                            placeholder="Projenizde kullanılan teknolojiler, amaç ve özelliklerden bahsedin..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all min-h-[90px] resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: PROJE SUNUM VİDEOSU */}
                  {projectTab === 'spot' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                      <div className="p-4 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary space-y-1.5">
                        <div className="flex items-center gap-2 font-bold text-xs">
                          <Video className="w-4 h-4 text-brand-primary" />
                          <span>Proje Sunum Videosu 🎥</span>
                        </div>
                        <p className="text-[11px] text-brand-primary/80 leading-relaxed">
                          Projeniz için detaylı bir sunum videosu ekleyin (MP4, WebM, MOV). Video doğrudan R2 presentation klasörüne yüklenecektir.
                        </p>
                      </div>

                      {spotVideoItem ? (
                        <div className="p-4 rounded-2xl bg-secondary border border-brand-primary/40 space-y-3">
                          <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black flex items-center justify-center">
                            <video
                              src={spotVideoItem.previewUrl}
                              controls
                              playsInline
                              autoPlay
                              loop
                              muted
                              onLoadedData={(e) => {
                                e.currentTarget.muted = true;
                                e.currentTarget.play().catch(() => {});
                              }}
                              className="w-full h-full object-contain pointer-events-auto"
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              <span className="font-extrabold text-xs text-foreground">
                                Sunum Videosu Seçildi (Paylaş deyince yüklenecek)
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (spotVideoItem.previewUrl.startsWith('blob:')) URL.revokeObjectURL(spotVideoItem.previewUrl);
                                setSpotVideoItem(null);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 text-xs font-bold transition-colors flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Kaldır</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <label className="border-2 border-dashed border-brand-primary/40 hover:border-brand-primary bg-brand-primary/5 hover:bg-brand-primary/10 p-6 rounded-3xl flex flex-col items-center justify-center gap-3 cursor-pointer group transition-all text-center">
                            <div className="w-12 h-12 rounded-full bg-brand-primary/20 text-brand-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Film className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="font-extrabold text-sm text-foreground">
                                Proje Sunum Videosu Seç (MP4, WebM, MOV)
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">Maksimum 100MB video dosyası seçebilirsiniz</p>
                            </div>
                            <input type="file" accept="video/*" className="hidden" onChange={handleUploadSpotVideo} />
                          </label>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* PINNED FOOTER ACTIONS */}
                <div className="p-4 sm:p-5 px-5 sm:px-6 flex items-center justify-between border-t border-border flex-shrink-0 bg-card z-20">
                  <div className="text-[10px] sm:text-[11px] text-muted-foreground hidden xs:block">
                    {projectTab === 'bilgiler' && 'İsterseniz 2. sekmeden proje sunum videosu da ekleyebilirsiniz.'}
                    {projectTab === 'spot' && 'Proje Sunum Videosu (Opsiyonel)'}
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={() => { setShowProjectModal(false); resetProjectForm(); }}
                      className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={isPending || isPublishingProject}
                      className="px-5 sm:px-6 py-2 sm:py-2.5 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold transition-all flex items-center gap-2 shadow-md disabled:opacity-50"
                    >
                      {isPending || isPublishingProject ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Yayımlanıyor...</span>
                        </>
                      ) : (
                        <>
                          <FolderCode className="w-4 h-4" />
                          <span>Projeyi Paylaş</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        </AnimatePresence>
      )}
    </>
  );
}
