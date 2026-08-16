'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase/clientApp';
import { Eye, EyeOff, Chrome, CheckCircle2, ArrowLeft, Loader2, UserPlus, ShieldCheck, Mail, RefreshCw, User, Lock, AlertCircle } from 'lucide-react';
import GoogleSetPasswordModal from '@/components/auth/google-set-password-modal';
import PasswordStrengthMeter, { validatePasswordRules } from '@/components/ui/PasswordStrengthMeter';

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

export default function KayitOlPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [termsApproved, setTermsApproved] = useState(false);
  const [crossBorderConsent, setCrossBorderConsent] = useState(false);

  // E-Posta Doğrulama ve Sayaç Eyaletleri
  const [verificationStep, setVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [resolvedRegisterEmail, setResolvedRegisterEmail] = useState('');
  const [resolvedBaseEmail, setResolvedBaseEmail] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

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

  const handleGoogleRegister = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const hasPassword = result.user.providerData.some((p) => p.providerId === 'password');
      if (!hasPassword) {
        setShowGooglePasswordModal(true);
      } else {
        router.push('/');
      }
    } catch {
      setError('Google ile kayıt başarısız. Lütfen tekrar deneyin.');
    } finally {
      setGoogleLoading(false);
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

    const passwordValidation = validatePasswordRules(password, username, email);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Lütfen kurallara uygun güvenli bir şifre girin.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Şifreler eşleşmiyor. Lütfen iki alana da aynı şifreyi girin.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      setError('Kullanıcı adı sadece küçük harf, rakam, alt çizgi (_), nokta (.) ve tire (-) içerebilir.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 1. Kayıt kontrolü yap ve doğrulama kodu gönder
      const checkRes = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username: cleanUsername }),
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
          username: username.trim().toLowerCase(),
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
      router.push('/');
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
        body: JSON.stringify({ email, username: username.trim().toLowerCase() }),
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

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-brand-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-brand-accent/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        <div className="bg-card border border-border rounded-2xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center justify-center mb-6 hover:opacity-90 transition-opacity">
              <img
                src="/logo.png"
                alt="ideora Logo"
                className="h-12 w-auto object-contain"
              />
            </Link>
            <h1 className="text-2xl font-bold mb-2">Hesap Oluştur</h1>
            <p className="text-muted-foreground text-sm">ideora topluluğuna katıl</p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {verificationStep ? (
              <motion.div
                key="verification"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="mb-6">
                  <h2 className="text-lg font-bold mb-1">E-postanızı doğrulayın ✉️</h2>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Lütfen <strong className="text-foreground">{resolvedBaseEmail.replace(/(.{3})(.*)(@.*)/, "$1***$3")}</strong> adresine gönderdiğimiz 6 haneli doğrulama kodunu girin. Kod 1 saat geçerlidir.
                  </p>
                </div>

                <form onSubmit={handleVerifyAndRegister} className="flex flex-col gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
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
                      className="w-full text-center text-2xl font-mono tracking-[12px] pl-[12px] py-3 rounded-xl bg-secondary border border-border focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all text-foreground"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || verificationCode.length !== 6}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-sm font-semibold hover:bg-brand-primary-hover transition-colors duration-200 disabled:opacity-60"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    Kodu Doğrula ve Kaydol
                  </button>

                  <div className="flex flex-col gap-2.5 mt-2">
                    <button
                      type="button"
                      disabled={resendCountdown > 0 || isLoading}
                      onClick={handleResendCode}
                      className="w-full py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-semibold transition-all duration-200 disabled:opacity-50 text-foreground"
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
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                {!verificationStep && (
                  <>
                    <button
                      onClick={handleGoogleRegister}
                      disabled={googleLoading || isLoading}
                      className="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-sm font-medium transition-all duration-200 disabled:opacity-60 mb-6"
                    >
                      {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Chrome className="w-4 h-4" />}
                      Google ile Kayıt Ol
                    </button>

                    <div className="flex items-center gap-3 mb-6">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs text-muted-foreground">veya</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                  </>
                )}

                <form onSubmit={handleEmailRegister} className="flex flex-col gap-4">
                  {/* Ad Soyad */}
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Adın ve soyadın"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                    />
                  </div>

                  {/* Kullanıcı Adı */}
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(sanitizeUsername(e.target.value))}
                      placeholder="Kullanıcı adın"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                    />
                    <p className="text-[10px] text-muted-foreground/75 mt-1 pl-1 leading-normal">
                      Sadece küçük harf (a-z), rakam (0-9), nokta (.), alt çizgi (_) ve tire (-) kullanılabilir. Büyük/Türkçe karakterler otomatik dönüştürülür.
                    </p>
                  </div>

                  {/* E-posta */}
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="E-posta adresin"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                    />
                  </div>

                  {/* Şifre */}
                  <div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Şifren (min. 6 karakter)"
                        required
                        className="w-full pl-10 pr-10 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {/* Gelişmiş Şifre Güç Göstergesi */}
                    <PasswordStrengthMeter password={password} username={username} email={email} />
                  </div>

                  {/* Şifre Tekrar */}
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Şifre tekrar"
                      required
                      className={`w-full pl-10 pr-10 py-3 rounded-xl bg-secondary border text-sm placeholder:text-muted-foreground focus:outline-none transition-all ${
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
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {confirmPassword && (
                      <p className={`text-[10px] mt-1 pl-1 font-semibold ${
                        password === confirmPassword ? 'text-emerald-500' : 'text-rose-500'
                      }`}>
                        {password === confirmPassword ? '✓ Şifreler eşleşiyor' : '✗ Şifreler eşleşmiyor'}
                      </p>
                    )}
                  </div>

                  {/* Onay Kutuları */}
                  <div className="flex flex-col gap-3 my-2 p-1">
                    {/* 1. Kullanıcı Sözleşmesi & KVKK Aydınlatma Metni (Zorunlu) */}
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        id="termsApproved"
                        checked={termsApproved}
                        onChange={(e) => setTermsApproved(e.target.checked)}
                        className="mt-0.5 rounded text-brand-primary focus:ring-brand-primary h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <label htmlFor="termsApproved" className="text-xs text-muted-foreground leading-normal select-none cursor-pointer">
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
                        id="crossBorderConsent"
                        checked={crossBorderConsent}
                        onChange={(e) => setCrossBorderConsent(e.target.checked)}
                        className="mt-0.5 rounded text-brand-primary focus:ring-brand-primary h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <label htmlFor="crossBorderConsent" className="text-xs text-muted-foreground leading-normal select-none cursor-pointer">
                        Kişisel verilerimin, platform hizmetlerinin (kimlik doğrulama, veritabanı, medya barındırma) sağlanabilmesi amacıyla{' '}
                        <Link href="/sozlesmeler/kvkk" target="_blank" className="text-brand-primary hover:underline font-bold">KVKK m. 9</Link> uyarınca yurtdışında mukim güvenli bulut altyapılarına (Firebase, Supabase, Cloudflare R2) aktarılmasına ilişkin{' '}
                        <Link href="/sozlesmeler/gizlilik-politikasi" target="_blank" className="text-brand-primary hover:underline font-bold">Açık Rıza Metni</Link>&apos;ni okudum ve onaylıyorum.{' '}
                        <span className="text-destructive font-bold" title="Zorunlu Alan">*</span>
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || googleLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-sm font-semibold hover:bg-brand-primary-hover transition-colors duration-200 disabled:opacity-60 mt-1"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                    Kayıt Ol
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Zaten hesabın var mı?{' '}
            <Link href="/giris-yap" className="text-brand-primary hover:text-brand-primary/80 font-medium transition-colors">
              Giriş Yap
            </Link>
          </p>
        </div>

        <GoogleSetPasswordModal
          isOpen={showGooglePasswordModal}
          onClose={() => {
            setShowGooglePasswordModal(false);
            router.push('/');
          }}
        />
      </motion.div>
    </div>
  );
}
