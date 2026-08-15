import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/contributor-invitations/[id]/respond
 * Body: { action: 'accept' | 'decline' }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const { id: invitationId } = await params;
    const body = await request.json();
    const { action } = body as { action: 'accept' | 'decline' };

    if (!action || (action !== 'accept' && action !== 'decline')) {
      return NextResponse.json({ error: 'Geçersiz işlem tipi' }, { status: 400 });
    }

    // 1. Daveti sorgula
    const { data: invitation, error: fetchErr } = await supabaseAdmin
      .from('contributor_invitations')
      .select('*')
      .eq('id', invitationId)
      .single();

    if (fetchErr || !invitation) {
      return NextResponse.json({ error: 'Davet bulunamadı veya süresi dolmuş.' }, { status: 404 });
    }

    if (invitation.invitee_id !== userId) {
      return NextResponse.json({ error: 'Bu daveti yanıtlama yetkiniz yok.' }, { status: 403 });
    }

    const newStatus = action === 'accept' ? 'accepted' : 'declined';

    // 2. Davet durumunu güncelle
    await supabaseAdmin
      .from('contributor_invitations')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', invitationId);

    // 3. Kabul edildiyse ilgili projenin veya gönderinin contributors listesine ekle
    if (action === 'accept') {
      const tableName = invitation.target_type === 'project' ? 'projects' : 'posts';
      const { data: targetRecord } = await supabaseAdmin
        .from(tableName)
        .select('contributors')
        .eq('id', invitation.target_id)
        .single();

      if (targetRecord) {
        const existingContribs = Array.isArray(targetRecord.contributors) ? targetRecord.contributors : [];
        if (!existingContribs.includes(userId)) {
          const updatedContribs = [...existingContribs, userId];
          await supabaseAdmin
            .from(tableName)
            .update({ contributors: updatedContribs })
            .eq('id', invitation.target_id);
        }
      }
    }

    return NextResponse.json({
      success: true,
      status: newStatus,
      message: action === 'accept' ? 'Davet kabul edildi!' : 'Davet reddedildi.',
    });
  } catch (err) {
    console.error('[Contributor Invitation Respond Error]', err);
    return NextResponse.json({ error: 'İşlem gerçekleştirilemedi' }, { status: 500 });
  }
}
