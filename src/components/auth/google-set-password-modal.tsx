'use client';

import { useState } from 'react';
import { updatePassword } from 'firebase/auth';
import { auth } from '@/lib/firebase/clientApp';
import { useToast } from '@/components/ui/toast';
import { KeyRound, Loader2, Check, ShieldCheck, X } from 'lucide-react';
import PasswordStrengthMeter, { validatePasswordRules } from '@/components/ui/PasswordStrengthMeter';

interface GoogleSetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function GoogleSetPasswordModal({ isOpen, onClose, onSuccess }: GoogleSetPasswordModalProps) {
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const user = auth.currentUser;
    if (!user) {
      setError('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
      return;
    }

    const passwordValidation = validatePasswordRules(password, '', user.email || '');
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Lütfen kurallara uygun güvenli bir şifre girin.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Şifreler eşleşmiyor.');
      return;
    }

    setLoading(true);
    try {
      await updatePassword(user, password);
      toast('Şifreniz başarıyla oluşturuldu! Artık e-posta ve şifrenizle de giriş yapabilirsiniz.', 'success');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error('Sifre olusturma hatasi:', err);
      const typedErr = err as { code?: string; message?: string };
      if (typedErr.code === 'auth/requires-recent-login') {
        setError('Güvenlik nedeniyle tekrar giriş yapmanız gerekmektedir.');
      } else {
        setError(typedErr.message || 'Şifre tanımlanırken bir hata oluştu.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden p-6 space-y-5 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-brand-primary/10 text-brand-primary">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base text-foreground">Hesabınız için Şifre Belirleyin</h3>
            <p className="text-xs text-muted-foreground">Google hesabınızla eşleşen standart giriş şifresi</p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed bg-secondary/30 p-3 rounded-xl border border-border/50">
          Google ile kaydınız tamamlandı. İleride e-posta adresiniz ve şifrenizle de direkt giriş yapabilmek için lütfen bir şifre belirleyin.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs font-semibold text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Yeni Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 6 karakter"
              className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary transition-colors"
            />
            <PasswordStrengthMeter password={password} email={auth.currentUser?.email || ''} />
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Yeni Şifre (Tekrar)</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Şifreyi tekrar girin"
              className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs focus:outline-none focus:border-brand-primary transition-colors"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-secondary transition-colors"
            >
              Şimdilik Atla
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-brand-primary/20 flex items-center gap-1.5 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              Şifreyi Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
