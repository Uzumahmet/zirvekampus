'use client';

import { useState, useEffect, useTransition } from 'react';
import { useAuth } from '@/app/providers';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { useRouter } from 'next/navigation';
import { User, ShieldCheck, Loader2, Save, Sparkles, Check, AlertCircle, KeyRound, Chrome, Phone, Mail, Trash2, CheckCircle2, Info, FileText, Scale, HelpCircle, BookOpen, ExternalLink, Shield } from 'lucide-react';
import HesaplarMerkezi from './hesaplar/hesaplar-merkezi';
import CvBilgileriForm from './cv-bilgileri-form';
import { cn } from '@/lib/utils';
import { auth } from '@/lib/firebase/clientApp';
import { uploadFileToServer } from '@/lib/upload-helper';

import type { Konu } from '@/types';
import Image from 'next/image';
import Link from 'next/link';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-modal';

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
  'Sağlık Bilimleri Fakültesi',
  'Spor Bilimleri Fakültesi',
  'Turizm Fakültesi',
  'Veteriner Fakültesi',
  'Ziraat Fakültesi',
  'Havacılık ve Uzay Bilimleri Fakültesi'
];

export default function AyarlarPage() {
  const router = useRouter();
  const { firebaseUser, dbUser, isLoading, isAuthenticated, updateDbUser } = useAuth();
  const { t } = useTranslation();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const confirm = useConfirm();

  // Tab: 'profile' (Profil Ayarları), 'security' (Hesaplar & Güvenlik), 'login_methods' (Giriş Yöntemleri), 'cv_bilgileri' (CV Bilgileri), 'legal_help' (Sözleşmeler ve Yardım)
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'login_methods' | 'cv_bilgileri' | 'legal_help'>('profile');

  // Giriş Yöntemleri Eyaletleri
  const [schoolEmailPrefix, setSchoolEmailPrefix] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  
  const [phoneInput, setPhoneInput] = useState('');
  // (Telefon doğrulama state'leri kaldırıldı - telefon profil bilgisi olarak kaydedilir)

  // Kulüp Üyelikleri Eyaleti
  const [memberships, setMemberships] = useState<Record<string, any>[]>([]);
  const [allClubs, setAllClubs] = useState<Record<string, any>[]>([]);
  const [selectedClubSlug, setSelectedClubSlug] = useState('');
  const [selectedClubRole, setSelectedClubRole] = useState('member');
  const [clubTeamName, setClubTeamName] = useState('');
  const [isAddingClub, setIsAddingClub] = useState(false);

  // Form Eyaletleri
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [username, setUsername] = useState('');
  const [faculty, setFaculty] = useState('');
  const [fakulteGizli, setFakulteGizli] = useState(false);
  const [allowMentions, setAllowMentions] = useState(true);

  // Firebase Storage Upload Eyaletleri
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  // İlgi Alanları Eyaletleri
  const [allTopics, setAllTopics] = useState<Konu[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<number[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  const handleAddNewTag = async () => {
    if (!newTagInput.trim() || !firebaseUser) return;
    setIsAddingTag(true);
    try {
      const res = await fetch('/api/user/topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({ name: newTagInput.trim() })
      });
      if (res.ok) {
        const json = await res.json();
        const newTopic = json.topic;
        setAllTopics(prev => {
          if (prev.some(t => t.id === newTopic.id)) return prev;
          return [...prev, newTopic];
        });
        setSelectedTopics(prev => {
          if (prev.includes(newTopic.id)) return prev;
          return [...prev, newTopic.id];
        });
        setNewTagInput('');
      } else {
        const json = await res.json();
        toast(json.error || 'Etiket eklenemedi.', 'error');
      }
    } catch (e) {
      console.error(e);
      toast('Bağlantı hatası oluştu.', 'error');
    } finally {
      setIsAddingTag(false);
    }
  };

  // Bildirim Eyaletleri
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    // Tüm kategorileri/konuları çek
    fetch('/api/topics')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setAllTopics(data))
      .catch((e) => console.error('Kategoriler yüklenemedi:', e));

    // Tüm kulüpleri çek
    fetch('/api/clubs')
      .then((res) => (res.ok ? res.json() : { clubs: [] }))
      .then((data) => setAllClubs(data.clubs || []))
      .catch((e) => console.error('Kulüpler yüklenemedi:', e));
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/giris-yap');
      return;
    }

    if (dbUser) {
      setDisplayName(dbUser.display_name ?? '');
      setBio(dbUser.bio ?? '');
      setAvatarUrl(dbUser.avatar_url ?? '');
      setUsername(dbUser.username ?? '');
      setFaculty(dbUser.faculty ?? '');
      setFakulteGizli(dbUser.is_faculty_hidden ?? false);
      setSelectedTopics(dbUser.topics ?? []);
      setAllowMentions(dbUser.is_mention_allowed !== false);
      if (dbUser.email?.toLowerCase().endsWith('@erciyes.edu.tr')) {
        setSchoolEmailPrefix(dbUser.email.split('@')[0]);
        setPersonalEmail('');
      } else {
        setPersonalEmail(dbUser.email ?? '');
      }

      if (dbUser.school_email) {
        const parts = dbUser.school_email.split('@');
        setSchoolEmailPrefix(parts[0]);
      }

      setPhoneInput(dbUser.phone_number ?? '');

      // Fetch club memberships
      fetch('/api/user/clubs', {
        headers: { Authorization: `Bearer ${firebaseUser?.idToken}` }
      })
      .then((res) => (res.ok ? res.json() : { memberships: [] }))
      .then((data) => setMemberships(data.memberships || []))
      .catch((err) => console.error('Kulüpler yüklenemedi:', err));
    }
  }, [dbUser, isLoading, isAuthenticated, firebaseUser, router]);

  // Profil resmi yükleme fonksiyonu (Firebase Storage) — yüklendikten sonra otomatik kaydeder
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {

    const file = e.target.files?.[0];
    if (!file || !dbUser) return;

    if (file.size > 5 * 1024 * 1024) {
      setStatusMsg({ type: 'error', text: 'Dosya boyutu 5MB\'dan küçük olmalıdır.' });
      return;
    }

    if (!file.type.startsWith('image/')) {
      setStatusMsg({ type: 'error', text: 'Lütfen geçerli bir resim dosyası seçin.' });
      return;
    }

    setUploading(true);
    setUploadProgress(10);
    setStatusMsg(null);

    try {
      const idToken = firebaseUser?.idToken;
      const downloadUrl = await uploadFileToServer(file, idToken, 'avatars', (pct) => {
        setUploadProgress(pct);
      });

      setAvatarUrl(downloadUrl);

      if (idToken) {
        const res = await fetch('/api/user/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ avatarUrl: downloadUrl }),
        });
        if (res.ok) {
          updateDbUser?.({ avatar_url: downloadUrl });
          setStatusMsg({ type: 'success', text: '✓ Profil resminiz güncellendi!' });
        } else {
          setStatusMsg({ type: 'error', text: 'Resim yüklendi ama kaydedilemedi. Lütfen kaydet butonuna basın.' });
        }
      } else {
        setStatusMsg({ type: 'success', text: '✓ Profil resminiz yüklendi!' });
      }
    } catch (error: any) {
      console.error('Yükleme hatası:', error);
      setStatusMsg({ type: 'error', text: 'Görsel yüklenemedi: ' + (error?.message || 'Bilinmeyen hata') });
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };


  const toggleTopic = (id: number) => {
    setSelectedTopics((prev) =>
      prev.includes(id) ? prev.filter((tId) => tId !== id) : [...prev, id]
    );
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!displayName.trim()) {
      setStatusMsg({ type: 'error', text: 'Görünen ad boş olamaz.' });
      return;
    }

    if (!username.trim()) {
      setStatusMsg({ type: 'error', text: 'Kullanıcı adı boş olamaz.' });
      return;
    }

    if (!faculty) {
      setStatusMsg({ type: 'error', text: 'Lütfen bir fakülte seçin.' });
      return;
    }

    startTransition(async () => {
      try {
        const idToken = firebaseUser!.idToken;
        const res = await fetch('/api/user/update', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            displayName,
            bio,
            avatarUrl,
            username,
            faculty,
            fakulteGizli,
            topics: selectedTopics,
            allowMentions,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          // Eski cache’yi temizle — sayfa yenilenince taze veri gelsin
          try { sessionStorage.clear(); } catch {}
          setStatusMsg({ type: 'success', text: t('settings.success') });
          const cleanUser = username.trim().toLowerCase();
          if (dbUser && cleanUser !== dbUser.username) {
            setTimeout(() => {
              window.location.href = `/${cleanUser}`;
            }, 1000);
          } else {
            setTimeout(() => {
              window.location.reload();
            }, 1000);
          }
        } else {
          setStatusMsg({ type: 'error', text: data.error || t('settings.error') });
        }
      } catch (err) {
        setStatusMsg({ type: 'error', text: 'Bağlantı hatası oluştu.' });
      }
    });
  };

  const handleSaveClubTeam = async (clubSlug: string, teamName: string) => {
    if (!dbUser) return;
    try {
      const res = await fetch(`/api/clubs/${clubSlug}/members`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser?.idToken}`,
        },
        body: JSON.stringify({
          userId: dbUser.id,
          teamName: teamName.trim() || null,
        }),
      });
      if (res.ok) {
        toast('Kulüp departmanınız başarıyla güncellendi!', 'success');
      } else {
        const data = await res.json();
        toast(data.error || 'Kulüp departmanı güncellenemedi.', 'error');
      }
    } catch (e) {
      toast('Bağlantı hatası.', 'error');
    }
  };

  const handleAddClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClubSlug) {
      toast('Lütfen bir kulüp seçin.', 'warning');
      return;
    }
    setIsAddingClub(true);
    try {
      const res = await fetch(`/api/clubs/${selectedClubSlug}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser?.idToken}`,
        },
        body: JSON.stringify({
          role: selectedClubRole,
          status: 'approved',
          teamName: clubTeamName,
        }),
      });

      if (res.ok) {
        toast('Kulüp başarıyla profilinize eklendi!', 'success');
        // Refresh memberships list
        const resClubs = await fetch('/api/user/clubs', {
          headers: { Authorization: `Bearer ${firebaseUser?.idToken}` }
        });
        if (resClubs.ok) {
          const data = await resClubs.json();
          setMemberships(data.memberships || []);
        }
        // Reset form
        setSelectedClubSlug('');
        setClubTeamName('');
      } else {
        const data = await res.json();
        toast(data.error || 'Kulüp eklenemedi.', 'error');
      }
    } catch (err) {
      toast('Bağlantı hatası.', 'error');
    } finally {
      setIsAddingClub(false);
    }
  };

  const handleRemoveClub = async (clubSlug: string) => {
    const confirmed = await confirm({
      title: 'Kulüpten Ayrıl',
      message: 'Bu kulüp üyeliğini profilinizden kaldırmak istediğinize emin misiniz?',
      confirmText: 'Kaldır',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/clubs/${clubSlug}/members?userId=${dbUser?.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${firebaseUser?.idToken}`,
        },
      });

      if (res.ok) {
        toast('Kulüp üyeliği başarıyla kaldırıldı.', 'success');
        setMemberships((prev) => prev.filter((m) => m.club.slug !== clubSlug));
      } else {
        const data = await res.json();
        toast(data.error || 'Üyelik kaldırılamadı.', 'error');
      }
    } catch (err) {
      toast('Bağlantı hatası.', 'error');
    }
  };

  const handleSaveEmails = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    const schoolEmail = schoolEmailPrefix.trim() ? `${schoolEmailPrefix.trim().toLowerCase()}@erciyes.edu.tr` : null;
    const phoneNumber = phoneInput.trim() || null;

    startTransition(async () => {
      try {
        const idToken = firebaseUser!.idToken;
        const res = await fetch('/api/user/update', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            schoolEmail,
            personalEmail,
            phoneNumber,
          }),
        });

        const data = await res.json();
        if (res.ok) {
          setStatusMsg({ type: 'success', text: 'E-posta ve iletişim bilgileriniz başarıyla güncellendi!' });
          setTimeout(() => window.location.reload(), 1500);
        } else {
          setStatusMsg({ type: 'error', text: data.error || 'Bilgiler kaydedilemedi.' });
        }
      } catch (err) {
        setStatusMsg({ type: 'error', text: 'Bağlantı hatası oluştu.' });
      }
    });
  };

  const handleLinkGoogle = async () => {
    if (!firebaseUser) return;
    setStatusMsg(null);
    try {
      const { GoogleAuthProvider, linkWithPopup, unlink } = await import('firebase/auth');
      const provider = new GoogleAuthProvider();
      const { auth: clientAuth } = await import('@/lib/firebase/clientApp');
      if (!clientAuth.currentUser) return;
      const credential = await linkWithPopup(clientAuth.currentUser, provider);
      
      const googleEmail = credential.user.email;
      const expectedEmails = [
        dbUser?.email?.toLowerCase(),
        dbUser?.school_email?.toLowerCase()
      ].filter(Boolean);

      if (googleEmail && expectedEmails.length > 0 && !expectedEmails.includes(googleEmail.toLowerCase())) {
        setStatusMsg({ 
          type: 'error', 
          text: `Google e-postası (${googleEmail}) hesabınızdaki kayıtlı e-postalarla eşleşmiyor. Lütfen eşleşen bir Google hesabı bağlayın.` 
        });
        await unlink(clientAuth.currentUser, GoogleAuthProvider.PROVIDER_ID);
        return;
      }

      setStatusMsg({ type: 'success', text: 'Google hesabı başarıyla bağlandı!' });
      setTimeout(() => window.location.reload(), 1500);
    } catch (err: unknown) {
      console.error('Google link error:', err);
      setStatusMsg({ type: 'error', text: 'Google hesabı bağlanamadı: ' + ((err as Error)?.message || err) });
    }
  };

  const handleUnlinkGoogle = async () => {
    if (!firebaseUser) return;
    setStatusMsg(null);
    try {
      const { GoogleAuthProvider, unlink } = await import('firebase/auth');
      const { auth: clientAuth } = await import('@/lib/firebase/clientApp');
      if (!clientAuth.currentUser) return;
      await unlink(clientAuth.currentUser, GoogleAuthProvider.PROVIDER_ID);
      setStatusMsg({ type: 'success', text: 'Google hesabı bağlantısı başarıyla kesildi.' });
      setTimeout(() => window.location.reload(), 1500);
    } catch (err: unknown) {
      console.error('Google unlink error:', err);
      setStatusMsg({ type: 'error', text: 'Google bağlantısı kesilemedi: ' + ((err as Error)?.message || err) });
    }
  };

  // Telefon sadece veritabanına kaydediliyor (SMS doğrulaması kaldırıldı)
  // Doğrudan handleSaveEmails içinde kaydedilir.


  if (isLoading || (!dbUser && isAuthenticated)) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="border-b border-border pb-6 mb-8">
          <div className="h-8 w-48 bg-secondary rounded-xl animate-pulse mb-2" />
          <div className="h-4 w-64 bg-secondary/60 rounded-lg animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-3 bg-card border border-border p-2 rounded-2xl space-y-1.5">
            {[1,2,3].map(i => <div key={i} className="h-10 rounded-xl bg-secondary animate-pulse" />)}
          </div>
          <div className="md:col-span-9 bg-card border border-border rounded-3xl p-6 space-y-4">
            <div className="h-6 w-40 bg-secondary rounded-lg animate-pulse" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-10 bg-secondary rounded-xl animate-pulse" />
              <div className="h-10 bg-secondary rounded-xl animate-pulse" />
            </div>
            <div className="h-20 bg-secondary rounded-xl animate-pulse" />
            <div className="h-10 bg-secondary rounded-xl animate-pulse" />
            <div className="h-24 bg-secondary rounded-xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Üst Başlık */}
      <div className="border-b border-border pb-6 mb-8">
        <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
          {t('settings.title')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('settings.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* SOL: Sol Navigasyon Menüsü - 3 Sütun */}
        <div className="md:col-span-3 flex flex-col gap-1.5 bg-card border border-border p-2 rounded-2xl">
          <button
            onClick={() => setActiveTab('profile')}
            className={cn(
              'w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-left',
              activeTab === 'profile'
                ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/10 shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
            )}
          >
            <User className="w-4.5 h-4.5" />
            {t('settings.profileTab')}
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={cn(
              'w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-left',
              activeTab === 'security'
                ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/10 shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
            )}
          >
            <ShieldCheck className="w-4.5 h-4.5" />
            {t('settings.securityTab')}
          </button>

          <button
            onClick={() => setActiveTab('login_methods')}
            className={cn(
              'w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-left',
              activeTab === 'login_methods'
                ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/10 shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
            )}
          >
            <KeyRound className="w-4.5 h-4.5" />
            Giriş Yöntemleri
          </button>

          {dbUser?.role === 'admin' && (
            <button
              onClick={() => setActiveTab('cv_bilgileri')}
              className={cn(
                'w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-left',
                activeTab === 'cv_bilgileri'
                  ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/10 shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
              )}
            >
              <FileText className="w-4.5 h-4.5" />
              CV & Özgeçmiş
            </button>
          )}

          <button
            onClick={() => setActiveTab('legal_help')}
            className={cn(
              'w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-left',
              activeTab === 'legal_help'
                ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/10 shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
            )}
          >
            <Scale className="w-4.5 h-4.5" />
            Sözleşmeler & Yardım
          </button>
        </div>

        {/* SAĞ: Form ve İçerik Alanı - 9 Sütun */}
        <div className="md:col-span-9">
          
          {/* TAB 1: PROFİL AYARLARI */}
          {activeTab === 'profile' && (
            <div className="p-6 bg-card border border-border rounded-3xl space-y-6 shadow-sm">
              <h2 className="text-base font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-brand-primary" /> Profil Detayları
              </h2>

              {statusMsg && (
                <div
                  className={cn(
                    'p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 border',
                    statusMsg.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                      : 'bg-destructive/10 border-destructive/20 text-destructive'
                  )}
                >
                  {statusMsg.type === 'success' ? (
                    <Check className="w-4.5 h-4.5" />
                  ) : (
                    <AlertCircle className="w-4.5 h-4.5" />
                  )}
                  {statusMsg.text}
                </div>
              )}

              <form onSubmit={handleProfileSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      {t('settings.displayName')}
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Görünen Adınız"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-secondary border border-border text-xs focus:outline-none focus:border-brand-primary transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      {t('settings.username')}
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="kullanici_adi"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-secondary border border-border text-xs focus:outline-none focus:border-brand-primary transition-all"
                    />
                  </div>
                </div>

                {/* Profil Resmi Yükleme Alanı */}
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-secondary/10 rounded-2xl border border-border/80">
                  <div className="relative w-16 h-16 rounded-full overflow-hidden border border-border bg-secondary flex-shrink-0 flex items-center justify-center font-bold text-muted-foreground uppercase text-lg">
                    {avatarUrl ? (
                      <Image src={avatarUrl} alt="Avatar" fill sizes="64px" className="object-cover" />
                    ) : (
                      username.slice(0, 2)
                    )}
                  </div>
                  <div className="flex-1 space-y-1 text-center sm:text-left">
                    <p className="text-xs font-bold text-foreground">Profil Resmi</p>
                    <p className="text-[10px] text-muted-foreground">Maksimum 5MB boyutunda PNG, JPG veya WEBP görseli yükleyin.</p>
                    {uploading && (
                      <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-2">
                        <div className="bg-brand-primary h-full transition-all duration-300" style={{ width: `${uploadProgress ?? 0}%` }} />
                      </div>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    <input
                      type="file"
                      id="avatar-upload"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                    <label
                      htmlFor="avatar-upload"
                      className={cn(
                        "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-foreground hover:bg-secondary cursor-pointer transition-colors",
                        uploading && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      {uploading ? `Yükleniyor... %${Math.round(uploadProgress ?? 0)}` : 'Fotoğraf Yükle'}
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    {t('settings.bio')}
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Kendiniz hakkında kısa bilgi..."
                    maxLength={300}
                    rows={4}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary border border-border text-xs focus:outline-none focus:border-brand-primary resize-none transition-all"
                  />
                  <div className="text-right text-[9px] text-muted-foreground mt-1">
                    {bio.length}/300
                  </div>
                </div>

                <div className="border-t border-border/50 pt-4 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      {t('settings.faculty')}
                    </label>
                    <select
                      value={faculty}
                      onChange={(e) => setFaculty(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-border text-xs focus:outline-none focus:border-brand-primary cursor-pointer"
                    >
                      <option value="">Fakülte Seçin...</option>
                      {ERU_FAKULTELERI.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-3 pt-5">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="fakulteGizli"
                        checked={fakulteGizli}
                        onChange={(e) => setFakulteGizli(e.target.checked)}
                        className="w-4 h-4 rounded border-border text-brand-primary focus:ring-brand-primary/40 bg-secondary cursor-pointer"
                      />
                      <label htmlFor="fakulteGizli" className="text-xs font-semibold text-foreground cursor-pointer select-none">
                        {t('settings.hideFaculty')}
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="allowMentions"
                        checked={allowMentions}
                        onChange={(e) => setAllowMentions(e.target.checked)}
                        className="w-4 h-4 rounded border-border text-brand-primary focus:ring-brand-primary/40 bg-secondary cursor-pointer"
                      />
                      <label htmlFor="allowMentions" className="text-xs font-semibold text-foreground cursor-pointer select-none">
                        Diğer kullanıcılar beni etiketleyebilsin (@mention)
                      </label>
                    </div>
                  </div>
                </div>

                {/* İlgi Alanları / Etiketler */}
                <div className="border-t border-border/50 pt-5 space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      İlgi Alanlarınız / Takip Etmek İstediğiniz Etiketler
                    </label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Sitedeki paylaşımları ve makaleleri filtrelemek için ilgi alanlarınızı seçin.</p>
                  </div>
                  {allTopics.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Etiketler yükleniyor...</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {allTopics.map((topic) => {
                        const isSelected = selectedTopics.includes(topic.id);
                        return (
                          <button
                            type="button"
                            key={topic.id}
                            onClick={() => toggleTopic(topic.id)}
                            className={cn(
                              "px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
                              isSelected
                                ? "bg-brand-primary/10 border-brand-primary text-brand-primary shadow-sm"
                                : "bg-secondary/40 border-border text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                            )}
                          >
                            #{topic.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex gap-2 max-w-sm mt-3.5">
                    <input
                      type="text"
                      placeholder="Yeni ilgi alanı / etiket ekleyin... (örn: mobil)"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-border bg-card text-xs focus:outline-none focus:border-brand-primary w-full"
                    />
                    <button
                      type="button"
                      disabled={isAddingTag}
                      onClick={handleAddNewTag}
                      className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-colors flex-shrink-0 disabled:opacity-50"
                    >
                      {isAddingTag ? 'Ekleniyor...' : 'Ekle'}
                    </button>
                  </div>
                </div>

                {/* Kulüp Üyelikleri ve Takım Girişi */}
                <div className="border-t border-border/50 pt-5 space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Kulüp Bilgileriniz
                    </label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Üye olduğunuz kulüplerde yer aldığınız takımı (örn: Yazılım, Tasarım, Sponsorluk) güncelleyebilirsiniz.
                    </p>
                  </div>

                  {memberships.length === 0 ? (
                    <div className="p-4 border border-dashed border-border rounded-2xl bg-secondary/10 text-center">
                      <p className="text-xs text-muted-foreground">Henüz onaylanmış veya kayıtlı bir kulüp üyeliğiniz bulunmuyor.</p>
                      <Link href="/kulupler" className="inline-block mt-2 text-xs text-brand-primary hover:underline font-bold">
                        Öğrenci Kulüplerini Keşfedin & Katılın →
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {memberships.map((membership) => {
                        const clubLogo = membership.club?.logo_url;
                        const clubName = membership.club?.name ?? 'Kulüp';
                        return (
                          <div key={membership.id} className="p-4 border border-border rounded-2xl bg-secondary/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              {clubLogo ? (
                                <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-border">
                                  <Image src={clubLogo} alt={clubName} fill sizes="32px" className="object-cover" />
                                </div>
                              ) : (
                                <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground border border-border">
                                  {clubName.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="text-xs font-bold text-foreground">{clubName}</p>
                                <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                                  Rolünüz: {membership.role === 'president' ? 'Başkan' : membership.role === 'leader' ? 'Takım Lideri' : membership.role === 'alumni' ? 'Mezun' : 'Üye'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Kulüp içi takımınız..."
                                defaultValue={membership.team_name || ''}
                                id={`team-name-${membership.club.slug}`}
                                className="px-3 py-1.5 rounded-xl border border-border bg-card text-xs focus:outline-none focus:border-brand-primary w-full sm:w-40"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const inputEl = document.getElementById(`team-name-${membership.club.slug}`) as HTMLInputElement;
                                  if (inputEl) {
                                    handleSaveClubTeam(membership.club.slug, inputEl.value);
                                  }
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-bold transition-all shadow-xs"
                              >
                                Kaydet
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveClub(membership.club.slug)}
                                className="p-2 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 transition-all flex items-center justify-center"
                                title="Kulüpten Çık"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Yeni Kulüp Ekleme Formu */}
                  <div className="mt-6 p-4 border border-border rounded-2xl bg-secondary/15 space-y-4">
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Profilinize Kulüp Ekle</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Kulüp Seçin</label>
                        <select
                          value={selectedClubSlug}
                          onChange={(e) => setSelectedClubSlug(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-brand-primary cursor-pointer"
                        >
                          <option value="">Kulüp Seçin...</option>
                          {allClubs
                            .filter(club => !memberships.some(m => m.club?.id === club.id))
                            .map((club) => (
                              <option key={club.id} value={club.slug}>
                                {club.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Rolünüz</label>
                        <select
                          value={selectedClubRole}
                          onChange={(e) => setSelectedClubRole(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-brand-primary cursor-pointer"
                        >
                          <option value="member">Üye</option>
                          <option value="alumni">Mezun</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Takım / Departman (İsteğe Bağlı)</label>
                        <input
                          type="text"
                          value={clubTeamName}
                          onChange={(e) => setClubTeamName(e.target.value)}
                          placeholder="Örn: Yazılım, Tasarım"
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-brand-primary"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleAddClub}
                        disabled={isAddingClub}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold transition-all disabled:opacity-60 flex items-center gap-1.5 shadow-sm"
                      >
                        {isAddingClub && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Üyelik Ekle
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sticky Kaydet Barı */}
                <div className="sticky bottom-4 z-50 pt-4">
                  <div className="flex items-center justify-between gap-4 bg-card/95 backdrop-blur-md border border-border shadow-xl shadow-black/10 rounded-2xl px-5 py-3.5">
                    <p className="text-[11px] text-muted-foreground font-medium hidden sm:block">
                      Değişiklikleriniz kaydedilmedi — kaydetmek için butona basın.
                    </p>
                    <button
                      type="submit"
                      disabled={isPending}
                      className="ml-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all transition-all font-bold text-xs shadow-lg shadow-brand-primary/25 disabled:opacity-60 active:scale-95"
                    >
                      {isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {t('settings.save')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: HESAP GÜVENLİĞİ & SWITCHER */}
          {activeTab === 'security' && (
            <div className="p-6 bg-card border border-border rounded-3xl shadow-sm">
              <HesaplarMerkezi />
            </div>
          )}

          {/* TAB 3: GİRİŞ YÖNTEMLERİ & E-POSTALAR */}
          {activeTab === 'login_methods' && (
            <div className="p-6 bg-card border border-border rounded-3xl space-y-6 shadow-sm animate-in fade-in duration-200">
              <div>
                <h2 className="text-base font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                  <KeyRound className="w-4.5 h-4.5 text-brand-primary" /> Giriş Yöntemleri & E-postalar
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Hesabınıza giriş yaparken kullanacağınız e-posta adreslerini ve sosyal giriş yöntemlerini buradan yönetebilirsiniz.
                </p>
              </div>

              {statusMsg && (
                <div
                  className={cn(
                    'p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 border',
                    statusMsg.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                      : 'bg-destructive/10 border-destructive/20 text-destructive'
                  )}
                >
                  {statusMsg.type === 'success' ? (
                    <Check className="w-4.5 h-4.5" />
                  ) : (
                    <AlertCircle className="w-4.5 h-4.5" />
                  )}
                  {statusMsg.text}
                </div>
              )}

              {/* 1. E-POSTALAR VE İLETİŞİM BİLGİLERİ */}
              <div className="space-y-4 border-b border-border/60 pb-6">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">E-posta ve İletişim Bilgileri</h3>

                <form onSubmit={handleSaveEmails} className="space-y-4">
                  <div className="pt-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      E-posta Adresleri
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Normal / Kişisel E-posta */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Kişisel E-posta (Gmail vb.)
                        </label>
                        {dbUser?.email && !dbUser.email.toLowerCase().endsWith('@erciyes.edu.tr') ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-bold">
                            <CheckCircle2 className="w-3 h-3" /> Doğrulanmış
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20 font-bold">
                            <Info className="w-3 h-3" /> Ekleyebilirsiniz
                          </span>
                        )}
                      </div>
                      <input
                        type="email"
                        value={personalEmail}
                        onChange={(e) => setPersonalEmail(e.target.value)}
                        placeholder="ornek@gmail.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-secondary border border-border text-xs focus:outline-none focus:border-brand-primary transition-all"
                      />
                      <p className="text-[9px] text-muted-foreground mt-1">
                        Hesabınıza ikincil/kişisel bir e-posta ekleyerek bildirim alabilir veya giriş yapabilirsiniz.
                      </p>
                    </div>

                    {/* Okul E-postası */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Okul E-postası (@erciyes.edu.tr)
                        </label>
                        {dbUser?.school_email || (dbUser?.email && dbUser.email.toLowerCase().endsWith('@erciyes.edu.tr')) ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-bold">
                            <ShieldCheck className="w-3 h-3" /> Doğrulanmış
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 font-bold">
                            <AlertCircle className="w-3 h-3" /> Tanımlanmadı
                          </span>
                        )}
                      </div>
                      <div className="flex items-center rounded-xl bg-secondary border border-border overflow-hidden focus-within:border-brand-primary transition-all">
                        <input
                          type="text"
                          value={schoolEmailPrefix}
                          onChange={(e) => setSchoolEmailPrefix(e.target.value)}
                          placeholder="ogrenci.no"
                          className="w-full px-3.5 py-2.5 bg-transparent border-0 text-xs focus:outline-none text-right"
                        />
                        <span className="px-3 py-2.5 text-xs text-muted-foreground bg-secondary/50 border-l border-border select-none font-medium">
                          @erciyes.edu.tr
                        </span>
                      </div>
                      <p className="text-[9px] text-muted-foreground mt-1">
                        Doğrulanmış Erciyes üniversite e-postanız öğrenci kulüpleri ve kampüs ayrıcalıkları için kullanılır.
                      </p>
                    </div>

                    {/* Telefon Numarası */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Telefon Numarası
                      </label>
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+90 555 123 45 67"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-secondary border border-border text-xs focus:outline-none focus:border-brand-primary transition-all"
                      />
                      <p className="text-[9px] text-muted-foreground mt-1">İletişim bilgisi olarak saklanır, giriş için kullanılmaz.</p>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold transition-all shadow-md shadow-brand-primary/10"
                    >
                      {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      E-posta ve İletişim Bilgilerini Kaydet
                    </button>
                  </div>
                </form>
              </div>

              {/* 2. GİRİŞ YÖNTEMİ KARTLARI (GOOGLE + ŞİFRE) */}
              <div className="space-y-4 pt-2">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Giriş Yöntemleri</h3>
                <p className="text-[10px] text-muted-foreground -mt-2">Hesabınıza aşağıdaki yöntemlerle giriş yapabilirsiniz.</p>

                <div className="space-y-3">
                  {/* Şifre (E-posta) ile Giriş */}
                  <div className="flex items-center justify-between p-4 bg-secondary/20 rounded-2xl border border-border/80">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-card rounded-xl border border-border">
                        <Mail className="w-5 h-5 text-brand-primary" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">Şifre ile Giriş (E-posta)</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {auth.currentUser?.providerData.some(p => p.providerId === 'password')
                            ? `Aktif · ${auth.currentUser.email ?? personalEmail}`
                            : 'E-posta ve şifre ile giriş yöntemi.'
                          }
                        </p>
                      </div>
                    </div>
                    <div>
                      {auth.currentUser?.providerData.some(p => p.providerId === 'password') ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[10px] font-bold">Aktif</span>
                      ) : (
                        <span className="px-3 py-1.5 rounded-xl bg-secondary border border-border text-muted-foreground text-[10px] font-bold">Pasif</span>
                      )}
                    </div>
                  </div>

                  {/* Google ile Giriş */}
                  <div className="flex items-center justify-between p-4 bg-secondary/20 rounded-2xl border border-border/80">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-card rounded-xl border border-border">
                        <Chrome className="w-5 h-5 text-red-500" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">Google Hesabı</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {auth.currentUser?.providerData.some(p => p.providerId === 'google.com')
                            ? `Bağlı · ${auth.currentUser.providerData.find(p => p.providerId === 'google.com')?.email ?? ''}`
                            : 'Google hesabınızı bağlayın.'}
                        </p>
                      </div>
                    </div>
                    <div>
                      {auth.currentUser?.providerData.some(p => p.providerId === 'google.com') ? (
                        <button
                          type="button"
                          onClick={handleUnlinkGoogle}
                          className="px-3.5 py-2 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive text-[11px] font-bold hover:bg-destructive/20 transition-colors"
                        >
                          Bağlantıyı Kes
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleLinkGoogle}
                          className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-[11px] font-bold hover:bg-primary/90 transition-colors"
                        >
                          Google Bağla
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CV & ÖZGEÇMİŞ BİLGİLERİ */}
          {activeTab === 'cv_bilgileri' && dbUser?.role === 'admin' && (
            <CvBilgileriForm dbUser={dbUser} />
          )}

          {/* TAB 5: SÖZLEŞMELER, KVKK & YARDIM MERKEZİ */}
          {activeTab === 'legal_help' && (
            <div className="space-y-6">
              <div className="p-6 bg-card border border-border rounded-3xl space-y-6 shadow-sm">
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Scale className="w-5 h-5 text-brand-primary" /> Yasal Sözleşmeler & Politikalar
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    ideora platformu kullanım kuralları, veri güvenliği standartları ve yasal haklarınız.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Link
                    href="/sozlesmeler/kullanici-sozlesmesi"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 hover:border-brand-primary/30 transition-all flex items-start gap-3 group"
                  >
                    <div className="p-2.5 rounded-xl bg-brand-primary/10 text-brand-primary shrink-0 group-hover:scale-105 transition-transform">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-foreground">Kullanıcı Sözleşmesi</h3>
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        Platform kullanım şartları, topluluk kuralları ve üyelik hakları.
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/sozlesmeler/kvkk"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 hover:border-brand-primary/30 transition-all flex items-start gap-3 group"
                  >
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0 group-hover:scale-105 transition-transform">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-foreground">KVKK Aydınlatma Metni</h3>
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        6698 sayılı Kanun kapsamında kişisel verilerinizin işlenme ve korunma ilkeleri.
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/sozlesmeler/gizlilik-politikasi"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 hover:border-brand-primary/30 transition-all flex items-start gap-3 group"
                  >
                    <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 shrink-0 group-hover:scale-105 transition-transform">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-foreground">Gizlilik Politikası</h3>
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        Çerez yönetimi, oturum güvenliği ve veri saklama prosedürleri.
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/sozlesmeler"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 hover:border-brand-primary/30 transition-all flex items-start gap-3 group"
                  >
                    <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 shrink-0 group-hover:scale-105 transition-transform">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-foreground">Sözleşmeler Portalı</h3>
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        Tüm yasal belgelerin ve resmi taahhütlerin tek merkezden incelenmesi.
                      </p>
                    </div>
                  </Link>
                </div>
              </div>

              <div className="p-6 bg-card border border-border rounded-3xl space-y-6 shadow-sm">
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-brand-primary" /> Yardım & Destek Masası
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Platform kullanımı, sorularınız, geri bildirimleriniz ve içerik şikayetleri.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <Link
                    href="/sss"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 transition-all flex flex-col justify-between group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-foreground">Sıkça Sorulan Sorular</h3>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Hesap açma, kulüp onayları, yazar başvurusu ve merak edilen tüm sorular.
                    </p>
                  </Link>

                  <Link
                    href="/iletisim"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 transition-all flex flex-col justify-between group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-foreground">İletişim & Geri Bildirim</h3>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Ekibimizle doğrudan iletişime geçin veya teknik hata bildiriminde bulunun.
                    </p>
                  </Link>

                  <Link
                    href="/hakkimizda"
                    className="p-4 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/50 transition-all flex flex-col justify-between group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-foreground">Hakkımızda</h3>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-60 group-hover:opacity-100" />
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      ideora&apos;nın vizyonu, bağımsız öğrenci platformu ilkeleri ve hedefleri.
                    </p>
                  </Link>
                </div>

                <div className="p-4 rounded-2xl bg-brand-primary/5 border border-brand-primary/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-foreground">Telif Hakkı & İçerik Kaldırma Talepleri (5651 Uyar-Kaldır)</p>
                    <p className="text-muted-foreground text-[11px] mt-0.5">
                      Hak ihlali bildirimlerinizi resmi iletişim kanalımıza iletebilirsiniz: <strong className="text-foreground">ideorasocial@gmail.com</strong>
                    </p>
                  </div>
                  <Link
                    href="/iletisim"
                    className="px-3.5 py-1.5 rounded-xl bg-brand-primary text-white font-bold text-[11px] hover:bg-brand-primary-hover transition-colors shrink-0"
                  >
                    Talep Oluştur
                  </Link>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
