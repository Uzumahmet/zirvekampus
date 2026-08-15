'use client';

import { ThemeProvider } from 'next-themes';
import { type ReactNode, createContext, useContext, useEffect, useState } from 'react';
import type { AuthState, AuthUser } from '@/types';
import { auth } from '@/lib/firebase/clientApp';
import { onAuthStateChanged } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { ModalProvider } from '@/context/modal-context';
import { ToastProvider } from '@/components/ui/toast';
import { ConfirmProvider } from '@/components/ui/confirm-modal';
import { PromptProvider } from '@/components/ui/prompt-modal';

// ─── Auth Context ────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthState>({
  firebaseUser: null,
  dbUser: null,
  isLoading: true,
  isAuthenticated: false,
});

export function useAuth() {
  return useContext(AuthContext);
}

// ─── Auth Provider ───────────────────────────────────────────────────────────

// ─── Token + dbUser önbelleği (sekme değişiminde tekrar istek atmaz) ──────────
const CACHE_KEY = 'zk_dbuser_cache';
const SPLASH_KEY = 'zk_splash_shown';

function saveCache(dbUser: unknown, uid: string) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ uid, dbUser, ts: Date.now() }));
  } catch {}
}

function loadCache(uid: string) {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Aynı kullanıcı ve 10 dakikadan taze ise kullan
    if (parsed.uid === uid && Date.now() - parsed.ts < 10 * 60 * 1000) {
      return parsed.dbUser;
    }
  } catch {}
  return null;
}

// Splash ekranı sadece session'ın ilk açılışında göster
function isSplashAlreadyShown(): boolean {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === '1';
  } catch {
    return false;
  }
}

function markSplashShown() {
  try {
    sessionStorage.setItem(SPLASH_KEY, '1');
  } catch {}
}

function AuthProvider({ children }: { children: ReactNode }) {
  // İlk açılışta splash gösterilmediyse isLoading=true, gösterildiyse false (anında geç)
  const [state, setState] = useState<AuthState>({
    firebaseUser: null,
    dbUser: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        markSplashShown();
        setState({ firebaseUser: null, dbUser: null, isLoading: false, isAuthenticated: false });
        return;
      }

      try {
        // false → token süresi dolmadıkça ağ isteği atmaz (cache'den okur)
        const idToken = await firebaseUser.getIdToken(false);

        const authUser: AuthUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          idToken,
        };

        // Önce sessionStorage'dan bak
        const cached = loadCache(firebaseUser.uid);
        if (cached) {
          markSplashShown();
          setState({ firebaseUser: authUser, dbUser: cached, isLoading: false, isAuthenticated: true });
          return;
        }

        // Cache yoksa veya eskiyse API'dan çek
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${idToken}` },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (res.status === 403 && errData.error) {
            console.error('[AuthProvider] Engellenmiş veya askıya alınmış hesap:', errData.error);
            clearAuthCache();
            const { signOut } = await import('firebase/auth');
            await signOut(auth);
            markSplashShown();
            setState({ firebaseUser: null, dbUser: null, isLoading: false, isAuthenticated: false });
            return;
          }
        }

        const dbUser = res.ok ? await res.json() : null;
        if (dbUser) saveCache(dbUser, firebaseUser.uid);
        markSplashShown();

        setState({
          firebaseUser: authUser,
          dbUser,
          isLoading: false,
          isAuthenticated: true,
        });
      } catch (error) {
        console.error('[AuthProvider] Kullanıcı bilgileri alınamadı:', error);
        markSplashShown();
        setState({ firebaseUser: null, dbUser: null, isLoading: false, isAuthenticated: false });
      }
    });

    return () => unsubscribe();
  }, []);

  function clearAuthCache() {
    try {
      sessionStorage.removeItem(CACHE_KEY);
      sessionStorage.removeItem(SPLASH_KEY);
    } catch {}
  }

  const updateDbUser = (updatedFields: Record<string, unknown>) => {
    setState((prev) => {
      if (!prev.dbUser) return prev;
      const updatedUser = { ...prev.dbUser, ...updatedFields };
      if (prev.firebaseUser?.uid) {
        saveCache(updatedUser, prev.firebaseUser.uid);
      }
      return { ...prev, dbUser: updatedUser as any };
    });
  };

  const signOutUser = async () => {
    clearAuthCache();
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ ...state, clearAuthCache, signOutUser, updateDbUser }}>
      {children}
    </AuthContext.Provider>
  );
}


import Image from 'next/image';

// ─── Onboarding Zorunluluk Kontrolü (Onboarding Guard) ───────────────────────
import { useRouter, usePathname } from 'next/navigation';

function OnboardingGuard({ children }: { children: ReactNode }) {
  const { dbUser, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isPublicPage = pathname?.startsWith('/sozlesmeler') || 
                       pathname?.startsWith('/hakkimizda') || 
                       pathname?.startsWith('/iletisim');

  // Sunucu (SSR) ve ilk istemci nemlendirmesi (Hydration) arasında HTML uyuşmazlığı olmaması için
  // sessionStorage kontrolü sadece istemcide mount edildikten sonra (isMounted = true) değerlendirilir.
  const splashAlreadyShown = isMounted ? isSplashAlreadyShown() : false;

  // Instagram tarzı yükleme ekranı (Splash Screen) - sadece ilk ziyarette (public sayfalar hariç)
  if (isLoading && !splashAlreadyShown && !isPublicPage) {
    return (
      <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-50">
        <div className="relative w-44 h-44 animate-pulse duration-1000 flex items-center justify-center">
          <img
            src="/logo.png"
            alt="ideora Logo"
            className="w-40 h-40 object-contain"
          />
        </div>
        <div className="absolute bottom-10 flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-brand-primary/80" />
          <span
            className="text-lg sm:text-xl font-black tracking-tight leading-none select-none"
            style={{
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            <span className="text-foreground">ideora</span>
            <span className="text-brand-primary">.</span>
          </span>
        </div>
      </div>
    );
  }

  return <>{children}</>;

  return <>{children}</>;
}

// ─── Ana Providers Sarmalayıcı ───────────────────────────────────────────────

import GlobalCreateModals from '@/components/shared/global-create-modals';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange={false}
    >
      <ToastProvider>
        <ConfirmProvider>
          <PromptProvider>
            <LanguageProvider>
              <AuthProvider>
                <ModalProvider>
                  <GlobalCreateModals />
                  <OnboardingGuard>{children}</OnboardingGuard>
                </ModalProvider>
              </AuthProvider>
            </LanguageProvider>
          </PromptProvider>
        </ConfirmProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export { AuthContext };
