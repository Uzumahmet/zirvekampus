import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

/**
 * POST /api/post/save
 * ────────────────────────
 * Gönderiyi kaydetme / kaydı silme (toggle).
 * Body: { gonderiId: string }
 * Yanıt: { saved: boolean }
 */
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const { gonderiId } = await request.json();

    if (!gonderiId || typeof gonderiId !== 'string') {
      return NextResponse.json({ error: 'Geçersiz gonderiId' }, { status: 400 });
    }

    // Mevcut kayıt var mı kontrol et
    const { data: existingSave } = await supabaseAdmin
      .from('saved_posts')
      .select('user_id')
      .eq('user_id', decoded.uid)
      .eq('post_id', gonderiId)
      .maybeSingle();

    if (existingSave) {
      // Kaydı sil
      await supabaseAdmin
        .from('saved_posts')
        .delete()
        .eq('user_id', decoded.uid)
        .eq('post_id', gonderiId);

      return NextResponse.json({ saved: false });
    } else {
      // Kaydet
      await supabaseAdmin
        .from('saved_posts')
        .insert({ user_id: decoded.uid, post_id: gonderiId });

      return NextResponse.json({ saved: true });
    }
  } catch (err) {
    console.error('[Post Save API] Hata:', err);
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 });
  }
}

/**
 * GET /api/post/save?gonderiId=xxx
 * Kullanıcının gönderiyi kaydedip kaydetmediğini döner.
 */
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ saved: false });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const { searchParams } = new URL(request.url);
    const gonderiId = searchParams.get('gonderiId');

    if (!gonderiId) {
      return NextResponse.json({ saved: false });
    }

    const { data } = await supabaseAdmin
      .from('saved_posts')
      .select('user_id')
      .eq('user_id', decoded.uid)
      .eq('post_id', gonderiId)
      .maybeSingle();

    return NextResponse.json({ saved: !!data });
  } catch {
    return NextResponse.json({ saved: false });
  }
}
