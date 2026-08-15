import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js Middleware — HTTP Güvenlik Header'ları & İstek İşleme
 * ──────────────────────────────────────────────────────────────
 * Firebase Auth istemci tarafında (Client SDK) çalıştığı için,
 * korumalı sayfa erişimleri (Admin Paneli, Editör Paneli, Ayarlar vb.)
 * `AuthProvider` ve sayfa seviyesindeki Auth Guard'lar tarafından yönetilir.
 * Tüm hassas API işlemleri ise sunucuda `verifyFirebaseToken` ile doğrulanır.
 */

export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Statik dosyaları ve görselleri hariç tut, diğer tüm isteklere uygula.
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|logo|og-image).*)',
  ],
};
