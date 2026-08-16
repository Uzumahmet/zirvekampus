import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/author/like (LEGACY)
 * ──────────────────────────────
 * Redirects legacy POST /api/author/like to POST /api/author/[id]/like
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.clone().json().catch(() => ({}));
    const authorId = body.yazarId || body.authorId || body.id;

    if (!authorId || typeof authorId !== 'string') {
      return NextResponse.json({ error: 'Geçersiz yazarId' }, { status: 400 });
    }

    const url = new URL(`/api/author/${encodeURIComponent(authorId)}/like`, request.url);
    return NextResponse.redirect(url, 307);
  } catch (err) {
    console.error('[Author Like Legacy Redirect Error]', err);
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 });
  }
}
