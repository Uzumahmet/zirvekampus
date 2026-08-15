'use client';

import { useState, useEffect, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers';
import { useToast } from '@/components/ui/toast';
import { useModals } from '@/context/modal-context';
import { uploadFileToServer } from '@/lib/upload-helper';

import { 
  Users, Calendar, Briefcase, FolderCode, Shield, UserCheck, CheckCircle2,
  Clock, AlertTriangle, MessageSquare, ChevronRight, Sparkles, Loader2, Flag,
  PlusCircle, Edit3, Trash2, Check, X, ShieldAlert, FileText, Send, Building2,
  Globe, Instagram, Linkedin, Pin, Camera, ImageIcon, Share2, ExternalLink,
  ArrowRight, Search, Info
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ClubDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  university: string | null;
  category: string | null;
  vision: string | null;
  website_url: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  member_count: number;
  events_count: number;
  projects_count: number;
  announcements_count: number;
  president_id: string | null;
  user_role: string | null; // president, leader, member, alumni
  user_status: string | null; // pending, approved
  founder?: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
  president: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

interface Member {
  id: string;
  user_id: string;
  role: string;
  team_name: string | null;
  status: string;
  created_at: string;
  user: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    faculty?: string | null;
  };
}

interface Project {
  id: string;
  title: string;
  description: string | null;
  status: string;
  image_urls?: string[];
  created_at: string;
  leader?: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

interface Event {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  location: string | null;
  status?: string;
  rsvp_yes_count?: number;
  rsvp_maybe_count?: number;
  my_rsvp_status?: string | null;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  media_urls?: string[];
  is_pinned: boolean;
  created_at: string;
  author: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

export default function KulupDetayClient({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { toast } = useToast();

  const [club, setClub] = useState<ClubDetail | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const [activeTab, setActiveTab] = useState<'hakkinda' | 'projeler' | 'etkinlikler' | 'uyeler' | 'duyurular'>('hakkinda');
  const [memberSearch, setMemberSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<'upcoming' | 'past'>('upcoming');

  // Modallar / Form State'leri
  const [isApplying, setIsApplying] = useState(false);
  const [applicationReason, setApplicationReason] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  // Kapak & Logo Yükleme Modalı (Yönetici)
  const [showImageModal, setShowImageModal] = useState(false);
  const [newLogoUrl, setNewLogoUrl] = useState('');
  const [newBannerUrl, setNewBannerUrl] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  // Duyuru Ekleme Modalı
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annIsPinned, setAnnIsPinned] = useState(false);

  // Proje Ekleme Modalı
  const [showProjModal, setShowProjModal] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');

  // Etkinlik Ekleme Modalı
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLoc, setEventLoc] = useState('');

  // Düzenleme / Ayarlar Modalı
  const [showEditModal, setShowEditModal] = useState(false);
  const [editUniversity, setEditUniversity] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editVision, setEditVision] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editInstagram, setEditInstagram] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');

  const fetchClubData = async () => {
    try {
      setLoading(true);
      const token = firebaseUser?.idToken || null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const [resClub, resMembers, resProjects, resEvents, resAnn] = await Promise.all([
        fetch(`/api/clubs/${slug}`, { headers }),
        fetch(`/api/clubs/${slug}/members`, { headers }),
        fetch(`/api/clubs/${slug}/projects`, { headers }),
        fetch(`/api/clubs/${slug}/events`, { headers }),
        fetch(`/api/clubs/${slug}/announcements`, { headers }),
      ]);

      if (!resClub.ok) {
        if (resClub.status === 404) {
          router.push('/kulupler');
          return;
        }
        throw new Error('Kulüp yüklenemedi');
      }

      const clubData = await resClub.json();
      setClub(clubData.club);
      setNewLogoUrl(clubData.club?.logo_url || '');
      setNewBannerUrl(clubData.club?.banner_url || '');

      setEditUniversity(clubData.club?.university || '');
      setEditCategory(clubData.club?.category || '');
      setEditVision(clubData.club?.vision || '');
      setEditDesc(clubData.club?.description || '');
      setEditWebsite(clubData.club?.website_url || '');
      setEditInstagram(clubData.club?.instagram_url || '');
      setEditLinkedin(clubData.club?.linkedin_url || '');

      if (resMembers.ok) { const d = await resMembers.json(); setMembers(d.members || []); }
      if (resProjects.ok) { const d = await resProjects.json(); setProjects(d.projects || []); }
      if (resEvents.ok) { const d = await resEvents.json(); setEvents(d.events || []); }
      if (resAnn.ok) { const d = await resAnn.json(); setAnnouncements(d.announcements || []); }
    } catch (err) {
      console.error(err);
      toast('Kulüp bilgileri alınamadı.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubData();
  }, [slug, firebaseUser]);

  // Başvuru Yapma
  const handleApply = async () => {
    if (!firebaseUser) {
      toast('Başvuru yapmak için giriş yapmalısınız.', 'warning');
      return;
    }
    try {
      setSubmittingApp(true);
      const res = await fetch(`/api/clubs/${slug}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({ role: 'member', status: 'pending' })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Başvuru başarısız');

      toast('Kulüp üyeliği başvurunuz alındı.', 'success');
      setIsApplying(false);
      fetchClubData();
    } catch (err: any) {
      toast(err.message || 'Başvuru yapılamadı', 'error');
    } finally {
      setSubmittingApp(false);
    }
  };

  // Kulüpten Ayrılma
  const handleLeaveClub = async () => {
    if (!firebaseUser || !club) return;
    if (!confirm('Kulüpten ayrılmak istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`/api/clubs/${slug}/members?userId=${firebaseUser.uid}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${firebaseUser.idToken}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ayrılma işlemi başarısız');
      toast('Kulüpten ayrıldınız.', 'info');
      fetchClubData();
    } catch (err: any) {
      toast(err.message || 'Hata oluştu', 'error');
    }
  };

  // LCV (RSVP) Kaydı
  const handleRsvp = async (eventId: string, rsvpStatus: 'yes' | 'no' | 'maybe') => {
    if (!firebaseUser) {
      toast('Etkinliğe katılım bildirmek için giriş yapmalısınız.', 'warning');
      return;
    }
    try {
      const res = await fetch(`/api/clubs/${slug}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({ action: 'rsvp', eventId, rsvpStatus })
      });
      if (!res.ok) throw new Error('Katılım kaydedilemedi');
      toast('Katılım durumunuz güncellendi.', 'success');
      fetchClubData();
    } catch (err: any) {
      toast(err.message || 'Hata oluştu', 'error');
    }
  };

  // Yeni Duyuru Yayınlama
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/clubs/${slug}/announcements`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${firebaseUser.idToken}`
          },
          body: JSON.stringify({ title: annTitle, content: annContent, isPinned: annIsPinned })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Duyuru eklenemedi');
        toast('Duyuru başarıyla yayınlandı!', 'success');
        setShowAnnModal(false);
        setAnnTitle('');
        setAnnContent('');
        setAnnIsPinned(false);
        fetchClubData();
      } catch (err: any) {
        toast(err.message || 'Hata oluştu', 'error');
      }
    });
  };

  // Duyuru Silme
  const handleDeleteAnnouncement = async (annId: string) => {
    if (!firebaseUser) return;
    if (!confirm('Bu duyuruyu silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`/api/clubs/${slug}/announcements?announcementId=${annId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${firebaseUser.idToken}` }
      });
      if (!res.ok) throw new Error('Duyuru silinemedi');
      toast('Duyuru silindi.', 'success');
      fetchClubData();
    } catch (err: any) {
      toast(err.message || 'Hata oluştu', 'error');
    }
  };

  // Yeni Proje Ekleme
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/clubs/${slug}/projects`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${firebaseUser.idToken}`
          },
          body: JSON.stringify({ title: projTitle, description: projDesc })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Proje eklenemedi');
        toast('Proje başarıyla eklendi!', 'success');
        setShowProjModal(false);
        setProjTitle('');
        setProjDesc('');
        fetchClubData();
      } catch (err: any) {
        toast(err.message || 'Hata oluştu', 'error');
      }
    });
  };

  // Yeni Etkinlik Ekleme
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/clubs/${slug}/events`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${firebaseUser.idToken}`
          },
          body: JSON.stringify({ title: eventTitle, description: eventDesc, eventDate, location: eventLoc })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Etkinlik oluşturulamadı');
        toast('Etkinlik oluşturuldu!', 'success');
        setShowEventModal(false);
        setEventTitle('');
        setEventDesc('');
        setEventDate('');
        setEventLoc('');
        fetchClubData();
      } catch (err: any) {
        toast(err.message || 'Hata oluştu', 'error');
      }
    });
  };

  // Kulüp Bilgilerini Kaydetme
  const handleSaveClubInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/clubs/${slug}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${firebaseUser.idToken}`
          },
          body: JSON.stringify({
            university: editUniversity,
            category: editCategory,
            vision: editVision,
            description: editDesc,
            websiteUrl: editWebsite,
            instagramUrl: editInstagram,
            linkedinUrl: editLinkedin,
            logoUrl: newLogoUrl,
            bannerUrl: newBannerUrl
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Kulüp bilgileri güncellenemedi');
        toast('Kulüp bilgileri güncellendi!', 'success');
        setShowEditModal(false);
        setShowImageModal(false);
        fetchClubData();
      } catch (err: any) {
        toast(err.message || 'Hata oluştu', 'error');
      }
    });
  };

  // Logo Yükleme
  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setIsUploadingLogo(true);
    try {
      const url = await uploadFileToServer(file, firebaseUser.idToken, 'clubs');
      setNewLogoUrl(url);
      toast('Logo yüklendi. Değişiklikleri kaydetmeyi unutmayın.', 'info');
    } catch (err: any) {
      toast('Logo yüklenemedi: ' + err.message, 'error');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  // Banner Yükleme
  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setIsUploadingBanner(true);
    try {
      const url = await uploadFileToServer(file, firebaseUser.idToken, 'clubs');
      setNewBannerUrl(url);
      toast('Kapak resmi yüklendi. Değişiklikleri kaydetmeyi unutmayın.', 'info');
    } catch (err: any) {
      toast('Kapak resmi yüklenemedi: ' + err.message, 'error');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-xs text-muted-foreground font-semibold">Kulüp sayfası yükleniyor...</p>
      </div>
    );
  }

  if (!club) return null;

  const isPresident = club.user_role === 'president';
  const isLeader = club.user_role === 'leader' || isPresident;
  const isMember = club.user_status === 'approved';
  const isPendingMember = club.user_status === 'pending';

  const approvedMembers = members.filter(m => m.status === 'approved');
  const filteredMembers = approvedMembers.filter(m => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return (
      m.user?.username?.toLowerCase().includes(q) ||
      m.user?.display_name?.toLowerCase().includes(q) ||
      m.team_name?.toLowerCase().includes(q) ||
      m.role?.toLowerCase().includes(q)
    );
  });

  const now = new Date();
  const upcomingEvents = events.filter(e => new Date(e.event_date) >= now);
  const pastEvents = events.filter(e => new Date(e.event_date) < now);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 space-y-6">
      
      {/* ─── LINKEDIN STYLE HEADER BANNER & INFO CARD ─── */}
      <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-lg relative">
        {/* Banner Görseli */}
        <div className="relative h-44 sm:h-64 w-full bg-gradient-to-r from-blue-900/60 via-purple-900/60 to-slate-900 overflow-hidden">
          {club.banner_url ? (
            <Image src={club.banner_url} alt={club.name} fill className="object-cover" priority />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/30 via-purple-600/20 to-slate-900" />
          )}
          
          {/* Yönetici için Kapak Resmi Düzenleme Butonu */}
          {isLeader && (
            <button
              onClick={() => setShowImageModal(true)}
              className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md text-white text-xs font-bold hover:bg-black/80 transition-all border border-white/20 shadow-md"
            >
              <Camera className="w-4 h-4" /> Kapak / Logo Düzenle
            </button>
          )}
        </div>

        {/* Header Detay İçeriği */}
        <div className="px-6 sm:px-8 pb-6 sm:pb-8 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 -mt-16 sm:-mt-20 mb-6">
            
            {/* Logo + Temel Tanımlamalar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 sm:gap-6">
              <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-3xl border-4 border-background overflow-hidden bg-card shadow-2xl shrink-0">
                {club.logo_url ? (
                  <Image src={club.logo_url} alt={club.name} fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-brand-primary font-black text-3xl sm:text-4xl bg-secondary">
                    {club.name.substring(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
                    {club.name}
                  </h1>
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resmi Kulüp
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {club.category && (
                    <span className="px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary font-bold">
                      🏷️ {club.category}
                    </span>
                  )}
                  {club.university && (
                    <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 font-bold flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {club.university}
                    </span>
                  )}
                </div>

                {club.vision && (
                  <p className="text-xs text-muted-foreground font-medium italic max-w-xl">
                    "{club.vision}"
                  </p>
                )}
              </div>
            </div>

            {/* Aksiyon Butonları */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              {!isMember && !isPendingMember && (
                <button
                  onClick={handleApply}
                  disabled={submittingApp}
                  className="flex-1 md:flex-initial px-6 py-3 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold shadow-md flex items-center justify-center gap-2"
                >
                  {submittingApp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Kulübe Katıl / Üye Ol
                </button>
              )}

              {isPendingMember && (
                <div className="flex-1 md:flex-initial px-5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 text-xs font-bold flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4 animate-pulse" />
                  Başvurunuz İnceleniyor
                </div>
              )}

              {isMember && (
                <div className="flex items-center gap-2">
                  <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-bold flex items-center justify-center gap-2">
                    <UserCheck className="w-4 h-4" />
                    Kulüp Üyesisiniz
                  </div>
                  {!isPresident && (
                    <button
                      onClick={handleLeaveClub}
                      className="px-3 py-2.5 rounded-2xl border border-border hover:bg-destructive/10 hover:text-destructive text-muted-foreground text-xs font-bold transition-all"
                      title="Kulüpten Ayrıl"
                    >
                      Ayrıl
                    </button>
                  )}
                </div>
              )}

              {isLeader && (
                <Link
                  href={`/kulup/${slug}/yonetim`}
                  className="flex-1 md:flex-initial px-5 py-2.5 rounded-2xl bg-secondary hover:bg-secondary/80 border border-border text-foreground text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4 text-brand-primary" />
                  Yönetim Paneli
                </Link>
              )}

              {isLeader && (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="p-2.5 rounded-2xl border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                  title="Kulüp Bilgilerini Düzenle"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* İstatistik & Sosyal Medya Şeridi */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border/60 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-6">
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Users className="w-4 h-4 text-brand-primary" />
                {club.member_count} Üye
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Calendar className="w-4 h-4 text-cyan-500" />
                {club.events_count} Etkinlik
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <FolderCode className="w-4 h-4 text-emerald-500" />
                {club.projects_count} Proje
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <FileText className="w-4 h-4 text-amber-500" />
                {club.announcements_count} Duyuru
              </span>
            </div>

            {/* Sosyal Bağlantılar */}
            <div className="flex items-center gap-3">
              {club.website_url && (
                <a href={club.website_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground transition-all">
                  <Globe className="w-4 h-4" />
                </a>
              )}
              {club.instagram_url && (
                <a href={club.instagram_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-pink-500 transition-all">
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {club.linkedin_url && (
                <a href={club.linkedin_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-blue-500 transition-all">
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── LINKEDIN STYLE NAVIGATION TABS ─── */}
      <div className="flex items-center border-b border-border overflow-x-auto no-scrollbar gap-2 sm:gap-6 pt-2">
        {[
          { key: 'hakkinda', label: 'Genel Bakış (Overview)', icon: Shield },
          { key: 'projeler', label: `Projeler (${club.projects_count})`, icon: FolderCode },
          { key: 'etkinlikler', label: `Etkinlikler (${club.events_count})`, icon: Calendar },
          { key: 'uyeler', label: `Yönetim & Üyeler (${club.member_count})`, icon: Users },
          { key: 'duyurular', label: `Duyurular & Gönderiler (${club.announcements_count})`, icon: FileText }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={cn(
                "flex items-center gap-2 py-3 px-3.5 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap",
                isActive
                  ? "border-brand-primary text-brand-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB CONTENTS ─── */}
      <div className="space-y-6">

        {/* 1. GENEL BAKIŞ (OVERVIEW) SEKMESİ */}
        {activeTab === 'hakkinda' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              
              {/* LinkedIn Şirket Sayfası Özet İstatistik Paneli */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-card border border-border space-y-1 text-center shadow-xs">
                  <p className="text-2xl font-black text-brand-primary">{club.member_count}</p>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Aktif Üye</p>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border space-y-1 text-center shadow-xs">
                  <p className="text-2xl font-black text-emerald-500">{club.projects_count}</p>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Proje</p>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border space-y-1 text-center shadow-xs">
                  <p className="text-2xl font-black text-cyan-500">{club.events_count}</p>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Etkinlik</p>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border space-y-1 text-center shadow-xs">
                  <p className="text-2xl font-black text-amber-500">{club.announcements_count}</p>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Duyuru</p>
                </div>
              </div>

              {/* Kulüp Açıklaması */}
              <div className="p-6 rounded-3xl border border-border bg-card space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                    <Info className="w-4.5 h-4.5 text-brand-primary" /> Kulüp Hakkında
                  </h3>
                  {isLeader && (
                    <button onClick={() => setShowEditModal(true)} className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1">
                      <Edit3 className="w-3.5 h-3.5" /> Düzenle
                    </button>
                  )}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {club.description || 'Kulüp açıklaması henüz eklenmemiş.'}
                </p>
              </div>

              {/* Son Duyurular Özeti */}
              <div className="p-6 rounded-3xl border border-border bg-card space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                    <FileText className="w-4.5 h-4.5 text-amber-500" /> Son Duyurular
                  </h3>
                  <button onClick={() => setActiveTab('duyurular')} className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1">
                    Tümünü Gör <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {announcements.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">Henüz yayınlanmış bir duyuru bulunmuyor.</p>
                ) : (
                  <div className="space-y-3">
                    {announcements.slice(0, 2).map((ann) => (
                      <div key={ann.id} className="p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                            {ann.is_pinned && <Pin className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />}
                            {ann.title}
                          </h4>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(ann.created_at).toLocaleDateString('tr-TR')}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {ann.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Yaklaşan Etkinlikler Özeti */}
              <div className="p-6 rounded-3xl border border-border bg-card space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                    <Calendar className="w-4.5 h-4.5 text-cyan-500" /> Yaklaşan Etkinlikler
                  </h3>
                  <button onClick={() => setActiveTab('etkinlikler')} className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1">
                    Tüm Takvimi Gör <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {upcomingEvents.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">Yakın zamanda planlanan etkinlik yok.</p>
                ) : (
                  <div className="space-y-3">
                    {upcomingEvents.slice(0, 2).map((ev) => (
                      <div key={ev.id} className="p-4 rounded-2xl bg-secondary/30 border border-border/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="space-y-1">
                          <h4 className="font-bold text-sm text-foreground">{ev.title}</h4>
                          <p className="text-xs text-muted-foreground flex items-center gap-2">
                            <span>📅 {new Date(ev.event_date).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                            {ev.location && <span>📍 {ev.location}</span>}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRsvp(ev.id, 'yes')}
                          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shrink-0"
                        >
                          Katılacağım ({ev.rsvp_yes_count || 0})
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Yan Bilgiler & Künye */}
            <div className="space-y-6">
              <div className="p-6 rounded-3xl border border-border bg-card space-y-4 shadow-xs">
                <h3 className="font-bold text-base text-foreground border-b border-border/60 pb-3">Kulüp Künyesi</h3>
                <div className="space-y-3 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span>Kulüp Başkanı:</span>
                    <span className="font-bold text-foreground">
                      {club.president ? `@${club.president.username}` : 'Belirtilmemiş'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span>Üniversite:</span>
                    <span className="font-bold text-foreground">{club.university || 'Belirtilmemiş'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span>Kategori:</span>
                    <span className="font-bold text-foreground">{club.category || 'Genel'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Aktif Üye:</span>
                    <span className="font-bold text-foreground">{club.member_count} Kişi</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. PROJELER SEKMESİ */}
        {activeTab === 'projeler' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-foreground">Kulüp Projeleri</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Kulüp üyeleri tarafından geliştirilen ve yürütülen çalışmalar.</p>
              </div>
              {isLeader && (
                <button
                  onClick={() => setShowProjModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold transition-all shadow-xs"
                >
                  <PlusCircle className="w-4 h-4" /> Yeni Proje Ekle
                </button>
              )}
            </div>

            {projects.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border rounded-3xl space-y-2">
                <FolderCode className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="text-xs font-semibold text-muted-foreground">Henüz eklenmiş proje bulunmuyor.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {projects.map((proj) => (
                  <div key={proj.id} className="p-6 rounded-3xl border border-border bg-card space-y-3 hover:border-border/80 transition-all shadow-xs">
                    <div className="flex items-start justify-between">
                      <h4 className="font-extrabold text-base text-foreground">{proj.title}</h4>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        {proj.status || 'Aktif Proje'}
                      </span>
                    </div>
                    {proj.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {proj.description}
                      </p>
                    )}
                    {proj.leader && (
                      <div className="flex items-center gap-2 pt-2 border-t border-border/40 text-xs">
                        <span className="text-muted-foreground text-[10px]">Proje Sorumlusu:</span>
                        <span className="font-semibold text-foreground">@{proj.leader.username}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. ETKİNLİKLER SEKMESİ */}
        {activeTab === 'etkinlikler' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-foreground">Etkinlik Takvimi</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Kulübün düzenlediği veya katılacağı etkinlikler.</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center bg-secondary p-1 rounded-2xl border border-border text-xs font-bold">
                  <button
                    onClick={() => setEventFilter('upcoming')}
                    className={cn("px-3 py-1.5 rounded-xl transition-all", eventFilter === 'upcoming' ? "bg-card shadow-xs text-foreground" : "text-muted-foreground")}
                  >
                    Yaklaşan ({upcomingEvents.length})
                  </button>
                  <button
                    onClick={() => setEventFilter('past')}
                    className={cn("px-3 py-1.5 rounded-xl transition-all", eventFilter === 'past' ? "bg-card shadow-xs text-foreground" : "text-muted-foreground")}
                  >
                    Geçmiş ({pastEvents.length})
                  </button>
                </div>

                {isLeader && (
                  <button
                    onClick={() => setShowEventModal(true)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold transition-all shadow-xs"
                  >
                    <PlusCircle className="w-4 h-4" /> Etkinlik Oluştur
                  </button>
                )}
              </div>
            </div>

            {(eventFilter === 'upcoming' ? upcomingEvents : pastEvents).length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border rounded-3xl space-y-2">
                <Calendar className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="text-xs font-semibold text-muted-foreground">
                  {eventFilter === 'upcoming' ? 'Yaklaşan etkinlik bulunmuyor.' : 'Geçmiş etkinlik kaydı bulunmuyor.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {(eventFilter === 'upcoming' ? upcomingEvents : pastEvents).map((ev) => (
                  <div key={ev.id} className="p-6 rounded-3xl border border-border bg-card space-y-4 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-base text-foreground">{ev.title}</h4>
                      </div>
                      {ev.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">{ev.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-muted-foreground pt-1">
                        <span>📅 {new Date(ev.event_date).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}</span>
                        {ev.location && <span>📍 {ev.location}</span>}
                      </div>
                    </div>

                    {/* LCV Butonları */}
                    <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-border pt-3 md:pt-0 md:pl-6 shrink-0">
                      <button
                        onClick={() => handleRsvp(ev.id, 'yes')}
                        className={cn(
                          "px-3.5 py-2 rounded-xl text-xs font-bold transition-all border",
                          ev.my_rsvp_status === 'yes'
                            ? "bg-emerald-500 text-white border-emerald-600 shadow-xs"
                            : "bg-secondary text-foreground hover:bg-emerald-500/10 border-border"
                        )}
                      >
                        Katılacağım ({ev.rsvp_yes_count || 0})
                      </button>
                      <button
                        onClick={() => handleRsvp(ev.id, 'maybe')}
                        className={cn(
                          "px-3.5 py-2 rounded-xl text-xs font-bold transition-all border",
                          ev.my_rsvp_status === 'maybe'
                            ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                            : "bg-secondary text-foreground hover:bg-amber-500/10 border-border"
                        )}
                      >
                        Belki ({ev.rsvp_maybe_count || 0})
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. YÖNETİM & ÜYELER SEKMESİ */}
        {activeTab === 'uyeler' && (
          <div className="space-y-6">
            {/* Arama Çubuğu */}
            <div className="relative max-w-md">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Üye adı, rol veya takım ile ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-brand-primary"
              />
            </div>

            {/* Kulüp Başkanı Öne Çıkarılmış Kart */}
            {club.president && (
              <div className="p-6 rounded-3xl border-2 border-brand-primary/30 bg-gradient-to-r from-brand-primary/5 via-purple-500/5 to-transparent space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-brand-primary flex items-center gap-1.5">
                  👑 KULÜP BAŞKANI
                </p>
                <div className="flex items-center gap-4">
                  <div className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-brand-primary/40 bg-secondary shrink-0">
                    {club.president.avatar_url ? (
                      <Image src={club.president.avatar_url} alt={club.president.username} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-sm text-foreground">
                        {club.president.username.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <Link href={`/${club.president.username}`} className="font-extrabold text-base text-foreground hover:underline">
                      {club.president.display_name || `@${club.president.username}`}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">@{club.president.username}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Yönetim Kurulu & Takım Liderleri */}
            {filteredMembers.filter(m => m.role === 'leader').length > 0 && (
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-blue-500" /> Yönetim Kurulu & Liderler
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMembers.filter(m => m.role === 'leader').map((m) => (
                    <div key={m.id} className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 flex items-center justify-between gap-3 hover:border-blue-500/40 transition-all">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-10 h-10 rounded-full bg-secondary overflow-hidden relative shrink-0 border border-border">
                          {m.user?.avatar_url ? (
                            <Image src={m.user.avatar_url} alt={m.user.username} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-xs">
                              {m.user?.username?.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="space-y-0.5 overflow-hidden">
                          <Link href={`/${m.user?.username}`} className="font-bold text-sm text-foreground hover:underline truncate block">
                            {m.user?.display_name || `@${m.user?.username}`}
                          </Link>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {m.team_name ? `Ekip: ${m.team_name}` : `@${m.user?.username}`}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 bg-blue-500/10 text-blue-600 border border-blue-500/20">
                        Yönetici
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Aktif Üyeler */}
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-500" /> Aktif Üyeler ({filteredMembers.filter(m => m.role !== 'president' && m.role !== 'leader' && m.role !== 'alumni').length})
              </h4>
              {filteredMembers.filter(m => m.role !== 'president' && m.role !== 'leader' && m.role !== 'alumni').length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 italic">Kriterlere uygun üye bulunamadı.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMembers.filter(m => m.role !== 'president' && m.role !== 'leader' && m.role !== 'alumni').map((m) => (
                    <div key={m.id} className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between gap-3 hover:border-border/80 transition-all">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-10 h-10 rounded-full bg-secondary overflow-hidden relative shrink-0 border border-border">
                          {m.user?.avatar_url ? (
                            <Image src={m.user.avatar_url} alt={m.user.username} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-xs">
                              {m.user?.username?.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="space-y-0.5 overflow-hidden">
                          <Link href={`/${m.user?.username}`} className="font-bold text-sm text-foreground hover:underline truncate block">
                            {m.user?.display_name || `@${m.user?.username}`}
                          </Link>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {m.team_name ? `Ekip: ${m.team_name}` : `@${m.user?.username}`}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 bg-secondary text-muted-foreground">
                        Üye
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mezun Üyeler (Alumni) */}
            {filteredMembers.filter(m => m.role === 'alumni').length > 0 && (
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  🎓 Mezun Üyeler (Alumni)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMembers.filter(m => m.role === 'alumni').map((m) => (
                    <div key={m.id} className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 flex items-center justify-between gap-3 hover:border-amber-500/40 transition-all">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-10 h-10 rounded-full bg-secondary overflow-hidden relative shrink-0 border border-border">
                          {m.user?.avatar_url ? (
                            <Image src={m.user.avatar_url} alt={m.user.username} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-xs">
                              {m.user?.username?.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="space-y-0.5 overflow-hidden">
                          <Link href={`/${m.user?.username}`} className="font-bold text-sm text-foreground hover:underline truncate block">
                            {m.user?.display_name || `@${m.user?.username}`}
                          </Link>
                          <p className="text-[11px] text-muted-foreground truncate">
                            @{m.user?.username}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 bg-amber-500/10 text-amber-600 border border-amber-500/20">
                        Mezun
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. DUYURULAR & GÖNDERİLER SEKMESİ */}
        {activeTab === 'duyurular' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-foreground">Duyurular & Gönderiler</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Kulüp yönetimi tarafından yayınlanan resmi açıklamalar.</p>
              </div>
              {isLeader && (
                <button
                  onClick={() => setShowAnnModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold transition-all shadow-xs"
                >
                  <PlusCircle className="w-4 h-4" /> Yeni Duyuru Paylaş
                </button>
              )}
            </div>

            {announcements.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border rounded-3xl space-y-2">
                <FileText className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="text-xs font-semibold text-muted-foreground">Henüz yayınlanmış bir duyuru bulunmuyor.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.map((ann) => (
                  <div key={ann.id} className={cn(
                    "p-6 rounded-3xl border bg-card space-y-3 relative transition-all shadow-xs",
                    ann.is_pinned ? "border-amber-500/40 bg-amber-500/5" : "border-border"
                  )}>
                    {ann.is_pinned && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                        <Pin className="w-3 h-3 fill-amber-600" /> İĞNELENMİŞ DUYURU
                      </span>
                    )}

                    <div className="flex items-start justify-between gap-4">
                      <h4 className="font-extrabold text-base text-foreground">{ann.title}</h4>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(ann.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                        {isLeader && (
                          <button
                            onClick={() => handleDeleteAnnouncement(ann.id)}
                            className="p-1 rounded-lg text-muted-foreground hover:text-red-500 transition-all"
                            title="Duyuruyu Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                      {ann.content}
                    </p>

                    {ann.author && (
                      <div className="flex items-center gap-2 pt-3 border-t border-border/40 text-xs">
                        <span className="text-muted-foreground text-[10px]">Yayınlayan:</span>
                        <span className="font-semibold text-foreground">@{ann.author.username}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── MODALLAR ─── */}

      {/* 1. DUYURU PAYLAŞMA MODALI */}
      {showAnnModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-amber-500" /> Resmi Duyuru Paylaş
              </h3>
              <button onClick={() => setShowAnnModal(false)} className="p-1 rounded-lg hover:bg-secondary">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Duyuru Başlığı *</label>
                <input
                  required
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Örn: Güz Dönemi Genel Kurul Toplantısı"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Duyuru İçeriği *</label>
                <textarea
                  required
                  rows={5}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Duyuru metnini detaylıca yazın..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="annPin"
                  checked={annIsPinned}
                  onChange={(e) => setAnnIsPinned(e.target.checked)}
                  className="rounded border-border"
                />
                <label htmlFor="annPin" className="text-xs font-semibold text-foreground cursor-pointer flex items-center gap-1">
                  <Pin className="w-3.5 h-3.5 text-amber-500" /> Kulüp sayfasının üstüne iğnele
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
                <button type="button" onClick={() => setShowAnnModal(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-secondary">
                  Vazgeç
                </button>
                <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90">
                  {isPending ? 'Yayınlanıyor...' : 'Yayınla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. PROJE EKLEME MODALI */}
      {showProjModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <FolderCode className="w-4.5 h-4.5 text-emerald-500" /> Yeni Proje Ekle
              </h3>
              <button onClick={() => setShowProjModal(false)} className="p-1 rounded-lg hover:bg-secondary">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Proje Adı *</label>
                <input
                  required
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="Örn: Otonom İHA Geliştirme Projesi"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Proje Açıklaması</label>
                <textarea
                  rows={4}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Projenin amacı, kullanılan teknolojiler ve hedefleri..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
                <button type="button" onClick={() => setShowProjModal(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-secondary">
                  Vazgeç
                </button>
                <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90">
                  {isPending ? 'Ekleniyor...' : 'Proje Ekle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. ETKİNLİK EKLEME MODALI */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Calendar className="w-4.5 h-4.5 text-cyan-500" /> Yeni Etkinlik Oluştur
              </h3>
              <button onClick={() => setShowEventModal(false)} className="p-1 rounded-lg hover:bg-secondary">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Etkinlik Başlığı *</label>
                <input
                  required
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Örn: Yapay Zeka Hackathonu 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Tarih & Saat *</label>
                  <input
                    required
                    type="datetime-local"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Konum / Salon</label>
                  <input
                    type="text"
                    value={eventLoc}
                    onChange={(e) => setEventLoc(e.target.value)}
                    placeholder="Örn: SDKM Amfi 1 veya Online Zoom"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Etkinlik Detayları</label>
                <textarea
                  rows={3}
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Etkinlik akışı, konuşmacılar ve detaylar..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
                <button type="button" onClick={() => setShowEventModal(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-secondary">
                  Vazgeç
                </button>
                <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90">
                  {isPending ? 'Oluşturuluyor...' : 'Etkinlik Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. KULÜP BİLGİLERİ DÜZENLEME MODALI */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Edit3 className="w-4.5 h-4.5 text-brand-primary" /> Kulüp Bilgilerini Düzenle
              </h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-secondary">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleSaveClubInfo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Üniversite</label>
                  <input
                    type="text"
                    value={editUniversity}
                    onChange={(e) => setEditUniversity(e.target.value)}
                    placeholder="Örn: İstanbul Teknik Üniversitesi"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Kategori</label>
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    placeholder="Örn: Yazılım & Teknoloji"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Kulüp Vizyonu (Slogan)</label>
                <input
                  type="text"
                  value={editVision}
                  onChange={(e) => setEditVision(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Kulüp Açıklaması</label>
                <textarea
                  rows={4}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Web Sitesi</label>
                  <input
                    type="url"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Instagram</label>
                  <input
                    type="url"
                    value={editInstagram}
                    onChange={(e) => setEditInstagram(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">LinkedIn</label>
                  <input
                    type="url"
                    value={editLinkedin}
                    onChange={(e) => setEditLinkedin(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-secondary">
                  Vazgeç
                </button>
                <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90">
                  {isPending ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. GÖRSEL DÜZENLEME MODALI (LOGO & BANNER) */}
      {showImageModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Camera className="w-4.5 h-4.5 text-brand-primary" /> Görselleri Güncelle
              </h3>
              <button onClick={() => setShowImageModal(false)} className="p-1 rounded-lg hover:bg-secondary">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Logo Yükleme */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Kulüp Logosu</label>
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-border bg-secondary shrink-0">
                    {newLogoUrl ? (
                      <Image src={newLogoUrl} alt="Logo" fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground font-bold text-xs">Yok</div>
                    )}
                  </div>
                  <label className="px-4 py-2 rounded-xl border border-border bg-secondary hover:bg-secondary/80 cursor-pointer text-xs font-bold transition-all flex items-center gap-1.5">
                    {isUploadingLogo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                    Logo Değiştir
                    <input type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Banner Yükleme */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Kapak Resmi (Banner)</label>
                <div className="space-y-2">
                  <div className="relative h-24 w-full rounded-2xl overflow-hidden border border-border bg-secondary">
                    {newBannerUrl ? (
                      <Image src={newBannerUrl} alt="Banner" fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground font-bold text-xs">Yok</div>
                    )}
                  </div>
                  <label className="w-full px-4 py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 cursor-pointer text-xs font-bold transition-all flex items-center justify-center gap-1.5">
                    {isUploadingBanner ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                    Kapak Resmi Yükle
                    <input type="file" accept="image/*" onChange={handleUploadBanner} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
              <button type="button" onClick={() => setShowImageModal(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-secondary">
                Kapat
              </button>
              <button onClick={handleSaveClubInfo} disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90">
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
