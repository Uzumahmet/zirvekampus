import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

// POST /api/user/report
// Şikayet oluştur
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const body = await request.json();
    const { contentType, contentId, reason, description } = body as {
      contentType: 'article' | 'forum_entry' | 'project' | 'gonderi' | 'comment';
      contentId: string;
      reason: string;
      description?: string;
    };

    if (!contentType || !contentId || !reason) {
      return NextResponse.json({ error: 'Eksik parametreler.' }, { status: 400 });
    }

    const { data: newReport, error: insertError } = await supabaseAdmin
      .from('reports')
      .insert({
        reporter_id: userId,
        content_type: contentType,
        content_id: contentId,
        reason,
        description: description?.trim() || null,
        status: 'pending'
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({ success: true, report: newReport });
  } catch (err) {
    console.error('[Content Report Error]', err);
    return NextResponse.json({ error: 'Şikayet iletilemedi.' }, { status: 500 });
  }
}
