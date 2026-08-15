'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, ShieldAlert, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import PasswordStrengthMeter, { validatePasswordRules } from '@/components/ui/PasswordStrengthMeter';

function SifreSifirlaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [isValidating, setIsValidating] = useState(true);
  const [isValidToken, setIsValidToken] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [error, setError] = useState('');
  
  // Şifre Giriş Eyaletleri
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetCompleted, setResetCompleted] = useState(false);

  // Token Geçerliliğini Denetle
  useEffect(() => {
    if (!token) {
      setError('Geçersiz veya eksik sıfırlama bağlantısı.');
      setIsValidating(false);
      return;
    }

    const checkToken = async () => {
      try {
        const res = await fetch(`/api/auth/reset-password-token?token=${encodeURIComponent(token)}`);
        const data = await res.json();
        
        if (res.ok && data.success) {
          setIsValidToken(true);
          setUserEmail(data.email);
        } else {
          setError(data.error || 'Bu bağlantı artık geçerli değil veya süresi dolmuş.');
        }
      } catch (err) {
        console.error('Token verification error:', err);
        setError('Bağlantı kontrol edilirken bir hata oluştu.');
      } finally {
        setIsValidating(false);
      }
    };

    checkToken();
  }, [token]);

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const passwordValidation = validatePasswordRules(password, '', userEmail);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Lütfen kurallara uygun güvenli bir şifre girin.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Şifreler uyuşmuyor.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/reset-password-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Şifre güncellenemedi. Lütfen tekrar deneyin.');
        return;
      }

      setResetCompleted(true);
    } catch (err) {
      console.error('Password reset submit error:', err);
      setError('Şifre güncellenirken bir bağlantı hatası oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const maskedEmailDisplay = (email: string) => {
    const [local, domain] = email.split('@');
    if (!local || !domain) return email;
    if (local.length <= 2) return `${local[0] || ''}***@${domain}`;
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      {/* Editorial Background Gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-brand-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-brand-accent/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md"
      >
        <div className="bg-card border border-border rounded-2xl p-8 shadow-2xl">
          {/* Logo */}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-1 mb-4">
              <span
                className="text-3xl font-black leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                ideora<span className="text-brand-primary">.</span>
              </span>
            </Link>
          </div>

          <AnimatePresence mode="wait">
            {isValidating && (
              <motion.div
                key="validating"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12 gap-4"
              >
                <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
                <p className="text-sm text-muted-foreground">Bağlantı doğrulanıyor...</p>
              </motion.div>
            )}

            {!isValidating && error && !resetCompleted && (
              <motion.div
                key="error-screen"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-6"
              >
                <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm leading-relaxed">
                  <ShieldAlert className="w-6 h-6 flex-shrink-0" />
                  <div>
                    <strong className="font-semibold">Geçersiz Bağlantı</strong>
                    <p className="mt-1 text-xs text-destructive/80">
                      {error}
                    </p>
                  </div>
                </div>

                <Link
                  href="/giris-yap"
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full border border-border bg-secondary hover:bg-secondary/80 text-sm font-bold transition-all duration-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                  GİRİŞ EKRANINA DÖN
                </Link>
              </motion.div>
            )}

            {!isValidating && isValidToken && !resetCompleted && (
              <motion.div
                key="form-screen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="mb-6 text-center">
                  <h1 className="text-2xl font-bold mb-2">Yeni Şifre Belirleyin</h1>
                  <p className="text-muted-foreground text-sm">
                    Hesabınız için yeni ve güvenli bir şifre girin.
                  </p>
                  {userEmail && (
                    <div className="mt-2 inline-block px-3 py-1 bg-secondary border border-border rounded-full text-xs font-semibold text-muted-foreground">
                      Hesap: {maskedEmailDisplay(userEmail)}
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                    <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <form onSubmit={handlePasswordReset} className="flex flex-col gap-5">
                  {/* Yeni Şifre */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                      Yeni Şifre
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="şifreniz (min. 6 karakter)"
                        required
                        disabled={isSubmitting}
                        className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all pr-10"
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
                    <PasswordStrengthMeter password={password} email={userEmail} />
                  </div>

                  {/* Yeni Şifre Tekrar */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                      Yeni Şifre Tekrarı
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="şifrenizi tekrar girin"
                      required
                      disabled={isSubmitting}
                      className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-all"
                    />
                  </div>

                  {/* Güncelle Butonu */}
                  <button
                    type="submit"
                    disabled={isSubmitting || password.length < 6 || password !== confirmPassword}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-sm font-bold hover:bg-brand-primary-hover transition-colors duration-200 disabled:opacity-60 tracking-wide shadow-lg"
                  >
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                    ŞİFREYİ GÜNCELLE →
                  </button>
                </form>
              </motion.div>
            )}

            {resetCompleted && (
              <motion.div
                key="completed-screen"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-6 text-center"
              >
                <div className="flex flex-col items-center gap-3 p-6 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400">
                  <ShieldCheck className="w-12 h-12 text-green-600 dark:text-green-400" />
                  <div className="mt-2">
                    <strong className="text-lg font-bold">Şifreniz Güncellendi!</strong>
                    <p className="mt-2 text-sm text-green-600/80 dark:text-green-400/80 leading-relaxed">
                      ideora hesabınızın şifresi başarıyla yenilenmiştir. Artık yeni şifrenizle giriş yapabilirsiniz.
                    </p>
                  </div>
                </div>

                <Link
                  href="/giris-yap"
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-sm font-bold hover:bg-brand-primary-hover transition-all duration-200 shadow-lg"
                >
                  GİRİŞ YAP
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

export default function SifreSifirlaPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    }>
      <SifreSifirlaContent />
    </Suspense>
  );
}
