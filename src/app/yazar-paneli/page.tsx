'use client';

import { useState, useEffect, useTransition, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/providers';
import {
  LayoutDashboard,
  FileText,
  PenTool,
  Loader2,
  TrendingUp,
  Eye,
  Heart,
  BookOpen,
  Edit2,
  Trash2,
  Sparkles,
  ArrowRight,
  FolderDot,
  Upload,
  ImagePlus,
  MessageSquare,
  Rocket,
  Award,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import type { Konu } from '@/types';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-modal';
import { uploadEditorImage, uploadArticleImagesToFirebase } from '@/lib/firebase/storage-utils';
import { uploadFileToServer } from '@/lib/upload-helper';
import { FIXED_ARTICLE_CATEGORIES } from '@/lib/constants/categories';


const RichTextEditor = dynamic(() => import('@/components/editor/RichTextEditor'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 rounded-3xl border border-border bg-card p-6 flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
      <span className="text-xs font-semibold text-muted-foreground">Editör yükleniyor...</span>
    </div>
  ),
});

export default function YazarPaneliPage() {
  const router = useRouter();
  const { firebaseUser, dbUser, isLoading, isAuthenticated } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'genel-bakis' | 'yazilarim' | 'yorumlar' | 'yeni-yazi'>('genel-bakis');
  const { toast } = useToast();
  const confirm = useConfirm();

  // Author Comments state
  const [authorComments, setAuthorComments] = useState<any[]>([]);
  const [authorCommentsLoading, setAuthorCommentsLoading] = useState(false);
  const [showNonAuthorPublishModal, setShowNonAuthorPublishModal] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Stats
  const [stats, setStats] = useState({
    totalArticles: 0,
    totalViews: 0,
    totalLikes: 0,
    drafts: 0
  });

  // Articles
  const [articles, setArticles] = useState<Record<string, any>[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);

  // Topics
  const [topics, setTopics] = useState<Konu[]>([]);
  
  // Form state
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [topicId, setTopicId] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string>('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');

  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Access Control
  const isYazar = dbUser && ['yazar', 'author', 'editor', 'admin'].includes(dbUser.role);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !dbUser) {
      router.replace('/giris-yap');
      return;
    }
  }, [dbUser, isAuthenticated, isLoading, router]);

  // Fetch Author Articles
  const fetchArticles = async () => {
    if (!firebaseUser) return;
    setArticlesLoading(true);
    try {
      const res = await fetch(`/api/article?authorId=${firebaseUser.uid}&status=`, {
        headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setArticles(data);
        
        const published = data.filter((a: Record<string, any>) => a.status === 'published');
        const drafts = data.filter((a: Record<string, any>) => a.status === 'draft');
        const views = published.reduce((acc: number, curr: Record<string, any>) => acc + (curr.views_count || 0), 0);
        const likes = published.reduce((acc: number, curr: Record<string, any>) => acc + (curr.likes_count || 0), 0);
        
        setStats({
          totalArticles: published.length,
          totalViews: views,
          totalLikes: likes,
          drafts: drafts.length
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setArticlesLoading(false);
    }
  };

  // Fetch Author Comments
  const fetchAuthorComments = async () => {
    if (!firebaseUser) return;
    setAuthorCommentsLoading(true);
    try {
      const res = await fetch('/api/author/comments', {
        headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAuthorComments(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Yazar yorumları yükleme hatası:', e);
    } finally {
      setAuthorCommentsLoading(false);
    }
  };

  useEffect(() => {
    if (firebaseUser && activeTab === 'yorumlar') {
      fetchAuthorComments();
    }
  }, [firebaseUser, activeTab]);

  // Fetch Topics
  useEffect(() => {
    fetch('/api/topics')
      .then((res) => res.json())
      .then((data) => setTopics(data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      fetchArticles();
    }
  }, [firebaseUser, activeTab]);

  // LocalStorage Key Helper
  const getDraftKey = (artId: string | null) => `zr_author_draft_${artId || 'new'}`;

  // Automatically restore form fields from localStorage when entering editor or changing article
  useEffect(() => {
    if (activeTab !== 'yeni-yazi') return;

    try {
      const key = getDraftKey(editingArticleId);
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.title !== undefined) setTitle(parsed.title);
          if (parsed.content !== undefined) setContent(parsed.content);
          if (parsed.excerpt !== undefined) setExcerpt(parsed.excerpt);
          if (parsed.coverImage !== undefined) setCoverImage(parsed.coverImage);
          if (parsed.topicId !== undefined) setTopicId(parsed.topicId);
          if (parsed.status !== undefined) setStatus(parsed.status);
        }
      }
    } catch (e) {
      console.error('LocalStorage taslak okuma hatası:', e);
    }
  }, [activeTab, editingArticleId]);



  // Cover image upload state & handlers
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverProgress, setCoverProgress] = useState(0);

  const handleFileDirectUpload = async (file: File) => {
    try {
      setCoverUploading(true);
      setCoverProgress(20);

      const url = await uploadFileToServer(file, firebaseUser?.idToken, 'covers', (pct) => {
        setCoverProgress(pct);
      });

      if (url) {
        setCoverImage(url);
        toast('Kapak görseli başarıyla yüklendi.', 'success');
      }
    } catch (err: any) {
      console.error('Kapak görseli yükleme hatası:', err);
      toast('Kapak görseli yüklenemedi: ' + (err?.message || 'Bilinmeyen hata'), 'error');
    } finally {
      setCoverUploading(false);
      setCoverProgress(0);
    }
  };


  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleFileDirectUpload(file);
    e.target.value = '';
  };

  const [appStatus, setAppStatus] = useState<'none' | 'pending' | 'approved' | 'rejected'>('none');

  useEffect(() => {
    if (firebaseUser?.idToken) {
      fetch('/api/author/apply', {
        headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.basvuru?.status) {
            setAppStatus(data.basvuru.status);
          }
        })
        .catch(() => {});
    }
  }, [firebaseUser]);

  const executeSave = async (targetStatus: 'draft' | 'published') => {
    if (targetStatus === 'draft') {
      try {
        const key = getDraftKey(editingArticleId);
        const draftPayload = {
          title: title.trim() || 'İsimsiz Taslak',
          content,
          excerpt,
          coverImage,
          topicId,
          tags,
          status: 'draft',
          savedAt: new Date().toISOString()
        };
        localStorage.setItem(key, JSON.stringify(draftPayload));
        localStorage.setItem('zr_author_draft_new', JSON.stringify(draftPayload));
        setAutoSaveStatus('saved');
        setLastSavedAt(new Date());
        toast('Taslağınız başarıyla cihazınıza kaydedildi.', 'success');
      } catch (err) {
        console.error('Yerel taslak kaydetme hatası:', err);
        toast('Taslak cihaza kaydedilirken hata oluştu.', 'error');
      }
      return;
    }

    if (!isYazar) {
      toast('Makale yayınlama yetkisi onaylı yazarlara aittir. Yazar başvurusuna yönlendiriliyorsunuz.', 'info');
      router.push('/basvuru');
      return;
    }

    if (targetStatus === 'published') {
      if (!title.trim() || title.trim() === 'İsimsiz Taslak') {
        const msg = 'Yayınlamak için lütfen geçerli bir yazı başlığı girin.';
        setError(msg);
        toast(msg, 'error');
        return;
      }
      if (!topicId) {
        const msg = 'Yayınlamak için lütfen bir kategori / konu seçin.';
        setError(msg);
        toast(msg, 'error');
        return;
      }
      if (!content || !content.trim() || content === '<p></p>' || content === '{"type":"doc","content":[{"type":"paragraph"}]}') {
        const msg = 'Yayınlamak için lütfen makale içeriğinizi yazın.';
        setError(msg);
        toast(msg, 'error');
        return;
      }
    }


    setError('');
    setSuccess('');
    
    startTransition(async () => {
      try {
        toast('Görseller kontrol ediliyor ve makaleniz yayına alınıyor...', 'info');
        const { coverImage: finalCoverImage, content: finalContent } = await uploadArticleImagesToFirebase(
          coverImage,
          content,
          (msg) => toast(msg, 'info')
        );

        const payload = {
          id: editingArticleId || undefined,
          title: title.trim() || 'İsimsiz Taslak',
          content: finalContent,
          excerpt,
          coverImage: finalCoverImage,
          topicId: topicId || undefined,
          tags,
          status: targetStatus
        };

        const res = await fetch('/api/article', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${firebaseUser?.idToken}`
          },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok) {
          try {
            localStorage.removeItem(getDraftKey(editingArticleId));
            localStorage.removeItem('zr_author_draft_new');
          } catch (e) {}

          toast('🎉 Makaleniz başarıyla yayınlandı!', 'success');
          setEditingArticleId(null);
          setTitle('');
          setContent('');
          setExcerpt('');
          setCoverImage('');
          setTopicId('');
          setTags([]);
          setTagInput('');
          setStatus('draft');
          setAutoSaveStatus('idle');
          setLastSavedAt(null);
          
          setActiveTab('yazilarim');
          fetchArticles();
        } else {
          setError(data.error || 'İşlem başarısız oldu.');
          toast(data.error || 'Makale yayınlanırken bir hata oluştu.', 'error');
        }
      } catch (err) {
        setError('Bir bağlantı hatası oluştu.');
        toast('Bir bağlantı hatası oluştu.', 'error');
      }
    });
  };

  const handleEdit = (article: Record<string, any>) => {
    setEditingArticleId(article.id);
    setTitle(article.title || '');
    setContent(article.content || '');
    setExcerpt(article.summary || article.excerpt || '');
    setCoverImage(article.cover_image_url || article.cover_image || '');

    const categorySlugs = new Set(FIXED_ARTICLE_CATEGORIES.map((c) => c.slug));
    const categoryIds = new Set(FIXED_ARTICLE_CATEGORIES.map((c) => c.id));

    let mainCategory = article.topicId || article.topic_id || '';

    if (!mainCategory && Array.isArray(article.article_topics)) {
      const match = article.article_topics.find((at: any) => {
        const slugVal = at.topics?.slug || at.topics?.name;
        return slugVal && (categorySlugs.has(slugVal) || categoryIds.has(slugVal));
      });
      if (match) {
        mainCategory = match.topics.slug || match.topics.name;
      }
    }
    setTopicId(mainCategory ? mainCategory.toString() : '');

    let extractedTags: string[] = [];
    if (Array.isArray(article.tags) && article.tags.length > 0) {
      extractedTags = article.tags.map((t: string) => (t.startsWith('#') ? t : `#${t}`));
    } else if (Array.isArray(article.article_topics)) {
      extractedTags = article.article_topics
        .filter((at: any) => {
          const slugVal = at.topics?.slug || at.topics?.name;
          return slugVal && !categorySlugs.has(slugVal) && !categoryIds.has(slugVal);
        })
        .map((at: any) => (at.topics?.name?.startsWith('#') ? at.topics.name : `#${at.topics?.name}`))
        .filter(Boolean);
    }
    setTags(extractedTags);

    setStatus(article.status || 'draft');
    setAutoSaveStatus('saved');
    setLastSavedAt(new Date(article.updated_at || Date.now()));

    // Clear stale draft in localStorage for this article so it doesn't overwrite DB values
    try {
      localStorage.removeItem(getDraftKey(article.id));
    } catch {}

    setActiveTab('yeni-yazi');
  };


  const handleDelete = async (id: string) => {
    const confirmed = await confirm({
      title: 'Makaleyi Sil',
      message: 'Bu makaleyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/article?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${firebaseUser?.idToken}` }
      });
      if (res.ok) {
        setArticles(articles.filter((a) => a.id !== id));
        fetchArticles();
        toast('Makale başarıyla silindi.', 'success');
      } else {
        toast('Silme işlemi başarısız oldu.', 'error');
      }
    } catch (e) {
      console.error(e);
      toast('Bir hata oluştu.', 'error');
    }
  };

  if (!isMounted || isLoading || !dbUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Yazar Olmayan Kullanıcılar İçin Bilgilendirme ve Yazarlığın Avantajları Kartı */}
      {!isYazar && (
        <div className="mb-8 p-6 rounded-3xl bg-gradient-to-br from-brand-primary/10 via-secondary/60 to-card border border-brand-primary/30 shadow-md space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-primary/20 text-brand-primary border border-brand-primary/30">
                  {appStatus === 'pending' ? '📌 BAŞVURU İNCELENİYOR' : '✍️ DOKÜMAN & YAZI EDİTÖRÜ MODU'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground">
                {appStatus === 'pending'
                  ? 'Yazar Başvurunuz İnceleme Aşamasında'
                  : 'ideora\'da Yazarlık Yapın, Fikirlerinizi Yayınlayın!'}
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                Bu stüdyoyu kişisel metinlerinizi hazırlamak, zengin TipTap araçlarıyla düzenlemek ve PDF/Word formatında indirmek için özgürce kullanabilirsiniz. Yazılarınızı ideora platformunda yayınlamak için yazar olmanız yeterlidir.
              </p>
            </div>

            <div className="shrink-0">
              {appStatus === 'pending' ? (
                <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-bold flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Başvurunuz Değerlendiriliyor</span>
                </div>
              ) : (
                <button
                  onClick={() => router.push('/basvuru')}
                  className="px-5 py-2.5 rounded-xl bg-brand-primary text-white text-xs font-bold hover:bg-brand-primary-hover transition-all shadow-lg hover:shadow-brand-primary/25 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Yazar Başvurusu Yap →</span>
                </button>
              )}
            </div>
          </div>

          {/* Yazarlığın Avantajları */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-border/60">
            <div className="p-3 bg-card/60 rounded-2xl border border-border/50 text-xs space-y-1">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <Rocket className="w-3.5 h-3.5 text-brand-primary" /> Geniş Okur Kitlesi
              </div>
              <p className="text-[11px] text-muted-foreground">Yazılarınız binlerce akademisyen ve öğrenciye ulaşır.</p>
            </div>
            <div className="p-3 bg-card/60 rounded-2xl border border-border/50 text-xs space-y-1">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-purple-400" /> Prestijli Profil
              </div>
              <p className="text-[11px] text-muted-foreground">Keşfet ve öne çıkan yazarlar arasında yer alırsınız.</p>
            </div>
            <div className="p-3 bg-card/60 rounded-2xl border border-border/50 text-xs space-y-1">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Detaylı İstatistikler
              </div>
              <p className="text-[11px] text-muted-foreground">Okunma, beğeni ve yorum verilerinizi anlık takip edin.</p>
            </div>
            <div className="p-3 bg-card/60 rounded-2xl border border-border/50 text-xs space-y-1">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-amber-400" /> Gelişmiş Editör
              </div>
              <p className="text-[11px] text-muted-foreground">TipTap, resim formatlama ve dışa aktarım araçları.</p>
            </div>
          </div>
        </div>
      )}
      {/* Üst Kısım */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-border/80 mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            Yazar Paneli <span className="text-brand-primary">✍️</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kampüs için bilgi üretin, taslaklarınızı düzenleyin ve istatistiklerinizi inceleyin.
          </p>
        </div>
        
        {/* Sekmeler */}
        <div className="flex gap-1.5 p-1 bg-secondary rounded-xl w-fit border border-border/60 flex-wrap">
          <button
            onClick={() => { setActiveTab('genel-bakis'); setEditingArticleId(null); }}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'genel-bakis'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Genel Bakış
          </button>
          <button
            onClick={() => { setActiveTab('yazilarim'); setEditingArticleId(null); }}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'yazilarim'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Yazılarım
          </button>
          <button
            onClick={() => { setActiveTab('yorumlar'); setEditingArticleId(null); }}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'yorumlar'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Yorumlar ({authorComments.length})
          </button>
          <button
            onClick={() => {
              setActiveTab('yeni-yazi');
              if (!editingArticleId) {
                // Clear form
                setTitle('');
                setContent('');
                setExcerpt('');
                setCoverImage('');
                setTopicId('');
                setStatus('draft');
              }
            }}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'yeni-yazi'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            {editingArticleId ? 'Yazıyı Düzenle' : 'Yeni Yazı'}
          </button>
        </div>
      </div>

      {/* İçerik */}
      <div>
        
        {/* ─── GENEL BAKIŞ TAB ──────────────────────────────── */}
        {activeTab === 'genel-bakis' && (
          <div className="space-y-8">
            {/* İstatistik Kartları */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-card border border-border rounded-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-brand-primary/10 to-transparent rounded-full -mr-5 -mt-5 transition-transform duration-500 group-hover:scale-110" />
                <BookOpen className="w-5 h-5 text-brand-primary mb-3" />
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Yayınlanan Yazı</p>
                <h3 className="text-3xl font-black mt-1">{stats.totalArticles}</h3>
              </div>

              <div className="p-5 bg-card border border-border rounded-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-purple-500/10 to-transparent rounded-full -mr-5 -mt-5 transition-transform duration-500 group-hover:scale-110" />
                <Eye className="w-5 h-5 text-purple-400 mb-3" />
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Toplam Okunma</p>
                <h3 className="text-3xl font-black mt-1">{stats.totalViews}</h3>
              </div>

              <div className="p-5 bg-card border border-border rounded-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-full -mr-5 -mt-5 transition-transform duration-500 group-hover:scale-110" />
                <Heart className="w-5 h-5 text-emerald-400 mb-3" />
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Toplam Beğeni</p>
                <h3 className="text-3xl font-black mt-1">{stats.totalLikes}</h3>
              </div>

              <div className="p-5 bg-card border border-border rounded-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-500/10 to-transparent rounded-full -mr-5 -mt-5 transition-transform duration-500 group-hover:scale-110" />
                <FileText className="w-5 h-5 text-amber-400 mb-3" />
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Taslaklar</p>
                <h3 className="text-3xl font-black mt-1">{stats.drafts}</h3>
              </div>
            </div>

            {/* Bilgilendirme ve Hızlı Link */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-8 p-6 bg-gradient-to-br from-secondary/50 via-secondary/20 to-card border border-border rounded-3xl relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-brand-primary/5 to-transparent rounded-full -mr-10 -mt-10" />
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4.5 h-4.5 text-brand-primary" />
                    <span className="text-xs font-bold uppercase tracking-widest text-brand-primary">Yazarlık İpuçları</span>
                  </div>
                  <h3 className="text-xl font-bold max-w-lg mb-2">
                    Kampüsün sesi olun, fikirlerinizi özgürce aktarın.
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
                    Kampüs'ndeki arkadaşlarınızın okuması için akademik araştırmalar, projelerinizin detaylarını veya kampüs tecrübelerinizi yazabilirsiniz. TipTap editörü sayesinde görseller ekleyerek yazılarınızı zenginleştirin.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('yeni-yazi')}
                  className="flex items-center gap-2 text-xs font-bold text-brand-primary hover:underline mt-6 group"
                >
                  Yeni Bir Yazı Kaleme Al →
                </button>
              </div>

              <div className="md:col-span-4 p-6 bg-card border border-border rounded-3xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-4.5 h-4.5 text-purple-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-purple-400">Etki Oranı</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2">Okunma Kitlesi</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Yazılarınız ne kadar çok kişi tarafından okunursa, yazar profiliniz "Keşfet" sekmesinde o kadar üst sıralarda listelenir.
                  </p>
                </div>
                <div className="pt-4 border-t border-border mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Profil Sıralamanız</span>
                  <span className="font-bold text-foreground">Aktif Yazar</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── YAZILARIM TAB ────────────────────────────────── */}
        {activeTab === 'yazilarim' && (
          <div className="space-y-4">
            {articlesLoading ? (
              <div className="py-20 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
              </div>
            ) : articles.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-border rounded-3xl">
                <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Henüz bir yazı kaleme almadınız.</p>
                <button
                  onClick={() => setActiveTab('yeni-yazi')}
                  className="mt-4 px-4 py-2 bg-secondary border border-border rounded-xl text-xs font-bold hover:bg-secondary/80 transition-all"
                >
                  İlk Yazını Yaz
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {articles.map((art) => (
                  <div
                    key={art.id}
                    className="p-5 bg-card border border-border rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-border/80 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base text-foreground leading-snug">
                          {art.title}
                        </h3>
                        <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                          art.status === 'published'
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                        }`}>
                          {art.status === 'published' ? 'Yayınlandı' : 'Taslak'}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1 max-w-xl">
                        {art.summary || art.excerpt || 'Özet girilmedi.'}
                      </p>
                      <div className="flex items-center gap-3 pt-1 text-[10px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3 text-purple-400" /> {art.views_count || 0} okuma
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3 text-red-500 fill-red-500" /> {art.likes_count || 0} beğeni
                        </span>
                        <span>•</span>
                        <span>Oluşturulma: {new Date(art.created_at).toLocaleDateString('tr-TR')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <button
                        onClick={() => handleEdit(art)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-secondary border border-border text-xs font-semibold hover:bg-secondary/85 text-foreground transition-all"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Düzenle
                      </button>
                      <button
                        onClick={() => handleDelete(art.id)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/20 text-xs font-semibold hover:bg-destructive/15 text-destructive transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Sil
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── YORUMLAR TAB ─────────────────────────────────── */}
        {activeTab === 'yorumlar' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div>
                <h2 className="text-lg font-bold text-foreground">Yazılarıma Gelen Yorumlar</h2>
                <p className="text-xs text-muted-foreground">Makalelerinize okuyucular tarafından yapılan tüm geri bildirimler.</p>
              </div>
            </div>

            {authorCommentsLoading ? (
              <div className="py-16 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
              </div>
            ) : authorComments.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border rounded-3xl space-y-2">
                <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="text-sm font-semibold text-foreground">Henüz makalelerinize bir yorum yapılmadı.</p>
                <p className="text-xs text-muted-foreground">Yazılarınızı paylaştıkça okuyucu yorumları burada görüntülenecektir.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {authorComments.map((comment) => (
                  <div
                    key={comment.id}
                    className="p-5 bg-card border border-border rounded-2xl flex flex-col sm:flex-row items-start justify-between gap-4 hover:border-border/80 transition-all shadow-sm"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-foreground">
                          {comment.author?.display_name || comment.author?.username || 'Kullanıcı'}
                        </span>
                        {comment.author?.username && (
                          <span className="text-[10px] text-muted-foreground">@{comment.author.username}</span>
                        )}
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(comment.created_at).toLocaleDateString('tr-TR')}
                        </span>
                      </div>

                      <p className="text-xs text-foreground/90 bg-secondary/30 p-3 rounded-xl border border-border/40 whitespace-pre-wrap">
                        "{comment.content}"
                      </p>

                      {comment.article && (
                        <div className="flex items-center gap-1.5 text-xs text-brand-primary">
                          <FileText className="w-3.5 h-3.5" />
                          <span className="text-muted-foreground">Makale:</span>
                          <Link href={`/makale/${comment.article.slug}`} className="font-bold hover:underline line-clamp-1">
                            {comment.article.title}
                          </Link>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={async () => {
                        if (!firebaseUser) return;
                        try {
                          const res = await fetch(`/api/article/comments?id=${comment.id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
                          });
                          if (res.ok) {
                            setAuthorComments((prev) => prev.filter((c) => c.id !== comment.id));
                            toast('Yorum silindi.', 'success');
                          }
                        } catch (e) {
                          toast('Yorum silinemedi.', 'error');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold hover:bg-destructive/20 transition-all flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Sil
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── YENİ YAZI TAB ────────────────────────────────── */}
        {activeTab === 'yeni-yazi' && (
          <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-6">
            
            {error && (
              <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
                {error}
              </div>
            )}
            
            {success && (
              <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs font-semibold">
                {success}
              </div>
            )}

            {/* ÜST BİLGİ ALANI: SOLDA BÜYÜK KAPAK GÖRSELİ, SAĞDA BAŞLIK / KONU / ÖZET */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* SOL KISIM: Büyük Kapak Görseli Yükleme Kutusu */}
              <div className="lg:col-span-4 space-y-2">
                <label className="block text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                  KAPAK GÖRSELİ
                </label>

                <div
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const file = e.dataTransfer.files?.[0];
                    if (file && file.type.startsWith('image/')) {
                      handleFileDirectUpload(file);
                    }
                  }}
                  className="relative w-full"
                >
                  {coverUploading ? (
                    <div className="h-[250px] w-full rounded-2xl bg-secondary/50 border-2 border-dashed border-border flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
                      <span className="text-xs font-bold text-muted-foreground">Fotoğraf Yükleniyor... %{coverProgress}</span>
                    </div>
                  ) : coverImage ? (
                    <div className="relative h-[250px] w-full rounded-2xl overflow-hidden border border-border group shadow-sm bg-secondary/20">
                      <img
                        src={coverImage}
                        alt="Kapak Görseli"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px]">
                        <label className="px-3 py-2 rounded-xl bg-card/90 hover:bg-card text-foreground text-xs font-bold shadow-lg cursor-pointer flex items-center gap-1.5 transition-all">
                          <Upload className="w-3.5 h-3.5" /> Görseli Değiştir
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleCoverUpload}
                            disabled={coverUploading}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setCoverImage('')}
                          className="px-3 py-2 rounded-xl bg-destructive/90 hover:bg-destructive text-white text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Kaldır
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="h-[250px] w-full rounded-2xl border-2 border-dashed border-border hover:border-brand-primary/50 bg-secondary/30 hover:bg-secondary/50 flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all group">
                      <div className="w-14 h-14 rounded-2xl bg-brand-primary/10 group-hover:bg-brand-primary/20 text-brand-primary flex items-center justify-center mb-3 transition-colors">
                        <ImagePlus className="w-7 h-7" />
                      </div>
                      <span className="text-sm font-bold text-foreground mb-1">Kapak Görseli Yükle</span>
                      <span className="text-xs text-muted-foreground max-w-[200px]">
                        Fotoğraf seçmek için tıklayın veya görseli buraya sürükleyin
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        disabled={coverUploading}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* SAĞ KISIM: Başlık, Kategori / Konu ve Kısa Özet */}
              <div className="lg:col-span-8 space-y-4">
                
                {/* Yazı Başlığı */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                    YAZI BAŞLIĞI
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="İlgi çekici ve özgün bir başlık yazın..."
                    className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all"
                  />
                </div>

                {/* Kategori / Konu (Sabit & Çeşitli Kategoriler) */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                    KATEGORİ / KONU
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm text-foreground focus:outline-none focus:border-brand-primary transition-all"
                  >
                    <option value="">Kategori Seçin...</option>
                    {FIXED_ARTICLE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Kısa Özet (Excerpt) */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                    KISA ÖZET (EXCERPT)
                  </label>
                  <textarea
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Yazınız hakkında akışta görüntülenecek 1-2 cümlelik kısa özet (Boş bırakılırsa içerikten otomatik alınır)..."
                    rows={3}
                    maxLength={200}
                    className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary resize-none transition-all"
                  />
                  <div className="text-right text-[10px] text-muted-foreground">{excerpt.length}/200</div>
                </div>

                {/* Etiketler (Maksimum 5 Adet # Etiket) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                      ETİKETLER (MAKSİMUM 5 ADET #)
                    </label>
                    <span className="text-[10px] font-bold text-muted-foreground">{tags.length}/5 Etiket</span>
                  </div>

                  {/* Mevcut Etiket Rozetleri */}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 text-xs font-bold rounded-lg border border-brand-primary/30 shadow-sm"
                        >
                          {tag.startsWith('#') ? tag : `#${tag}`}
                          <button
                            type="button"
                            onClick={() => setTags(tags.filter((_, i) => i !== idx))}
                            className="hover:text-red-600 transition-colors p-0.5 rounded"
                            title="Etiketi Kaldır"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {tags.length < 5 && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ' || e.key === ',') {
                            e.preventDefault();
                            const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
                            if (!clean) return;
                            const formatted = `#${clean}`;
                            if (tags.includes(formatted)) {
                              toast('Bu etiket zaten eklenmiş.', 'info');
                              return;
                            }
                            if (tags.length >= 5) {
                              toast('En fazla 5 etiket ekleyebilirsiniz.', 'error');
                              return;
                            }
                            setTags([...tags, formatted]);
                            setTagInput('');
                          }
                        }}
                        placeholder="Etiket yazıp Enter veya Boşluk tuşuna basın (Örn: #yazilim, #react)..."
                        className="w-full px-4 py-2.5 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
                          if (!clean) return;
                          const formatted = `#${clean}`;
                          if (tags.includes(formatted)) {
                            toast('Bu etiket zaten eklenmiş.', 'info');
                            return;
                          }
                          if (tags.length >= 5) {
                            toast('En fazla 5 etiket ekleyebilirsiniz.', 'error');
                            return;
                          }
                          setTags([...tags, formatted]);
                          setTagInput('');
                        }}
                        className="px-4 py-2.5 bg-secondary text-foreground hover:bg-secondary/80 font-semibold text-xs rounded-xl border border-border transition-all"
                      >
                        Ekle
                      </button>
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* İçerik (Zengin Metin Editörü) */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                YAZI İÇERİĞİ (ZENGİN METİN EDİTÖRÜ)
              </label>
              <RichTextEditor
                value={content}
                onChange={setContent}
                autoSaveStatus={autoSaveStatus}
                lastSavedAt={lastSavedAt}
                onPublish={() => executeSave('published')}
                onSaveDraft={() => executeSave('draft')}
                isPending={isPending}
                publishButtonText={editingArticleId ? 'Yazıyı Güncelle' : 'Yayınla'}
                placeholder="Microsoft Word veya VS Code kalitesinde makalenizi buraya yazmaya veya Word/PDF dosyası yüklemeye başlayın..."
              />
            </div>

            {/* Alt Yardımcı Butonlar */}
            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(getDraftKey(editingArticleId));
                  } catch (e) {}
                  setTitle('');
                  setContent('');
                  setExcerpt('');
                  setCoverImage('');
                  setTopicId('');
                  setStatus('draft');
                  setEditingArticleId(null);
                  toast('Form ve yerel hafıza temizlendi.', 'info');
                }}
                className="px-4 py-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-muted-foreground hover:text-foreground transition-all"
              >
                Formu Temizle / Yeni Yazı
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('yazilarim');
                  setEditingArticleId(null);
                }}
                className="px-4 py-2 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-bold transition-all"
              >
                İptal Et
              </button>
            </div>
          </div>
        )}


      </div>

      {/* FULL SCREEN PUBLISHING LOADING MODAL OVERLAY */}
      {isPending && (
        <div className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-2xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
          {/* Ambient Glowing Backdrop */}
          <div className="absolute w-96 h-96 bg-brand-primary/20 rounded-full blur-[120px] pointer-events-none animate-pulse" />

          <div className="relative bg-card/90 border border-border/80 p-8 sm:p-10 rounded-3xl shadow-[0_0_60px_rgba(37,99,235,0.2)] flex flex-col items-center text-center max-w-md w-full space-y-6 backdrop-blur-md">

            {/* Animated Ring / Spinner Container with Site Logo */}
            <div className="relative flex items-center justify-center w-28 h-28">
              <div className="absolute inset-0 rounded-full border-4 border-brand-primary/10 border-t-brand-primary animate-spin duration-1000" />
              <div className="absolute inset-2 rounded-full border-4 border-purple-500/10 border-b-purple-500 animate-spin duration-700" />
              <div className="w-16 h-16 rounded-2xl bg-card border border-border/80 p-2.5 flex items-center justify-center shadow-lg shadow-brand-primary/30 backdrop-blur-md overflow-hidden">
                <img
                  src="/logo.png"
                  alt="ideora Logo"
                  className="w-full h-full object-contain filter drop-shadow animate-pulse"
                />
              </div>
            </div>

            {/* Title & Description */}
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                🚀 Yayına Alınıyor
              </span>
              <h3 className="text-xl font-bold text-foreground">Makaleniz Yayına Alınıyor</h3>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mx-auto">
                Görselleriniz kontrol ediliyor, kategoriler ve makale içeriğiniz hazırlanıyor...
              </p>
            </div>

            {/* Animated Status Bar */}
            <div className="w-full bg-secondary/80 rounded-full h-2 overflow-hidden border border-border">
              <div className="bg-gradient-to-r from-brand-primary via-purple-500 to-emerald-500 h-full w-full animate-pulse rounded-full" />
            </div>

            {/* Dynamic Step Badges */}
            <div className="w-full pt-1 flex flex-col gap-2 text-left text-xs font-semibold text-muted-foreground">
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-secondary/40 border border-border/50">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Görseller ve medya içerikleri yükleniyor...</span>
              </div>
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-secondary/40 border border-border/50">
                <div className="w-2 h-2 rounded-full bg-brand-primary animate-ping" />
                <span>Makaleniz veritabanına kaydediliyor ve yayına alınıyor...</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NON-AUTHOR PUBLISH MODAL */}
      {showNonAuthorPublishModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-2xl mx-auto border border-brand-primary/20">
              🚀
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="text-xl font-extrabold text-foreground">
                Yazınızı Başarıyla Hazırladınız!
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Metniniz tarayıcınıza kaydedildi. PDF ve Word (.docx) olarak indirebilirsiniz. İçeriğinizi ideora'da tüm okuyucularla buluşturmak ve yayınlamak için yazar olmanız gerekmektedir.
              </p>
            </div>

            <div className="p-4 bg-secondary/50 rounded-2xl border border-border text-xs space-y-2">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-brand-primary" /> Yazar Olmanın Ayrıcalıkları:
              </div>
              <ul className="space-y-1 text-muted-foreground pl-5 list-disc text-[11px]">
                <li>Makaleniz ideora topluluk akışında yayınlanır.</li>
                <li>Okunma, beğeni ve yorum verilerine anlık erişirsiniz.</li>
                <li>Keşfet sekmesinde öne çıkarılan yazarlar arasında yer alırsınız.</li>
              </ul>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowNonAuthorPublishModal(false);
                  router.push('/basvuru');
                }}
                className="w-full py-3 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-2"
              >
                <span>✍️ Hızlı Yazar Başvurusu Yap →</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNonAuthorPublishModal(false)}
                className="w-full py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
              >
                Düzenlemeye Devam Et
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
