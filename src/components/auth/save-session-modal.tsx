'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ShieldCheck, UserCheck, Smartphone, X, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

export interface UserSaveData {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  deviceToken?: string;
}

interface SaveSessionModalProps {
  isOpen: boolean;
  user: UserSaveData | null;
  onClose: () => void;
  onConfirm?: () => void;
}

export default function SaveSessionModal({ isOpen, user, onClose, onConfirm }: SaveSessionModalProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen || !user) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { auth } = await import('@/lib/firebase/clientApp');
      const currentUser = auth.currentUser;
      let deviceToken: string | undefined;

      if (currentUser) {
        try {
          const idToken = await currentUser.getIdToken();
          const res = await fetch('/api/auth/device-session', {
            method: 'POST',
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (res.ok) {
            const data = await res.json();
            deviceToken = data.deviceToken;
          }
        } catch (err) {
          console.warn('Device session API warning:', err);
        }
      }

      const stored = localStorage.getItem('zk_saved_accounts');
      let accounts: (UserSaveData & { last_active: number })[] = stored ? JSON.parse(stored) : [];
      
      const existingIdx = accounts.findIndex((a) => a.id === user.id);
      const updatedUser = {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        deviceToken: deviceToken || accounts[existingIdx]?.deviceToken,
        last_active: Date.now(),
      };

      if (existingIdx >= 0) {
        accounts[existingIdx] = updatedUser;
      } else {
        accounts.push(updatedUser);
      }

      localStorage.setItem('zk_saved_accounts', JSON.stringify(accounts));
      toast('Giriş bilgileriniz bu cihazda güvenle saklandı!', 'success');
      if (onConfirm) onConfirm();
      onClose();
    } catch (e) {
      console.error('Hesap kaydetme hatası:', e);
      toast('Hesap bu cihaza kaydedilemedi.', 'error');
    } finally {
      setIsSaving(false);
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

        {/* Başlık & İkon */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-brand-primary/10 text-brand-primary">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base text-foreground">Giriş Bilgilerin Saklansın mı?</h3>
            <p className="text-xs text-muted-foreground">Bu cihazda hızlı giriş ve hesap değişimi</p>
          </div>
        </div>

        {/* Kullanıcı Kartı */}
        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-secondary/40 border border-border/60">
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-brand-primary/20 flex-shrink-0 flex items-center justify-center font-bold text-brand-primary text-base">
            {user.avatar_url ? (
              <Image src={user.avatar_url} alt={user.username} fill className="object-cover" />
            ) : (
              (user.display_name || user.username).charAt(0).toUpperCase()
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-foreground truncate">
              {user.display_name || user.username}
            </div>
            <div className="text-xs text-muted-foreground truncate">@{user.username}</div>
          </div>
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Bilgilendirme Kutusu */}
        <div className="text-xs text-muted-foreground leading-relaxed bg-brand-primary/5 p-3.5 rounded-2xl border border-brand-primary/10 space-y-1.5">
          <div className="flex items-center gap-1.5 font-medium text-foreground text-xs">
            <Lock className="w-3.5 h-3.5 text-brand-primary" />
            Güvenli & Şifresiz Erişim
          </div>
          <p>
            Bu cihazda hesabınızı kaydettiğinizde, bir sonraki gelişinizde şifre yazmadan tek tıkla giriş yapabilirsiniz. Şifreniz asla kaydedilmez.
          </p>
          <p className="text-[11px] text-amber-500 font-medium pt-1">
            ⚠️ Ortak veya başkasına ait cihazlarda &quot;Şimdi Değil&quot; seçeneğini kullanınız.
          </p>
        </div>

        {/* Butonlar */}
        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-secondary transition-colors"
          >
            Şimdi Değil
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-brand-primary/20 flex items-center gap-1.5 disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            Bilgilerimi Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}
