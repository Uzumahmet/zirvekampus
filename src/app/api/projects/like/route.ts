import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/projects/like (LEGACY)
 * ────────────────────────────────
 * Redirects legacy POST /api/projects/like to POST /api/projects/[id]/like
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.clone().json().catch(() => ({}));
    const projectId = body.projectId || body.id;

    if (!projectId || typeof projectId !== 'string') {
      return NextResponse.json({ error: 'Proje / Gönderi ID belirtilmedi' }, { status: 400 });
    }

    const url = new URL(`/api/projects/${encodeURIComponent(projectId)}/like`, request.url);
    return NextResponse.redirect(url, 307);
  } catch (err) {
    console.error('[Projects Like Legacy Redirect Error]', err);
    return NextResponse.json({ error: 'Beğeni işlemi gerçekleştirilemedi' }, { status: 500 });
  }
}
