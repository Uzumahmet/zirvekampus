import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/**
 * POST /api/article/save
 * ────────────────────────
 * Makaleyi kaydetme / kaydı silme (toggle).
 * Body: { makaleId: string }
 * Yanıt: { saved: boolean }
 */
export async function POST(request: NextRequest) {
  // Rate limiting: 10 istek / 1 dakika
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limitResult = await rateLimit(ip, 'article:save', 10, 60 * 1000);
  if (!limitResult.success) {
    return NextResponse.json(
      { error: 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.' },
      { status: 429 }
    );
  }

  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const { makaleId } = await request.json();

    if (!makaleId || typeof makaleId !== 'string') {
      return NextResponse.json({ error: 'Geçersiz makaleId' }, { status: 400 });
    }

    // Mevcut kayıt var mı kontrol et
    const { data: existingSave } = await supabaseAdmin
      .from('saved_articles')
      .select('user_id')
      .eq('user_id', decoded.uid)
      .eq('article_id', makaleId)
      .single();

    if (existingSave) {
      // Kaydı sil
      await supabaseAdmin
        .from('saved_articles')
        .delete()
        .eq('user_id', decoded.uid)
        .eq('article_id', makaleId);

      return NextResponse.json({ saved: false });
    } else {
      // Kaydet
      await supabaseAdmin
        .from('saved_articles')
        .insert({ user_id: decoded.uid, article_id: makaleId });

      return NextResponse.json({ saved: true });
    }
  } catch (err) {
    console.error('[Article Save API] Hata:', err);
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 });
  }
}

/**
 * GET /api/article/save?makaleId=xxx
 * Kullanıcının makaleyi kaydedip kaydetmediğini döner.
 */
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ saved: false });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const { searchParams } = new URL(request.url);
    const makaleId = searchParams.get('makaleId');

    if (!makaleId) {
      return NextResponse.json({ saved: false });
    }

    const { data } = await supabaseAdmin
      .from('saved_articles')
      .select('user_id')
      .eq('user_id', decoded.uid)
      .eq('article_id', makaleId)
      .single();

    return NextResponse.json({ saved: !!data });
  } catch {
    return NextResponse.json({ saved: false });
  }
}
