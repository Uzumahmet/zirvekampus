'use client';

import { useState, Suspense, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signInWithCustomToken,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase/clientApp';
import Image from 'next/image';
import { Eye, EyeOff, Chrome, AlertCircle, Loader2, ArrowLeft, UserPlus, LogIn, ShieldCheck, Mail, ArrowRight, PenLine, Users, GraduationCap, MessageSquare, KeyRound, Sparkles, CheckCircle2, Smartphone, X } from 'lucide-react';
import GoogleSetPasswordModal from '@/components/auth/google-set-password-modal';
import SaveSessionModal, { UserSaveData } from '@/components/auth/save-session-modal';
import PasswordStrengthMeter, { validatePasswordRules } from '@/components/ui/PasswordStrengthMeter';
import { useConfirm } from '@/components/ui/confirm-modal';
import { useToast } from '@/components/ui/toast';

const sanitizeUsername = (val: string) => {
  const charMap: { [key: string]: string } = {
    'ç': 'c', 'Ç': 'c',
    'ğ': 'g', 'Ğ': 'g',
    'ı': 'i', 'I': 'i', 'İ': 'i',
    'ö': 'o', 'Ö': 'o',
    'ş': 's', 'Ş': 's',
    'ü': 'u', 'Ü': 'u'
  };
  let cleaned = val.split('').map(char => charMap[char] || char).join('').toLowerCase();
  cleaned = cleaned.replace(/[^a-z0-9_.-]/g, '');
  return cleaned;
};

function GirisYapContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';
  
  const [activeTab, setActiveTab] = useState<'giris' | 'kayit' | 'sifremi-unuttum'>('giris');
  
  // Giriş Formu Eyaletleri
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  // Şifre Sıfırlama Eyaletleri
  const [resetEmailOrUsername, setResetEmailOrUsername] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMaskedEmail, setResetMaskedEmail] = useState('');

  // Kayıt Formu Eyaletleri
  const [displayName, setDisplayName] = useState('');
  const [registerUsername, setRegisterUsername] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [termsApproved, setTermsApproved] = useState(false);
  const [crossBorderConsent, setCrossBorderConsent] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // E-Posta Doğrulama ve Sayaç Eyaletleri (Yeni)
  const [verificationStep, setVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [resolvedRegisterEmail, setResolvedRegisterEmail] = useState('');
  const [resolvedBaseEmail, setResolvedBaseEmail] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  // URL'den gelen tab parametresini dinle
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'kayit') {
      setActiveTab('kayit');
    } else if (tabParam === 'giris') {
      setActiveTab('giris');
    }
    const userParam = searchParams.get('username');
    if (userParam) {
      setEmailOrUsername(userParam);
      setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 300);
    }
  }, [searchParams]);

  // Sayaç Etkisi
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCountdown]);

  const [showGooglePasswordModal, setShowGooglePasswordModal] = useState(false);

  // Cihazdaki Kayıtlı Hesaplar & Saklama Modalı Eyaletleri
  const [savedLocalAccounts, setSavedLocalAccounts] = useState<UserSaveData[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [userToSave, setUserToSave] = useState<UserSaveData | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('zk_saved_accounts');
      if (stored) {
        setSavedLocalAccounts(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const confirm = useConfirm();
  const { toast } = useToast();
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [quickLoginLoadingUid, setQuickLoginLoadingUid] = useState<string | null>(null);

  const handleRemoveSavedAccount = async (acc: UserSaveData) => {
    const ok = await confirm({
      title: 'Hesabı Cihazdan Kaldır',
      message: `@${acc.username} hesabını bu cihazdaki hızlı giriş listesinden kaldırmak istediğinize emin misiniz?`,
      confirmText: 'Kaldır',
      cancelText: 'İptal',
      variant: 'danger',
    });

    if (!ok) return;

    try {
      if (acc.deviceToken) {
        fetch('/api/auth/device-session', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: acc.id, deviceToken: acc.deviceToken }),
        }).catch(() => {});
      }

      const updated = savedLocalAccounts.filter((a) => a.id !== acc.id);
      localStorage.setItem('zk_saved_accounts', JSON.stringify(updated));
      setSavedLocalAccounts(updated);
      toast('Hesap bu cihazdan kaldırıldı.', 'info');
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickLogin = async (acc: UserSaveData) => {
    if (acc.deviceToken) {
      setQuickLoginLoadingUid(acc.id);
      try {
        const res = await fetch('/api/auth/device-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetUid: acc.id, deviceToken: acc.deviceToken }),
        });

        const data = await res.json();

        if (res.ok && data.customToken) {
          try {
            sessionStorage.removeItem('zk_dbuser_cache');
            sessionStorage.removeItem('zk_splash_shown');
          } catch {}

          await signInWithCustomToken(auth, data.customToken);
          toast(`@${acc.username} hesabına şifresiz giriş yapıldı!`, 'success');
          router.push(redirectUrl);
          return;
        } else {
          // Token geçersizse temizle ki sonraki şifreli girişte otomatik yenilensin
          const stored = localStorage.getItem('zk_saved_accounts');
          if (stored) {
            let accounts: UserSaveData[] = JSON.parse(stored);
            accounts = accounts.map((a) => (a.id === acc.id ? { ...a, deviceToken: undefined } : a));
            localStorage.setItem('zk_saved_accounts', JSON.stringify(accounts));
          }
        }
      } catch (err) {
        console.error('Hızlı giriş hatası:', err);
      } finally {
        setQuickLoginLoadingUid(null);
      }
    }

    // Cihaz token'ı yoksa veya süresi dolmuşsa: Kullanıcı adını yaz ve şifreye odaklan
    setEmailOrUsername(acc.username);
    toast(`Lütfen @${acc.username} hesabınızın şifresini girin.`, 'info');
    setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 150);
  };

  const checkAndPromptSaveSession = async (userUid: string, userEmail: string | null) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return false;

      const idToken = await currentUser.getIdToken();
      let freshDeviceToken: string | undefined;

      try {
        const res = await fetch('/api/auth/device-session', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          freshDeviceToken = data.deviceToken;
        }
      } catch (e) {
        console.warn('device-session fetch warning:', e);
      }

      const stored = localStorage.getItem('zk_saved_accounts');
      let accounts: (UserSaveData & { last_active: number })[] = stored ? JSON.parse(stored) : [];
      const existingIdx = accounts.findIndex((a) => a.id === userUid);

      // Eğer hesap zaten kayıtlı hesaplar listesindeyse token'ını otomatik yenile!
      if (existingIdx >= 0) {
        accounts[existingIdx] = {
          ...accounts[existingIdx],
          deviceToken: freshDeviceToken || accounts[existingIdx].deviceToken,
          last_active: Date.now(),
        };
        localStorage.setItem('zk_saved_accounts', JSON.stringify(accounts));
        return false; // Modal açmaya gerek yok, token başarıyla yenilendi
      }

      // Eğer hesap listede hiç yoksa kaydedilsin mi diye sor!
      let username = userEmail?.split('@')[0] || 'kullanici';
      let displayName: string | null = currentUser?.displayName || null;
      let avatarUrl: string | null = currentUser?.photoURL || null;

      try {
        const meRes = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (meRes.ok) {
          const dbData = await meRes.json();
          if (dbData.username) username = dbData.username;
          if (dbData.display_name) displayName = dbData.display_name;
          if (dbData.avatar_url) avatarUrl = dbData.avatar_url;
        }
      } catch (e) {
        console.warn('Session save me fetch error:', e);
      }

      setUserToSave({
        id: userUid,
        username,
        display_name: displayName,
        avatar_url: avatarUrl,
        deviceToken: freshDeviceToken,
      });
      setShowSaveModal(true);
      return true;
    } catch (e) {
      console.error('Session kaydetme kontrol hatası:', e);
    }
    return false;
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);

      const idToken = await result.user.getIdToken();
      const meRes = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });

      if (!meRes.ok) {
        const meData = await meRes.json().catch(() => ({}));
        if (meRes.status === 403 && meData.error) {
          const { signOut } = await import('firebase/auth');
          await signOut(auth);
          setError(meData.error);
          setGoogleLoading(false);
          return;
        }
      }

      const hasPassword = result.user.providerData.some((p) => p.providerId === 'password');
      if (!hasPassword) {
        setShowGooglePasswordModal(true);
      } else {
        const modalOpened = await checkAndPromptSaveSession(result.user.uid, result.user.email);
        if (!modalOpened) {
          router.push(redirectUrl);
        }
      }
    } catch (err: unknown) {
      setError('Google ile giriş başarısız. Lütfen tekrar deneyin.');
      console.error(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    let targetEmail = emailOrUsername.trim();

    try {
      // Eğer e-posta adresi değilse (kullanıcı adıysa) e-posta karşılığını çözümle
      if (!targetEmail.includes('@')) {
        const resolveRes = await fetch(`/api/auth/resolve?username=${encodeURIComponent(targetEmail.toLowerCase())}`);
        if (!resolveRes.ok) {
          const json = await resolveRes.json();
          setError(json.error || 'Bu kullanıcı adına ait bir hesap bulunamadı.');
          setIsLoading(false);
          return;
        }
        const resolveData = await resolveRes.json();
        targetEmail = resolveData.email;
      }

      const cred = await signInWithEmailAndPassword(auth, targetEmail, password);
      
      // Kullanıcı askıya alınmış mı / engellenmiş mi kontrol et
      const idToken = await cred.user.getIdToken();
      const meRes = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });

      if (!meRes.ok) {
        const meData = await meRes.json().catch(() => ({}));
        if (meRes.status === 403 && meData.error) {
          const { signOut } = await import('firebase/auth');
          await signOut(auth);
          setError(meData.error);
          setIsLoading(false);
          return;
        }
      }

      const modalOpened = await checkAndPromptSaveSession(cred.user.uid, cred.user.email);
      if (!modalOpened) {
        router.push(redirectUrl);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setError('Kullanıcı adı/E-posta veya şifre hatalı.');
      } else if (code === 'auth/user-not-found') {
        setError('Bu kullanıcı adı veya e-posta ile kayıtlı hesap bulunamadı.');
      } else if (code === 'auth/too-many-requests') {
        setError('Çok fazla deneme. Lütfen bir süre bekleyin.');
      } else {
        setError('Giriş yapılamadı. Lütfen tekrar deneyin.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!termsApproved) {
      setError('Lütfen Kullanıcı Sözleşmesi, Gizlilik Politikası ve KVKK Aydınlatma Metni\'ni onaylayın.');
      return;
    }

    if (!crossBorderConsent) {
      setError('Lütfen KVKK m. 9 kapsamındaki Yurtdışı Veri Aktarımı Açık Rıza Onayı\'nı verin.');
      return;
    }

    const passwordValidation = validatePasswordRules(password, registerUsername, registerEmail);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Lütfen kurallara uygun güvenli bir şifre girin.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Şifreler eşleşmiyor. Lütfen iki alana da aynı şifreyi girin.');
      return;
    }

    const cleanUsername = registerUsername.trim().toLowerCase();
    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      setError('Kullanıcı adı sadece küçük harf, rakam, alt çizgi (_), nokta (.) ve tire (-) içerebilir.');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Kayıt kontrolü yap ve doğrulama kodu gönder
      const checkRes = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registerEmail, username: cleanUsername }),
      });

      const checkData = await checkRes.json();
      if (!checkRes.ok) {
        setError(checkData.error || 'Doğrulama kodu gönderilemedi.');
        setIsLoading(false);
        return;
      }

      // 2. Doğrulama adımına geç
      setResolvedRegisterEmail(checkData.registerEmail);
      setResolvedBaseEmail(checkData.baseEmail);
      setVerificationStep(true);
      setResendCountdown(180); // 3 dakika bekleme süresi
    } catch (err: unknown) {
      setError('Bağlantı hatası. Lütfen tekrar deneyin.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCode.length !== 6) {
      setError('Doğrulama kodu 6 haneli olmalıdır.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 1. Kodu doğrula
      const verifyRes = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resolvedBaseEmail, code: verificationCode }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(verifyData.error || 'Doğrulama kodu geçersiz veya hatalı.');
        setIsLoading(false);
        return;
      }

      // 2. Firebase Authentication'a Kayıt Et (veya önceki yarım kalan kayıttan varsa oturum aç)
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, resolvedRegisterEmail, password);
          user = cred.user;
          await updateProfile(user, { displayName: displayName.trim() });
        } catch (firebaseErr: any) {
          if (firebaseErr?.code === 'auth/email-already-in-use') {
            const cred = await signInWithEmailAndPassword(auth, resolvedRegisterEmail, password);
            user = cred.user;
          } else {
            throw firebaseErr;
          }
        }
      }

      if (!user) throw new Error('Kullanıcı oturumu oluşturulamadı.');

      // 3. Supabase'e Kullanıcı Bilgilerini Kaydet
      const idToken = await user.getIdToken();
      const saveProfileRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          username: registerUsername.trim().toLowerCase(),
          displayName: displayName.trim(),
          email: resolvedRegisterEmail,
          baseEmail: resolvedBaseEmail,
        }),
      });

      if (!saveProfileRes.ok) {
        const saveProfileData = await saveProfileRes.json();
        setError(saveProfileData.error || 'Profil veritabanına kaydedilemedi.');
        setIsLoading(false);
        return;
      }

      // Başarılı yönlendirme
      router.push(redirectUrl);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/email-already-in-use') {
        setError('Bu e-posta ile zaten bir hesap mevcut.');
      } else if (code === 'auth/invalid-email') {
        setError('Geçersiz e-posta adresi.');
      } else if (code === 'auth/weak-password') {
        setError('Şifre çok zayıf. Daha güçlü bir şifre seç.');
      } else {
        setError('Kayıt tamamlanamadı. Lütfen tekrar deneyin.');
        console.error(err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCountdown > 0) return;
    setIsLoading(true);
    setError('');
    try {
      const checkRes = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registerEmail, username: registerUsername.trim().toLowerCase() }),
      });
      const checkData = await checkRes.json();
      if (!checkRes.ok) {
        setError(checkData.error || 'Doğrulama kodu tekrar gönderilemedi.');
        setIsLoading(false);
        return;
      }
      setResendCountdown(180);
      setVerificationCode('');
    } catch (err) {
      setError('Bağlantı hatası. Lütfen tekrar deneyin.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setError('');
    setResetSuccess(false);

    try {
      const res = await fetch('/api/auth/send-reset-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrUsername: resetEmailOrUsername }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Şifre sıfırlama bağlantısı gönderilemedi.');
        setResetLoading(false);
        return;
      }

      setResetMaskedEmail(data.maskedEmail);
      setResetSuccess(true);
    } catch (err: unknown) {
      setError('Bir hata oluştu. Lütfen tekrar deneyin.');
      console.error(err);
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* ─── SOL: Editorial Hero Panel (Tema Duyarlı & Modern) ────────── */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] bg-card/40 dark:bg-card/20 backdrop-blur-xl border-r border-border p-12 relative overflow-hidden transition-colors duration-200">
        {/* Arka Plan Glow Aksentleri */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-primary/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-brand-accent/5 rounded-full blur-[90px] pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <img
              src="/logo.png"
              alt="ideora Logo"
              className="h-10 w-auto object-contain group-hover:scale-105 transition-transform duration-300"
            />
            <span
              className="text-2xl font-black text-foreground tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ideora
            </span>
          </Link>
        </div>

        {/* Büyük Başlık & Özellikler */}
        <div className="relative z-10 my-auto py-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-[11px] font-bold tracking-widest uppercase mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Kampüs Topluluk Platformu</span>
          </div>

          <h2
            className="text-5xl font-black text-foreground leading-[1.15] mb-6"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Fikirlerini{' '}
            <span className="bg-gradient-to-r from-brand-primary via-rose-500 to-amber-500 bg-clip-text text-transparent italic">
              kampüsle
            </span>
            <br />
            paylaş.
          </h2>

          <p className="text-muted-foreground text-sm leading-relaxed max-w-sm mb-8">
            ideora&apos;te özgürce fikirlerini paylaş, üniversiteden diğer öğrencileri keşfet ve topluluk tartışmalarına yön ver.
          </p>

          {/* Özellikler */}
          <div className="space-y-4">
            {[
              { icon: PenLine, title: 'Zengin Metin Editörü', desc: 'Gelişmiş yayın editörüyle kolayca makale yaz ve paylaş' },
              { icon: Users, title: 'Öğrenci & Yazar Takibi', desc: 'Instagram tarzı takip sistemi ve hesaplar arası hızlı geçiş' },
              { icon: GraduationCap, title: 'Fakülte Keşfi', desc: 'Fakültendeki diğer öğrencileri, kulüpleri ve yazarları keşfet' },
              { icon: MessageSquare, title: 'Kampüs Forumu', desc: 'Topluluk forumunda sorular sor, tartışmalara ve anketlere katıl' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3.5 p-3 rounded-2xl bg-secondary/40 border border-border/40 hover:bg-secondary/70 transition-colors">
                <div className="p-2 rounded-xl bg-brand-primary/10 text-brand-primary shrink-0 mt-0.5">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.title}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alt Linkler & Sorumluluk Reddi */}
        <div className="relative z-10 space-y-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-4 flex-wrap">
            <Link href="/" className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-brand-primary transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              Ana Sayfaya Dön
            </Link>
            <span className="text-border">•</span>
            <Link href="/sozlesmeler/kullanici-sozlesmesi" className="hover:text-foreground transition-colors underline">Kullanıcı Sözleşmesi</Link>
            <Link href="/sozlesmeler/kvkk" className="hover:text-foreground transition-colors underline">KVKK Aydınlatma</Link>
            <Link href="/sozlesmeler/gizlilik-politikasi" className="hover:text-foreground transition-colors underline">Gizlilik Politikası</Link>
          </div>
          <p className="text-[10px] text-muted-foreground/60 border-t border-border/50 pt-3">
            ⚠️ Bu bağımsız bir öğrenci platformudur. Üniversite rektörlüğüyle resmi bağı yoktur.
          </p>
        </div>
      </div>

      {/* ─── SAĞ: Form Alanı ─────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Mobil Logo */}
          <div className="lg:hidden mb-8 text-center">
            <Link href="/" className="inline-flex items-center gap-2">
              <img
                src="/logo.png"
                alt="ideora Logo"
                className="h-9 w-auto object-contain"
              />
              <span
                className="text-2xl font-black text-foreground"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                ideora
              </span>
            </Link>
          </div>

          {/* Sekmeler: Giriş Yap / Kayıt Ol */}
          {activeTab !== 'sifremi-unuttum' && (
            <div className="flex p-1 rounded-2xl bg-secondary border border-border mb-8">
              {[
                { id: 'giris', label: 'Giriş Yap' },
                { id: 'kayit', label: 'Kayıt Ol' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as typeof activeTab);
                    setError('');
                  }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-card text-foreground shadow-sm border border-border/60'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* Hata Mesajı */}
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="flex items-center gap-2.5 p-3.5 mb-5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {activeTab === 'giris' && (
              <motion.div
                key="giris"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                {/* Başlık */}
                <div className="mb-8">
                  <h1
                    className="text-3xl font-bold mb-2 text-foreground"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Tekrar Hoş Geldiniz
                  </h1>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    ideora hesabınıza erişmek için bilgilerinizi girin.
                  </p>
                </div>

                {/* Cihazdaki Kayıtlı Hesaplar (Instagram Tarzı) */}
                {savedLocalAccounts.length > 0 && (
                  <div className="mb-6 p-4 rounded-2xl bg-secondary/50 border border-border/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-brand-primary" />
                        Bu Cihazdaki Kayıtlı Hesaplar
                      </span>
                      <span className="text-[10px] text-muted-foreground font-medium px-2 py-0.5 rounded-full bg-secondary">
                        {savedLocalAccounts.length} Hesap
                      </span>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                      {savedLocalAccounts.map((acc) => (
                        <div
                          key={acc.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border/70 hover:border-brand-primary/40 transition-all group"
                        >
                          <button
                            type="button"
                            onClick={() => handleQuickLogin(acc)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
                            <div className="relative w-9 h-9 rounded-full overflow-hidden bg-brand-primary/20 flex-shrink-0 flex items-center justify-center font-bold text-brand-primary text-xs">
                              {acc.avatar_url ? (
                                <Image src={acc.avatar_url} alt={acc.username} fill className="object-cover" />
                              ) : (
                                (acc.display_name || acc.username).charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-foreground truncate">
                                {acc.display_name || acc.username}
                              </div>
                              <div className="text-[10px] text-muted-foreground truncate">@{acc.username}</div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleQuickLogin(acc)}
                              disabled={quickLoginLoadingUid === acc.id}
                              className="px-3 py-1 rounded-lg bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-white text-[11px] font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                            >
                              {quickLoginLoadingUid === acc.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                'Giriş Yap →'
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSavedAccount(acc)}
                              title="Bu cihazdan kaldır"
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleEmailLogin} className="flex flex-col gap-4">
                  {/* E-posta veya Kullanıcı Adı */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Kullanıcı Adı veya E-Posta
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={emailOrUsername}
                        onChange={(e) => setEmailOrUsername(e.target.value)}
                        placeholder="kullanıcı adı veya e-posta"
                        required
                        className="w-full px-4 py-3 pl-10 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                      />
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>

                  {/* Şifre */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Şifre
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('sifremi-unuttum');
                          setError('');
                          setResetSuccess(false);
                          setResetEmailOrUsername('');
                        }}
                        className="text-xs text-brand-primary hover:underline font-semibold"
                      >
                        Şifremi Unuttum
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        ref={passwordInputRef}
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="şifreniz"
                        required
                        className="w-full px-4 py-3 pl-10 pr-10 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                      />
                      <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Giriş Butonu */}
                  <button
                    type="submit"
                    disabled={isLoading || googleLoading}
                    className="w-full mt-2 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-primary-hover hover:from-brand-primary-hover hover:to-brand-primary-700 text-white text-xs font-extrabold transition-all shadow-md shadow-brand-primary/20 disabled:opacity-60 tracking-wider uppercase active:scale-[0.99]"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                    GİRİŞ YAP →
                  </button>
                </form>
              </motion.div>
            )}

            {activeTab === 'kayit' && (
              <motion.div
                key="kayit"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                {verificationStep ? (
                  <div>
                    {/* Başlık */}
                    <div className="mb-6">
                      <h1
                        className="text-3xl font-bold mb-2 text-foreground"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        E-postanızı Doğrulayın
                      </h1>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        Lütfen <strong className="text-foreground">{resolvedBaseEmail.replace(/(.{3})(.*)(@.*)/, "$1***$3")}</strong> adresine gönderdiğimiz 6 haneli doğrulama kodunu girin.
                      </p>
                    </div>

                    {/* Kod Giriş Formu */}
                    <form onSubmit={handleVerifyAndRegister} className="flex flex-col gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                          6 Haneli Doğrulama Kodu
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="000000"
                          required
                          disabled={isLoading}
                          className="w-full text-center text-2xl font-mono tracking-[12px] pl-[12px] py-3.5 rounded-xl bg-secondary border border-border focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all text-foreground"
                        />
                      </div>

                      {/* Doğrula Butonu */}
                      <button
                        type="submit"
                        disabled={isLoading || verificationCode.length !== 6}
                        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-primary-hover hover:from-brand-primary-hover hover:to-brand-primary-700 text-white text-xs font-extrabold transition-all shadow-md shadow-brand-primary/20 disabled:opacity-60 tracking-wider uppercase active:scale-[0.99]"
                      >
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                        KODU DOĞRULA VE KAYDOL →
                      </button>

                      {/* Yeniden Gönder ve Geri Dön Butonları */}
                      <div className="flex flex-col gap-2.5 mt-2">
                        <button
                          type="button"
                          disabled={resendCountdown > 0 || isLoading}
                          onClick={handleResendCode}
                          className="w-full py-3 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-bold transition-all disabled:opacity-50 text-foreground"
                        >
                          {resendCountdown > 0 ? `Yeni Kod Gönder (${resendCountdown}s)` : 'Yeni Kod Gönder'}
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => {
                            setVerificationStep(false);
                            setVerificationCode('');
                          }}
                          className="w-full text-center text-xs text-muted-foreground hover:text-foreground font-semibold py-1 transition-colors"
                        >
                          ← Bilgilerimi Güncelle
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div>
                    {/* Başlık */}
                    <div className="mb-6">
                      <h1
                        className="text-3xl font-bold mb-2 text-foreground"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Yeni Hesap Oluşturun
                      </h1>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        ideora topluluğunun bir parçası olun. (Aynı e-posta ile en fazla 3 hesap açılabilir)
                      </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleEmailRegister} className="flex flex-col gap-4">
                      {/* Ad Soyad */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                          Adınız Soyadınız
                        </label>
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Ad Soyad"
                          required
                          className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                        />
                      </div>

                      {/* Kullanıcı Adı */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                          Benzersiz Kullanıcı Adı
                        </label>
                        <input
                          type="text"
                          value={registerUsername}
                          onChange={(e) => setRegisterUsername(sanitizeUsername(e.target.value))}
                          placeholder="kullanici_adi"
                          required
                          className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                        />
                        <p className="text-[10px] text-muted-foreground/75 mt-1 leading-normal">
                          Sadece küçük harf (a-z), rakam (0-9), nokta (.), alt çizgi (_) ve tire (-) kullanılabilir.
                        </p>
                      </div>

                      {/* E-posta */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                          E-Posta Adresi
                        </label>
                        <input
                          type="email"
                          value={registerEmail}
                          onChange={(e) => setRegisterEmail(e.target.value)}
                          placeholder="e-posta adresiniz"
                          required
                          className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                        />
                      </div>

                      {/* Şifre */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                          Şifre
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="şifreniz (min. 6 karakter)"
                            required
                            className="w-full px-4 py-3 pr-10 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {/* Gelişmiş Şifre Güç Göstergesi */}
                        <PasswordStrengthMeter password={password} username={registerUsername} email={registerEmail} />
                      </div>

                      {/* Şifre Tekrar */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                          Şifre Tekrar
                        </label>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="şifrenizi tekrar girin"
                            required
                            className={`w-full px-4 py-3 pr-10 rounded-xl bg-secondary border text-sm placeholder:text-muted-foreground focus:outline-none transition-all ${
                              confirmPassword
                                ? password === confirmPassword
                                  ? 'border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                                  : 'border-rose-500/50 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/30'
                                : 'border-border focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {confirmPassword && (
                          <p className={`text-[10px] mt-1 font-semibold ${
                            password === confirmPassword ? 'text-emerald-500' : 'text-rose-500'
                          }`}>
                            {password === confirmPassword ? '✓ Şifreler eşleşiyor' : '✗ Şifreler eşleşmiyor'}
                          </p>
                        )}
                      </div>

                      {/* Onay Kutuları */}
                      <div className="flex flex-col gap-2.5 my-1 p-1">
                        {/* 1. Kullanıcı Sözleşmesi & KVKK Aydınlatma Metni (Zorunlu) */}
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            id="registerTermsApproved"
                            checked={termsApproved}
                            onChange={(e) => setTermsApproved(e.target.checked)}
                            className="mt-0.5 rounded text-brand-primary focus:ring-brand-primary h-4 w-4 shrink-0 cursor-pointer"
                          />
                          <label htmlFor="registerTermsApproved" className="text-[11px] text-muted-foreground leading-snug select-none cursor-pointer">
                            <Link href="/sozlesmeler/kullanici-sozlesmesi" target="_blank" className="text-brand-primary hover:underline font-bold">Kullanıcı Sözleşmesi</Link>&apos;ni,{' '}
                            <Link href="/sozlesmeler/gizlilik-politikasi" target="_blank" className="text-brand-primary hover:underline font-bold">Gizlilik Politikası</Link>&apos;nı ve{' '}
                            <Link href="/sozlesmeler/kvkk" target="_blank" className="text-brand-primary hover:underline font-bold">KVKK Aydınlatma Metni</Link>&apos;ni okudum, kabul ediyorum.{' '}
                            <span className="text-destructive font-bold" title="Zorunlu Alan">*</span>
                          </label>
                        </div>

                        {/* 2. KVKK m. 9 Yurtdışı Bulut Veri Aktarımı Açık Rıza Onayı (Açık Rıza) */}
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            id="registerCrossBorderConsent"
                            checked={crossBorderConsent}
                            onChange={(e) => setCrossBorderConsent(e.target.checked)}
                            className="mt-0.5 rounded text-brand-primary focus:ring-brand-primary h-4 w-4 shrink-0 cursor-pointer"
                          />
                          <label htmlFor="registerCrossBorderConsent" className="text-[11px] text-muted-foreground leading-snug select-none cursor-pointer">
                            Kişisel verilerimin, platform hizmetlerinin sağlanabilmesi amacıyla{' '}
                            <Link href="/sozlesmeler/kvkk" target="_blank" className="text-brand-primary hover:underline font-bold">KVKK m. 9</Link> uyarınca yurtdışında mukim güvenli bulut altyapılarına (Firebase, Supabase, Cloudflare R2) aktarılmasına ilişkin{' '}
                            <Link href="/sozlesmeler/gizlilik-politikasi" target="_blank" className="text-brand-primary hover:underline font-bold">Açık Rıza Metni</Link>&apos;ni okudum ve onaylıyorum.{' '}
                            <span className="text-destructive font-bold" title="Zorunlu Alan">*</span>
                          </label>
                        </div>
                      </div>

                      {/* Kayıt Butonu */}
                      <button
                        type="submit"
                        disabled={isLoading || googleLoading}
                        className="w-full mt-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-primary-hover hover:from-brand-primary-hover hover:to-brand-primary-700 text-white text-xs font-extrabold transition-all shadow-md shadow-brand-primary/20 disabled:opacity-60 tracking-wider uppercase active:scale-[0.99]"
                      >
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                        KAYIT OL →
                      </button>
                    </form>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'sifremi-unuttum' && (
              <motion.div
                key="sifremi-unuttum"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                {/* Başlık */}
                <div className="mb-8">
                  <h1
                    className="text-3xl font-bold mb-2 text-foreground"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Şifrenizi mi Unuttunuz?
                  </h1>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Kullanıcı adınızı veya e-posta adresinizi girin, size şifre sıfırlama bağlantısı gönderelim.
                  </p>
                </div>

                {resetSuccess ? (
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center gap-3 p-4 rounded-2xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs leading-relaxed">
                      <ShieldCheck className="w-5 h-5 flex-shrink-0 text-green-600 dark:text-green-400" />
                      <div>
                        <strong className="font-semibold text-green-700 dark:text-green-300">Bağlantı gönderildi!</strong>
                        <p className="mt-1 text-[11px] text-green-600/80 dark:text-green-400/80">
                          Şifre sıfırlama bağlantısı <strong className="text-foreground">{resetMaskedEmail}</strong> adresinize gönderildi. E-posta kutunuzu kontrol edebilirsiniz.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('giris');
                        setError('');
                        setResetSuccess(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-bold transition-all"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      GİRİŞ EKRANINA DÖN
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePasswordReset} className="flex flex-col gap-4">
                    {/* E-posta veya Kullanıcı Adı */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Kullanıcı Adı veya E-Posta
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={resetEmailOrUsername}
                          onChange={(e) => setResetEmailOrUsername(e.target.value)}
                          placeholder="kullanıcı adı veya e-posta"
                          required
                          disabled={resetLoading}
                          className="w-full px-4 py-3 pr-10 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                        />
                        <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>

                    {/* Gönder Butonu */}
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-primary-hover hover:from-brand-primary-hover hover:to-brand-primary-700 text-white text-xs font-extrabold transition-all shadow-md shadow-brand-primary/20 disabled:opacity-60 tracking-wider uppercase active:scale-[0.99]"
                    >
                      {resetLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                      SIFIRLAMA BAĞLANTISI GÖNDER →
                    </button>

                    <button
                      type="button"
                      disabled={resetLoading}
                      onClick={() => {
                        setActiveTab('giris');
                        setError('');
                      }}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-bold transition-all"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      İptal Et ve Geri Dön
                    </button>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Ortak Google Giriş & Ayırıcı */}
          {activeTab !== 'sifremi-unuttum' && (
            <>
              <div className="flex items-center gap-3 my-6">
                <div className="flex-1 h-px bg-border" />
                <span className="text-[11px] text-muted-foreground font-medium">veya</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <button
                onClick={handleGoogleLogin}
                disabled={googleLoading || isLoading}
                className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-bold transition-all active:scale-[0.99]"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                )}
                Google ile Giriş Yap / Kayıt Ol
              </button>
            </>
          )}

          {/* Mobil sorumluluk reddi ve sözleşmeler */}
          <div className="lg:hidden text-center mt-8 space-y-2">
            <p className="text-[10px] text-muted-foreground/60 leading-normal">
              ⚠️ Bu bağımsız bir öğrenci projesidir. Üniversite rektörlüğüyle resmi bir bağı yoktur.
            </p>
            <div className="flex items-center justify-center gap-3 text-[10px] text-muted-foreground flex-wrap">
              <Link href="/sozlesmeler/kullanici-sozlesmesi" className="underline hover:text-foreground">Kullanıcı Sözleşmesi</Link>
              <Link href="/sozlesmeler/kvkk" className="underline hover:text-foreground">KVKK Aydınlatma</Link>
              <Link href="/sozlesmeler/gizlilik-politikasi" className="underline hover:text-foreground">Gizlilik Politikası</Link>
            </div>
          </div>

          <GoogleSetPasswordModal
            isOpen={showGooglePasswordModal}
            onClose={() => {
              setShowGooglePasswordModal(false);
              if (auth.currentUser) {
                checkAndPromptSaveSession(auth.currentUser.uid, auth.currentUser.email).then((opened) => {
                  if (!opened) router.push(redirectUrl);
                });
              } else {
                router.push(redirectUrl);
              }
            }}
          />

          <SaveSessionModal
            isOpen={showSaveModal}
            user={userToSave}
            onClose={() => {
              setShowSaveModal(false);
              router.push(redirectUrl);
            }}
            onConfirm={() => {
              setShowSaveModal(false);
              router.push(redirectUrl);
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}

export default function GirisYapPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    }>
      <GirisYapContent />
    </Suspense>
  );
}
