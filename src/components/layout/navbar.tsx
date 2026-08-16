'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Menu, 
  X, 
  PenLine, 
  Moon, 
  Sun, 
  LogIn, 
  LogOut, 
  User, 
  Globe, 
  Plus, 
  FolderDot, 
  MessageSquare, 
  Bell,
  Flame,
  Compass,
  ArrowRight,
  Settings,
  PlusCircle,
  Camera,
  Trash2,
  Loader2,
  Users,
  ShieldCheck,
  Home,
  Video,
  BookOpen
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/providers';
import dynamic from 'next/dynamic';


import { useTranslation } from '@/lib/i18n/LanguageContext';
import type { Language } from '@/lib/i18n/dictionaries';
import { uploadFileToServer } from '@/lib/upload-helper';
import { useConfirm } from '@/components/ui/confirm-modal';
import { useToast } from '@/components/ui/toast';
import { useModalHistory } from '@/hooks/useModalHistory';


export interface UserAccount {
  id: string;
  username: string;
  display_name?: string | null;
  avatar_url?: string | null;
  last_active?: number;
  is_linked?: boolean;
}

export default function Navbar() {
  const { firebaseUser, isAuthenticated, isLoading, dbUser, signOutUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useTranslation();
  const confirm = useConfirm();
  const { toast } = useToast();
  const [switchingAccountUid, setSwitchingAccountUid] = useState<string | null>(null);
  
  // Modals & Menu States
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [linkedAccounts, setLinkedAccounts] = useState<UserAccount[]>([]);
  const [localSavedAccounts, setLocalSavedAccounts] = useState<UserAccount[]>([]);
  const [isEditingAccountsMode, setIsEditingAccountsMode] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);
  
  // Click-based dropdown states for mobile/iOS touch compatibility
  const [activeDropdown, setActiveDropdown] = useState<'plus' | 'lang' | 'user' | 'mob-plus' | 'mob-lang' | null>(null);
  const [showMobileAddMenu, setShowMobileAddMenu] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);

  // Android donanım geri tuşu ve tarayıcı geçmişi entegrasyonu
  useModalHistory(showMobileAddMenu, () => setShowMobileAddMenu(false), 'nav_add_menu');
  useModalHistory(showAccountSwitcher, () => setShowAccountSwitcher(false), 'nav_account_switcher');
  useModalHistory(isMobileMenuOpen, () => setIsMobileMenuOpen(false), 'nav_mobile_menu');

  // Mobil Post Ekleme States
  const [activeAddTab, setActiveAddTab] = useState<'menu' | 'post'>('menu');
  const [postContent, setPostContent] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleDropdown = (name: 'plus' | 'lang' | 'user' | 'mob-plus' | 'mob-lang') => {
    setActiveDropdown((prev) => (prev === name ? null : name));
  };

  const getPageTitle = (path: string) => {
    if (path === '/') return 'Anasayfa';
    if (path.startsWith('/projeler')) return 'Projeler';
    if (path.startsWith('/makale')) return 'Makaleler';
    if (path.startsWith('/kesfet')) return 'Keşfet';
    if (path.startsWith('/forum')) return 'Forum';
    if (path.startsWith('/kulupler') || path.startsWith('/kulup')) return 'Kulüpler';
    if (path.startsWith('/bildirimler')) return 'Bildirimler';
    if (path.startsWith('/ayarlar')) return 'Ayarlar';
    if (path.startsWith('/yazar-paneli')) return 'Yazar Paneli';
    if (path.startsWith('/admin-paneli')) return 'Yönetici Paneli';
    if (path.startsWith('/editor-paneli')) return 'Editör Paneli';
    return 'ideora';
  };

  // Close dropdowns on outside click (iOS/Android compatible)
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-trigger') && !target.closest('.dropdown-menu')) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Fetch linked accounts (Hesaplar Merkezi & Bağlı Hesaplar)
  useEffect(() => {
    let isMounted = true;
    const loadAccounts = async () => {
      if (!isAuthenticated || !firebaseUser) return;
      try {
        const { auth } = await import('@/lib/firebase/clientApp');
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;

        const res = await fetch('/api/auth/switch', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setLinkedAccounts(data.accounts ?? []);
          }
        }
      } catch (e) {
        console.error('Bağlı hesaplar yüklenirken hata:', e);
      }
    };

    loadAccounts();
    return () => { isMounted = false; };
  }, [isAuthenticated, firebaseUser]);

  // Fetch unread notification count
  useEffect(() => {
    let isMounted = true;
    const fetchUnreadCount = async () => {
      if (!isAuthenticated || !firebaseUser) {
        if (isMounted) setUnreadNotificationCount(0);
        return;
      }
      try {
        const { auth } = await import('@/lib/firebase/clientApp');
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;

        const res = await fetch('/api/user/notifications', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setUnreadNotificationCount(data.unread_count || 0);
          }
        }
      } catch (e) {
        console.error('Okunmamış bildirim sayısı yüklenirken hata:', e);
      }
    };

    fetchUnreadCount();
    return () => { isMounted = false; };
  }, [isAuthenticated, firebaseUser, pathname]);

  // Yerel oturum açılmış hesapların profil bilgilerini güncelle (deviceToken'ı koruyarak)
  useEffect(() => {
    if (dbUser) {
      try {
        const stored = localStorage.getItem('zk_saved_accounts');
        if (!stored) return;
        let accounts: (UserAccount & { deviceToken?: string })[] = JSON.parse(stored);
        const existingIdx = accounts.findIndex((a) => a.id === dbUser.id);
        if (existingIdx >= 0) {
          accounts[existingIdx] = {
            ...accounts[existingIdx],
            username: dbUser.username,
            display_name: dbUser.display_name,
            avatar_url: dbUser.avatar_url,
            last_active: Date.now(),
          };
          localStorage.setItem('zk_saved_accounts', JSON.stringify(accounts));
          setLocalSavedAccounts(accounts);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [dbUser]);

  useEffect(() => {
    if (showAccountSwitcher || activeDropdown === 'user') {
      try {
        const stored = localStorage.getItem('zk_saved_accounts');
        if (stored) {
          setLocalSavedAccounts(JSON.parse(stored));
        }
      } catch (e) {}
    }
  }, [showAccountSwitcher, activeDropdown]);

  const handleRemoveLocalAccount = (accId: string) => {
    try {
      const updated = localSavedAccounts.filter((a) => a.id !== accId);
      localStorage.setItem('zk_saved_accounts', JSON.stringify(updated));
      setLocalSavedAccounts(updated);
    } catch (e) {
      console.error(e);
    }
  };

  // Hesaplar Merkezi bağlı hesaplar + Yerel kayıtlı hesapların birleşimi
  const allOtherAccounts = useMemo(() => {
    const linkedIds = new Set(linkedAccounts.map((a) => a.id));
    const list: UserAccount[] = [];

    // Önce Hesaplar Merkezi'nden gelenler
    linkedAccounts.forEach((acc) => {
      if (acc.id !== dbUser?.id) {
        list.push({ ...acc, is_linked: true });
      }
    });

    // Sonra yerel kayıtlı hesaplar (Hesaplar Merkezi'nde olmayanlar)
    localSavedAccounts.forEach((acc) => {
      if (acc.id !== dbUser?.id && !linkedIds.has(acc.id)) {
        list.push({ ...acc, is_linked: false });
      }
    });

    return list;
  }, [linkedAccounts, localSavedAccounts, dbUser]);

  const handleSwitch = async (targetUid: string) => {
    setSwitchingAccountUid(targetUid);
    toast('Hesap değiştiriliyor...', 'info', 5000);
    try {
      const { auth } = await import('@/lib/firebase/clientApp');
      const { signInWithCustomToken } = await import('firebase/auth');

      // 1. Önce bu cihazda kayıtlı deviceToken var mı kontrol et (Şifresiz Cihaz Geçişi)
      const stored = localStorage.getItem('zk_saved_accounts');
      const savedAccounts: (UserAccount & { deviceToken?: string })[] = stored ? JSON.parse(stored) : [];
      const targetSavedAcc = savedAccounts.find((a) => a.id === targetUid);

      if (targetSavedAcc?.deviceToken) {
        try {
          const deviceRes = await fetch('/api/auth/device-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetUid, deviceToken: targetSavedAcc.deviceToken }),
          });

          const deviceJson = await deviceRes.json();
          if (deviceRes.ok && deviceJson.customToken) {
            try {
              sessionStorage.removeItem('zk_dbuser_cache');
              sessionStorage.removeItem('zk_splash_shown');
            } catch {}

            await signInWithCustomToken(auth, deviceJson.customToken);
            toast(`@${targetSavedAcc.username} hesabına başarıyla geçiş yapıldı!`, 'success');
            window.location.href = '/';
            return;
          }
        } catch (e) {
          console.warn('Device token switch failed, falling back to DB switch:', e);
        }
      }

      // 2. Cihaz token'ı yoksa veritabanındaki bağlı hesaplar/alias kontrolü yap
      const currentUser = auth.currentUser;
      if (currentUser) {
        try {
          const token = await currentUser.getIdToken(true);
          const res = await fetch('/api/auth/switch', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ targetUid }),
          });

          const json = await res.json();

          if (res.ok && json.customToken) {
            try {
              sessionStorage.removeItem('zk_dbuser_cache');
              sessionStorage.removeItem('zk_splash_shown');
            } catch {}

            await signInWithCustomToken(auth, json.customToken);
            window.location.href = '/';
            return;
          }
        } catch (e) {
          console.warn('DB switch failed:', e);
        }
      }

      // 3. Cihaz token'ı veya DB bağlantısı yoksa şifre ekranına yönlendir ve kullanıcı adını doldur
      const usernameParam = targetSavedAcc?.username ? `?username=${encodeURIComponent(targetSavedAcc.username)}` : '';
      toast(`@${targetSavedAcc?.username || 'Kullanıcı'} hesabınız için şifrenizle giriş yapılması gerekiyor. Yönlendiriliyorsunuz...`, 'info', 4000);
      setTimeout(() => {
        router.push(`/giris-yap${usernameParam}`);
      }, 1000);
      setSwitchingAccountUid(null);
    } catch (e) {
      console.error('Hesap geçiş hatası:', e);
      toast('Hesap değiştirilirken bir hata oluştu.', 'error');
      setSwitchingAccountUid(null);
    }
  };

  // Scroll event throttled with requestAnimationFrame
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMobileMenuOpen]);

  // Reset add sheet state on close
  useEffect(() => {
    if (!showMobileAddMenu) {
      setActiveAddTab('menu');
      setPostContent('');
      setPostImages([]);
      setSubmitError(null);
    }
  }, [showMobileAddMenu]);

  // Mobil Görsel Yükleme
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setIsUploading(true);
    setUploadProgress(10);
    setSubmitError(null);

    try {
      const downloadUrl = await uploadFileToServer(file, firebaseUser.idToken, 'posts', (pct) => {
        setUploadProgress(pct);
      });
      setPostImages((prev) => [...prev, downloadUrl]);
    } catch (err: any) {
      console.error('Görsel yükleme hatası:', err);
      setSubmitError('Resim yüklenemedi: ' + (err?.message || 'Bilinmeyen hata'));
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };


  // Mobil Gönderi Kaydetme/Paylaşma
  const handlePostSubmit = async () => {
    if (!postContent.trim() || !firebaseUser) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/user/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({
          content: postContent,
          imageUrls: postImages
        })
      });

      if (res.ok) {
        setPostContent('');
        setPostImages([]);
        setShowMobileAddMenu(false);
        setActiveAddTab('menu');
        
        // Refresh or redirect
        if (window.location.pathname === '/') {
          window.location.reload();
        } else {
          window.location.href = '/';
        }
      } else {
        const json = await res.json();
        setSubmitError(json.error || 'Gönderi paylaşılamadı.');
      }
    } catch (err) {
      setSubmitError('Bağlantı hatası.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const navLinks = [
    { href: '/', label: t('nav.home') },
    { href: '/projeler', label: t('nav.projects') },
    { href: '/makale', label: t('nav.articles') },
    { href: '/kesfet', label: t('nav.explore') },
    { href: '/kulupler', label: t('nav.clubs') },
    { href: '/forum', label: t('nav.forum') },
  ];

  return (
    <>
      {/* ÜST TOP BAR NAVBAR */}
      <header
        className={cn(
          'sticky top-0 z-40 w-full transition-all duration-300',
          isScrolled
            ? 'bg-background/80 backdrop-blur-xl border-b border-border shadow-sm'
            : 'bg-transparent border-b border-border/20'
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo / Sol Bölüm (Mobil & PC Ortak) */}
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group">
                <img
                  src="/logo.png"
                  alt="ideora"
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain transition-transform group-hover:scale-105"
                />
                <span
                  className="text-lg sm:text-xl font-black tracking-tight leading-none select-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ideora
                </span>
              </Link>
            </div>

            {/* Masaüstü Nav Linkleri */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'relative px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200',
                    pathname === link.href
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  )}
                >
                  {link.label}
                  {pathname === link.href && (
                    <motion.div
                      layoutId="nav-underline"
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-brand-primary rounded-full"
                    />
                  )}
                </Link>
              ))}
            </nav>

            {/* Sağ Araçlar (PC ve Mobil Ortak/Özelleştirilmiş) */}
            <div className="flex items-center gap-2">
              
              {/* Masaüstü Hızlı Ekleme (+) Butonu */}
              {isAuthenticated && (
                <div className="hidden md:block relative dropdown-trigger mr-1">
                  <button
                    onClick={() => toggleDropdown('plus')}
                    className="px-3 py-1.5 rounded-full text-white bg-gradient-to-r from-brand-primary to-brand-primary-600 hover:from-brand-primary-hover hover:to-brand-primary-700 transition-all duration-300 flex items-center gap-1 shadow-lg shadow-brand-primary/20 border border-brand-primary/30 hover:scale-[1.03]"
                    aria-label="Hızlı Ekle"
                  >
                    <Plus className="w-4 h-4 text-white" />
                    <span className="text-[10px] font-extrabold uppercase tracking-wider select-none pr-0.5">Ekle</span>
                  </button>
                  
                  {activeDropdown === 'plus' && (
                    <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-card border border-border p-1.5 shadow-2xl z-50 dropdown-menu animate-in fade-in slide-in-from-top-1 duration-150">
                      <button
                        onClick={() => {
                          setActiveDropdown(null);
                          window.dispatchEvent(new CustomEvent('open-post-modal'));
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-secondary text-foreground transition-colors text-left"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-brand-primary" />
                        Gönderi Paylaş
                      </button>
                      <button
                        onClick={() => {
                          setActiveDropdown(null);
                          window.dispatchEvent(new CustomEvent('open-project-modal'));
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-secondary text-foreground transition-colors text-left"
                      >
                        <FolderDot className="w-3.5 h-3.5 text-emerald-500" />
                        Proje Ekle
                      </button>
                      <Link
                        href="/yazar-paneli?tab=yeni-yazi"
                        onClick={() => setActiveDropdown(null)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-secondary text-foreground transition-colors"
                      >
                        <PenLine className="w-3.5 h-3.5 text-amber-500" />
                        Makale Yaz
                      </Link>
                      <Link
                        href="/forum/yeni"
                        onClick={() => setActiveDropdown(null)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-secondary text-foreground transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-500" />
                        Tartışma Başlat
                      </Link>
                    </div>
                  )}
                </div>
              )}



              {/* Tema Değiştirici */}
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-250"
                aria-label="Temayı değiştir"
              >
                {theme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
              </button>

              {/* Dil Seçici (PC) */}
              <div className="hidden md:block relative dropdown-trigger">
                <button
                  onClick={() => toggleDropdown('lang')}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-200 flex items-center gap-1"
                  aria-label="Dil Değiştir"
                >
                  <Globe className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase">{language}</span>
                </button>
                {activeDropdown === 'lang' && (
                  <div className="absolute right-0 mt-1.5 w-32 rounded-xl bg-card border border-border p-1 shadow-2xl z-50 dropdown-menu animate-in fade-in duration-100">
                    {[
                      { code: 'tr', name: 'Türkçe' },
                      { code: 'en', name: 'English' },
                      { code: 'fr', name: 'Français' },
                      { code: 'ru', name: 'Русский' },
                    ].map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => { setLanguage(lang.code as Language); setActiveDropdown(null); }}
                        className={cn(
                          'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium hover:bg-secondary transition-colors text-left',
                          language === lang.code ? 'text-primary bg-secondary/50 font-bold' : 'text-muted-foreground'
                        )}
                      >
                        {lang.name}
                        {language === lang.code && <span className="text-[10px]">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Masaüstü Auth / Profil Dropdown */}
              <div className="hidden md:flex items-center">
                {isLoading ? (
                  <div className="w-24 h-9 rounded-lg bg-secondary/50 animate-pulse mr-1" />
                ) : isAuthenticated && dbUser ? (
                  <>
                    <Link
                      href="/bildirimler"
                      className="p-2 rounded-xl border border-border/60 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all relative flex items-center justify-center mr-2"
                      title="Bildirimler"
                    >
                      <Bell className="w-4 h-4" />
                      {unreadNotificationCount > 0 && (
                        <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-brand-primary text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                          {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                        </span>
                      )}
                    </Link>
                    
                    <div className="relative dropdown-trigger">
                      <button
                        onClick={() => toggleDropdown('user')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium hover:bg-secondary transition-colors duration-200"
                        aria-label="Kullanıcı Menüsü"
                      >
                        {dbUser.avatar_url ? (
                          <div className="w-6 h-6 rounded-full overflow-hidden relative">
                            <Image
                              src={dbUser.avatar_url}
                              alt={dbUser.display_name ?? dbUser.username}
                              fill
                              sizes="24px"
                              priority
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <User className="w-4 h-4 text-brand-primary" />
                        )}
                        <span className="max-w-[100px] truncate">
                          {dbUser.display_name ?? dbUser.username}
                        </span>
                        <span className="text-[10px] text-muted-foreground">▼</span>
                      </button>

                      {activeDropdown === 'user' && (
                        <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-card border border-border shadow-2xl z-50 dropdown-menu animate-in fade-in slide-in-from-top-1 duration-150 overflow-hidden">
                          {/* Mevcut Hesap */}
                          <div className="px-4 pt-4 pb-3 border-b border-border/60">
                            <div className="flex items-center gap-3">
                              {dbUser.avatar_url ? (
                                <div className="w-10 h-10 rounded-full overflow-hidden relative border-2 border-brand-primary flex-shrink-0">
                                  <Image src={dbUser.avatar_url} alt={dbUser.display_name ?? dbUser.username} fill sizes="40px" className="object-cover" />
                                </div>
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-sm text-foreground border-2 border-brand-primary flex-shrink-0">
                                  {(dbUser.display_name ?? dbUser.username).slice(0,2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-xs text-foreground truncate">{dbUser.display_name ?? dbUser.username}</p>
                                <p className="text-[10px] text-muted-foreground truncate">@{dbUser.username}</p>
                              </div>
                              <span className="w-4 h-4 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
                                <span className="text-white text-[8px] font-black">✓</span>
                              </span>
                            </div>
                          </div>

                          {/* Kayıtlı ve Bağlı Diğer Hesaplar */}
                          {allOtherAccounts.length > 0 && (
                            <div className="py-1 border-b border-border/60 max-h-48 overflow-y-auto">
                              <p className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Diğer Hesaplar
                              </p>
                              {allOtherAccounts.map((acc) => (
                                <button
                                  key={acc.id}
                                  onClick={() => { handleSwitch(acc.id); setActiveDropdown(null); }}
                                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary transition-colors text-left group"
                                >
                                  {acc.avatar_url ? (
                                    <div className="w-8 h-8 rounded-full overflow-hidden relative border border-border flex-shrink-0">
                                      <Image src={acc.avatar_url} alt={acc.username} fill sizes="32px" className="object-cover" />
                                    </div>
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-secondary/60 flex items-center justify-center font-bold text-[11px] text-muted-foreground border border-border flex-shrink-0">
                                      {(acc.display_name ?? acc.username ?? '?').slice(0,2).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-foreground truncate group-hover:text-brand-primary transition-colors">
                                      {acc.display_name ?? acc.username}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground truncate">@{acc.username}</p>
                                  </div>
                                  <span className="text-muted-foreground text-[10px] group-hover:translate-x-0.5 transition-transform">›</span>
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Hesap Linkleri */}
                          <div className="py-1 border-b border-border/60">
                            <Link
                              href={`/${dbUser.username}`}
                              onClick={() => setActiveDropdown(null)}
                              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold hover:bg-secondary text-foreground transition-colors"
                            >
                              <User className="w-3.5 h-3.5 text-brand-primary" />
                              {t('nav.profile')}
                            </Link>
                            <Link
                              href="/ayarlar"
                              onClick={() => setActiveDropdown(null)}
                              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold hover:bg-secondary text-foreground transition-colors"
                            >
                              <Settings className="w-3.5 h-3.5 text-emerald-500" />
                              {t('nav.settings')}
                            </Link>
                            {(dbUser.role === 'author' || dbUser.role === 'editor' || dbUser.role === 'admin') && (
                              <Link href="/yazar-paneli" onClick={() => setActiveDropdown(null)} className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold hover:bg-secondary text-foreground transition-colors">
                                <PenLine className="w-3.5 h-3.5 text-amber-500" />
                                {t('nav.authorPanel')}
                              </Link>
                            )}
                            {['editor', 'admin'].includes(dbUser.role) && (
                              <Link href="/editor-paneli" onClick={() => setActiveDropdown(null)} className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold hover:bg-secondary text-foreground transition-colors">
                                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                                {t('nav.editorPanel')}
                              </Link>
                            )}
                            {dbUser.role === 'admin' && (
                              <Link href="/admin-paneli" onClick={() => setActiveDropdown(null)} className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold hover:bg-secondary text-foreground transition-colors">
                                <PenLine className="w-3.5 h-3.5 text-purple-400" />
                                {t('nav.adminPanel')}
                              </Link>
                            )}
                          </div>

                          {/* Alt: Hesaba Geç + Çıkış */}
                          <div className="p-2 space-y-1">
                            <Link
                              href="/giris-yap"
                              onClick={() => setActiveDropdown(null)}
                              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border/60 hover:bg-secondary text-xs font-bold text-foreground transition-colors"
                            >
                              <LogIn className="w-3.5 h-3.5" />
                              Mevcut Hesaba Giriş Yap
                            </Link>
                            <Link
                              href="/kayit-ol"
                              onClick={() => setActiveDropdown(null)}
                              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border/60 hover:bg-secondary text-xs font-bold text-foreground transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5 text-brand-primary" />
                              <span>Yeni Hesap <span className="text-brand-primary">+</span></span>
                            </Link>
                            <button
                              onClick={async () => {
                                try { sessionStorage.removeItem('zk_dbuser_cache'); } catch {}
                                if (signOutUser) await signOutUser();
                                else { const { signOut } = await import('firebase/auth'); const { auth } = await import('@/lib/firebase/clientApp'); await signOut(auth); }
                                window.location.href = '/';
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-destructive/10 text-destructive text-xs font-bold transition-colors text-left"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              {t('nav.logout')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <Link
                    href="/giris-yap"
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-brand-primary text-white hover:bg-brand-primary-hover transition-colors duration-200"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {t('nav.login')}
                  </Link>
                )}
              </div>
              
              {/* Mobil: Sağ Üst Araçlar & Profil Menüsü */}
              <div className="md:hidden flex items-center gap-1.5">
                {isAuthenticated && (
                  <Link
                    href="/bildirimler"
                    className={cn(
                      "p-1.5 rounded-lg text-muted-foreground relative touch-manipulation",
                      pathname === '/bildirimler' && "text-brand-primary"
                    )}
                  >
                    <Bell className="w-5 h-5" />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-brand-primary text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                        {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                      </span>
                    )}
                  </Link>
                )}

                {/* Kırmızı Ekle Butonu */}
                {isAuthenticated ? (
                  <button
                    onClick={() => setShowMobileAddMenu(true)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-primary text-white text-xs font-bold shadow-md shadow-brand-primary/20 active:scale-95 transition-all touch-manipulation"
                    aria-label="Hızlı Ekle"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Ekle</span>
                  </button>
                ) : (
                  <Link
                    href="/giris-yap"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-primary text-white text-xs font-bold shadow-md shadow-brand-primary/20 active:scale-95 transition-all touch-manipulation"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Giriş</span>
                  </Link>
                )}

                {/* Tema Değiştirici */}
                <button
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="p-1.5 rounded-lg text-muted-foreground active:bg-secondary/60 transition-colors touch-manipulation"
                  aria-label="Temayı değiştir"
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>

                {/* Hesap İşareti Sağ Üstte */}
                {isAuthenticated && dbUser ? (
                  <button
                    onClick={() => setShowAccountSwitcher(true)}
                    className="p-0.5 rounded-full text-muted-foreground active:bg-secondary/60 transition-colors touch-manipulation flex items-center justify-center"
                    aria-label="Hesap Değiştir / Profil"
                  >
                    {dbUser.avatar_url ? (
                      <div className={cn(
                        "relative w-7 h-7 rounded-full overflow-hidden border-2",
                        pathname.startsWith(`/${dbUser.username}`) ? "border-brand-primary" : "border-border"
                      )}>
                        <Image src={dbUser.avatar_url} alt={dbUser.username} fill sizes="28px" className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-foreground border border-border">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                ) : (
                  <Link
                    href="/giris-yap"
                    className="p-1.5 rounded-lg text-muted-foreground active:bg-secondary/60 transition-colors touch-manipulation"
                    aria-label="Giriş Yap"
                  >
                    <User className="w-5 h-5" />
                  </Link>
                )}
              </div>

            </div>
          </div>
        </div>
      </header>

      {/* MOBİL BOTTOM NAVIGATION BAR */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-xl border-t border-border/80 flex justify-around items-center h-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:hidden pb-safe px-1">
        {/* Anasayfa */}
        <Link 
          href="/" 
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full text-muted-foreground transition-all active:scale-95 touch-manipulation", 
            pathname === '/' && "text-brand-primary font-bold"
          )}
        >
          <Home className="w-4.5 h-4.5" />
          <span className="text-[9px] font-medium mt-0.5 whitespace-nowrap">Anasayfa</span>
        </Link>

        {/* Projeler */}
        <Link 
          href="/projeler" 
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full text-muted-foreground transition-all active:scale-95 touch-manipulation", 
            pathname.startsWith('/projeler') && "text-brand-primary font-bold"
          )}
        >
          <FolderDot className="w-4.5 h-4.5" />
          <span className="text-[9px] font-medium mt-0.5 whitespace-nowrap">Projeler</span>
        </Link>

        {/* Makaleler */}
        <Link 
          href="/makale" 
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full text-muted-foreground transition-all active:scale-95 touch-manipulation", 
            pathname.startsWith('/makale') && "text-brand-primary font-bold"
          )}
        >
          <BookOpen className="w-4.5 h-4.5" />
          <span className="text-[9px] font-medium mt-0.5 whitespace-nowrap">Makaleler</span>
        </Link>

        {/* Kulüpler */}
        <Link 
          href="/kulupler" 
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full text-muted-foreground transition-all active:scale-95 touch-manipulation", 
            pathname.startsWith('/kulupler') && "text-brand-primary font-bold"
          )}
        >
          <Users className="w-4.5 h-4.5" />
          <span className="text-[9px] font-medium mt-0.5 whitespace-nowrap">Kulüpler</span>
        </Link>

        {/* Forum */}
        <Link 
          href="/forum" 
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full text-muted-foreground transition-all active:scale-95 touch-manipulation", 
            pathname.startsWith('/forum') && "text-brand-primary font-bold"
          )}
        >
          <MessageSquare className="w-4.5 h-4.5" />
          <span className="text-[9px] font-medium mt-0.5 whitespace-nowrap">Forum</span>
        </Link>

        {/* Keşfet */}
        <Link 
          href="/kesfet" 
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full text-muted-foreground transition-all active:scale-95 touch-manipulation", 
            pathname.startsWith('/kesfet') && "text-brand-primary font-bold"
          )}
        >
          <Compass className="w-4.5 h-4.5" />
          <span className="text-[9px] font-medium mt-0.5 whitespace-nowrap">Keşfet</span>
        </Link>
      </div>

      {/* MOBİL HIZLI EKLEME DRAWER / BOTTOM SHEET */}
      <AnimatePresence>
        {showMobileAddMenu && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 md:hidden"
              onClick={() => setShowMobileAddMenu(false)}
            />
            {/* Bottom Sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              className="fixed bottom-0 left-0 right-0 bg-card rounded-t-3xl border-t border-border z-50 p-6 space-y-4 md:hidden pb-safe max-h-[85vh] max-h-[85dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-brand-primary" />
                  {activeAddTab === 'menu' ? 'Hızlı Ekle / Paylaş' : 'Yeni Gönderi Paylaş'}
                </h3>
                <button 
                  onClick={() => setShowMobileAddMenu(false)}
                  className="p-1 rounded-lg hover:bg-secondary text-muted-foreground"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {activeAddTab === 'menu' ? (
                <div className="grid grid-cols-1 gap-2 pt-2">
                  <button
                    onClick={() => {
                      setShowMobileAddMenu(false);
                      setTimeout(() => window.dispatchEvent(new CustomEvent('open-post-modal')), 150);
                    }}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/40 border border-border/80 hover:bg-secondary text-sm font-semibold transition-all active:scale-[0.99] touch-manipulation w-full text-left"
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-4 h-4 text-brand-primary" />
                      <span>Gönderi Paylaş</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </button>

                  <button
                    onClick={() => {
                      setShowMobileAddMenu(false);
                      setTimeout(() => window.dispatchEvent(new CustomEvent('open-project-modal')), 150);
                    }}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/40 border border-border/80 hover:bg-secondary text-sm font-semibold transition-all active:scale-[0.99] touch-manipulation w-full text-left"
                  >
                    <div className="flex items-center gap-3">
                      <FolderDot className="w-4 h-4 text-emerald-500" />
                      <span>Proje Paylaş</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </button>

                  <Link
                    href="/yazar-paneli?tab=yeni-yazi"
                    onClick={() => setShowMobileAddMenu(false)}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/40 border border-border/80 hover:bg-secondary text-sm font-semibold transition-all active:scale-[0.99] touch-manipulation"
                  >
                    <div className="flex items-center gap-3">
                      <PenLine className="w-4 h-4 text-amber-500" />
                      <span>Makale Yaz</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </Link>

                  <Link
                    href="/forum/yeni"
                    onClick={() => setShowMobileAddMenu(false)}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/40 border border-border/80 hover:bg-secondary text-sm font-semibold transition-all active:scale-[0.99] touch-manipulation"
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-4 h-4 text-cyan-500" />
                      <span>Tartışma Başlat</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </Link>

                  <Link
                    href="/kulupler"
                    onClick={() => setShowMobileAddMenu(false)}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/40 border border-border/80 hover:bg-secondary text-sm font-semibold transition-all active:scale-[0.99] touch-manipulation"
                  >
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-rose-500" />
                      <span>Kulüpleri Keşfet / Kur</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </Link>
                </div>
              ) : (
                // GÖNDERİ PAYLAŞMA FORMU
                <div className="space-y-4 pt-2">
                  <textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Kampüste neler oluyor?"
                    className="w-full min-h-[100px] p-3 rounded-xl border border-border bg-secondary/20 focus:outline-none focus:ring-1 focus:ring-brand-primary text-sm resize-none"
                  />

                  {/* Resim Yükleme ve Önizleme */}
                  <div className="flex flex-wrap gap-2 items-center">
                    {postImages.map((img, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-border">
                        <Image src={img} alt="Post image" fill sizes="64px" className="object-cover" />
                        <button
                          type="button"
                          onClick={() => setPostImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white hover:text-red-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}

                    {isUploading ? (
                      <div className="w-16 h-16 rounded-lg border border-dashed border-border flex flex-col items-center justify-center bg-secondary/10">
                        <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
                        <span className="text-[8px] text-muted-foreground mt-1">
                          {uploadProgress ? `${Math.round(uploadProgress)}%` : 'Yükleniyor'}
                        </span>
                      </div>
                    ) : (
                      postImages.length < 4 && (
                        <label className="w-16 h-16 rounded-lg border border-dashed border-border/80 hover:border-brand-primary flex flex-col items-center justify-center cursor-pointer hover:bg-secondary/30 transition-all">
                          <Camera className="w-4.5 h-4.5 text-muted-foreground" />
                          <span className="text-[8px] text-muted-foreground mt-1">Fotoğraf</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                      )
                    )}
                  </div>

                  {submitError && (
                    <p className="text-xs text-red-500 font-semibold">{submitError}</p>
                  )}

                  {/* Eylemler */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setActiveAddTab('menu'); setSubmitError(null); }}
                      className="flex-1 py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground transition-all"
                    >
                      Geri
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting || !postContent.trim()}
                      onClick={handlePostSubmit}
                      className="flex-1 py-2.5 rounded-xl bg-brand-primary text-white hover:bg-brand-primary-hover text-xs font-semibold disabled:opacity-50 transition-all flex items-center justify-center gap-1.5"
                    >
                      {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Paylaş
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* INSTAGRAM TARZI HESAP DEĞIŞTIRICI MODAL */}
      <AnimatePresence>
        {showAccountSwitcher && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
              onClick={() => setShowAccountSwitcher(false)}
            />
            {/* Bottom Sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed bottom-0 left-0 right-0 bg-card rounded-t-3xl border-t border-border z-50 pb-safe overflow-hidden max-h-[85vh] max-h-[85dvh]"
            >
              {/* Üst çizgi */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>

              {/* Logo alanı */}
              <div className="flex items-center justify-between px-5 pt-2 pb-3">
                <button
                  onClick={() => {
                    setShowAccountSwitcher(false);
                    setIsEditingAccountsMode(false);
                  }}
                  className="p-2 rounded-full text-muted-foreground hover:bg-secondary transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Hesaplar</p>
                  <p className="text-xs font-black text-foreground" style={{ fontFamily: 'var(--font-display)' }}>ideora</p>
                </div>
                <button
                  onClick={() => setIsEditingAccountsMode((prev) => !prev)}
                  className="text-xs font-bold text-brand-primary hover:underline px-2 py-1"
                >
                  {isEditingAccountsMode ? 'Bitti' : 'Düzenle'}
                </button>
              </div>

              {/* Hesap Listesi */}
              <div className="px-4 pb-2 space-y-2 max-h-72 overflow-y-auto">
                {/* Mevcut aktif hesap */}
                {dbUser && (
                  <button
                    onClick={() => { setShowAccountSwitcher(false); window.location.href = `/${dbUser.username}`; }}
                    className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-secondary/30 border border-brand-primary/20 hover:bg-secondary/60 transition-all active:scale-[0.99] touch-manipulation text-left"
                  >
                    {dbUser.avatar_url ? (
                      <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-brand-primary flex-shrink-0">
                        <Image src={dbUser.avatar_url} alt={dbUser.username} fill sizes="44px" className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center font-bold text-sm text-foreground border-2 border-brand-primary flex-shrink-0">
                        {(dbUser.display_name ?? dbUser.username).slice(0,2).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{dbUser.display_name ?? dbUser.username}</p>
                      <p className="text-[11px] text-muted-foreground truncate">@{dbUser.username}</p>
                    </div>
                    <div className="w-5 h-5 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-[10px] font-black">✓</span>
                    </div>
                  </button>
                )}

                {/* Diğer kayıtlı ve bağlı hesaplar */}
                {allOtherAccounts.map((acc: UserAccount) => (
                  <div key={acc.id} className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (!isEditingAccountsMode) {
                          handleSwitch(acc.id);
                          setShowAccountSwitcher(false);
                        }
                      }}
                      className="flex-1 flex items-center gap-3.5 p-3.5 rounded-2xl bg-secondary/20 border border-border/60 hover:bg-secondary/50 transition-all active:scale-[0.99] touch-manipulation text-left"
                    >
                      {acc.avatar_url ? (
                        <div className="relative w-11 h-11 rounded-full overflow-hidden border border-border flex-shrink-0">
                          <Image src={acc.avatar_url} alt={acc.username} fill sizes="44px" className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-secondary/60 flex items-center justify-center font-bold text-sm text-muted-foreground border border-border flex-shrink-0">
                          {(acc.display_name ?? acc.username ?? '?').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-foreground truncate">{acc.display_name ?? acc.username}</p>
                          {acc.is_linked ? (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-accent/15 text-brand-accent border border-brand-accent/30">
                              Merkez Bağlı
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                              Kayıtlı Cihaz
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">@{acc.username}</p>
                      </div>
                      {!isEditingAccountsMode && <span className="text-muted-foreground text-lg leading-none">›</span>}
                    </button>

                    {/* Düzenleme modunda, Hesaplar Merkezi ile bağlı olmayanlar için sil/çıkış butonu */}
                    {isEditingAccountsMode && !acc.is_linked && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLocalAccount(acc.id)}
                        className="p-3 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-all flex-shrink-0"
                        title="Hesabı Listeden Kaldır"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Alt Butonlar */}
              <div className="px-4 pt-2 pb-4 space-y-2.5 border-t border-border/40">
                <Link
                  href="/giris-yap"
                  onClick={() => setShowAccountSwitcher(false)}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-secondary/40 border border-border/60 hover:bg-secondary transition-all text-sm font-bold text-foreground active:scale-[0.99] touch-manipulation"
                >
                  <LogIn className="w-4 h-4" />
                  Mevcut Hesaba Giriş Yap
                </Link>
                <Link
                  href="/kayit-ol"
                  onClick={() => setShowAccountSwitcher(false)}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-secondary/40 border border-border/60 hover:bg-secondary transition-all text-sm font-bold text-foreground active:scale-[0.99] touch-manipulation"
                >
                  <Plus className="w-4 h-4 text-brand-primary" />
                  Yeni Hesap <span className="text-brand-primary font-black">+</span>
                </Link>
                <button
                  onClick={async () => {
                    try { sessionStorage.removeItem('zk_dbuser_cache'); } catch {}
                    if (signOutUser) await signOutUser();
                    else { const { signOut } = await import('firebase/auth'); const { auth } = await import('@/lib/firebase/clientApp'); await signOut(auth); }
                    setShowAccountSwitcher(false);
                    window.location.href = '/';
                  }}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl border border-destructive/20 bg-destructive/5 hover:bg-destructive/10 transition-all text-sm font-bold text-destructive active:scale-[0.99] touch-manipulation"
                >
                  <LogOut className="w-4 h-4" />
                  Çıkış Yap
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* MOBİL YAN MENÜ / SETTINGS SLIDE-IN */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />

            {/* Menü Paneli */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-card border-l border-border z-50 flex flex-col p-6 shadow-2xl md:hidden"
            >
              {/* Menü Başlık */}
              <div className="flex items-center justify-between mb-8 border-b border-border/60 pb-3">
                <span className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">
                  Hesap & Ayarlar
                </span>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
                  aria-label="Menüyü kapat"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Arayüz / Profil Linkleri */}
              <div className="flex flex-col gap-2 flex-1">
                {isAuthenticated && dbUser ? (
                  <>
                    <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-2xl border border-border/80 mb-4">
                      {dbUser.avatar_url ? (
                        <div className="w-10 h-10 rounded-full overflow-hidden relative border border-border flex-shrink-0">
                          <Image src={dbUser.avatar_url} alt={dbUser.username} fill sizes="40px" className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground border border-border flex-shrink-0">
                          {dbUser.username.slice(0,2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-foreground truncate">{dbUser.display_name ?? dbUser.username}</p>
                        <p className="text-[10px] text-muted-foreground truncate">@{dbUser.username}</p>
                      </div>
                    </div>

                    <Link
                      href={`/${dbUser.username}`}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-secondary text-sm font-semibold transition-colors touch-manipulation"
                    >
                      <User className="w-4 h-4 text-brand-primary" />
                      <span>{t('nav.profile')}</span>
                    </Link>

                    {(dbUser.role === 'author' || dbUser.role === 'editor' || dbUser.role === 'admin') && (
                      <Link
                        href="/yazar-paneli"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3.5 rounded-xl hover:bg-secondary text-sm font-semibold transition-colors touch-manipulation"
                      >
                        <PenLine className="w-4 h-4 text-amber-550" />
                        <span>{t('nav.authorPanel')}</span>
                      </Link>
                    )}

                    {['editor', 'admin'].includes(dbUser.role) && (
                      <Link
                        href="/editor-paneli"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3.5 rounded-xl hover:bg-secondary text-sm font-semibold transition-colors touch-manipulation"
                      >
                        <ShieldCheck className="w-4 h-4 text-blue-400" />
                        <span>{t('nav.editorPanel')}</span>
                      </Link>
                    )}
                    {dbUser.role === 'admin' && (
                      <Link
                        href="/admin-paneli"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3.5 rounded-xl hover:bg-secondary text-sm font-semibold transition-colors touch-manipulation"
                      >
                        <Settings className="w-4 h-4 text-purple-400" />
                        <span>{t('nav.adminPanel')}</span>
                      </Link>
                    )}

                    <Link
                      href="/ayarlar"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-secondary text-sm font-semibold transition-colors touch-manipulation"
                    >
                      <Settings className="w-4 h-4 text-emerald-500" />
                      <span>{t('nav.settings')}</span>
                    </Link>
                  </>
                ) : (
                  <Link
                    href="/giris-yap"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-brand-primary text-white font-bold justify-center shadow-lg shadow-brand-primary/20 touch-manipulation mb-3"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t('nav.login')}</span>
                  </Link>
                )}

                {/* Mobil Menü Tüm Sayfalar Bağlantısı */}
                <div className="pt-2 border-t border-border/60">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground px-4 mb-2">
                    Platform Sayfaları
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 px-1">
                    <Link
                      href="/"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors",
                        pathname === '/' ? "bg-brand-primary/10 text-brand-primary" : "hover:bg-secondary text-foreground"
                      )}
                    >
                      <Home className="w-4 h-4" />
                      <span>Anasayfa</span>
                    </Link>
                    <Link
                      href="/projeler"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors",
                        pathname.startsWith('/projeler') ? "bg-brand-primary/10 text-brand-primary" : "hover:bg-secondary text-foreground"
                      )}
                    >
                      <FolderDot className="w-4 h-4" />
                      <span>Projeler</span>
                    </Link>
                    <Link
                      href="/makale"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors",
                        pathname.startsWith('/makale') ? "bg-brand-primary/10 text-brand-primary" : "hover:bg-secondary text-foreground"
                      )}
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Makaleler</span>
                    </Link>
                    <Link
                      href="/kulupler"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors",
                        pathname.startsWith('/kulupler') ? "bg-brand-primary/10 text-brand-primary" : "hover:bg-secondary text-foreground"
                      )}
                    >
                      <Users className="w-4 h-4" />
                      <span>Kulüpler</span>
                    </Link>
                    <Link
                      href="/forum"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors",
                        pathname.startsWith('/forum') ? "bg-brand-primary/10 text-brand-primary" : "hover:bg-secondary text-foreground"
                      )}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Forum</span>
                    </Link>
                    <Link
                      href="/kesfet"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-colors",
                        pathname.startsWith('/kesfet') ? "bg-brand-primary/10 text-brand-primary" : "hover:bg-secondary text-foreground"
                      )}
                    >
                      <Compass className="w-4 h-4" />
                      <span>Keşfet</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Alt: Hesap Değiştirici, Tema & Çıkış */}
              <div className="border-t border-border pt-4 flex flex-col gap-2">
                {isAuthenticated && linkedAccounts.length > 0 && (
                  <div className="p-3 bg-secondary/20 rounded-xl border border-border/60 mb-2">
                    <span className="block text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground mb-2">Hesap Değiştir</span>
                    <div className="flex flex-col gap-1.5">
                      {linkedAccounts.map((acc) => (
                        <button
                          key={acc.id}
                          onClick={() => { handleSwitch(acc.id); setIsMobileMenuOpen(false); }}
                          className="w-full flex items-center justify-between p-2 rounded-lg bg-card hover:bg-secondary border border-border/80 text-xs font-semibold text-foreground transition-all text-left touch-manipulation"
                        >
                          <span>@{acc.username}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}


                {isAuthenticated && (
                  <button
                    onClick={async () => {
                      try { sessionStorage.removeItem('zk_dbuser_cache'); } catch {}
                      if (signOutUser) await signOutUser();
                      else { const { signOut } = await import('firebase/auth'); const { auth } = await import('@/lib/firebase/clientApp'); await signOut(auth); }
                      window.location.href = '/';
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-destructive/10 text-destructive text-sm font-bold transition-colors text-left touch-manipulation"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Çıkış Yap</span>
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>


    </>
  );
}
