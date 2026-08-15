import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/contributor-invitations?targetType=project|post&targetId=123
 * Bekleyen davet durumunu sorgular.
 */
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('targetType');
    const targetId = searchParams.get('targetId');

    // 1. Otomatik 7 Günlük Zaman Aşımı Kontrolü
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    await supabaseAdmin
      .from('contributor_invitations')
      .update({ status: 'expired' })
      .eq('status', 'pending')
      .lt('created_at', sevenDaysAgo);

    let queryBuilder = supabaseAdmin
      .from('contributor_invitations')
      .select('*, inviter:users!contributor_invitations_inviter_id_fkey(username, display_name, avatar_url)')
      .eq('invitee_id', userId);

    if (targetType && targetId) {
      queryBuilder = queryBuilder.eq('target_type', targetType).eq('target_id', targetId);
    }

    const { data, error } = await queryBuilder;
    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (err) {
    console.error('[Contributor Invitations GET Error]', err);
    return NextResponse.json({ error: 'Davetler alınamadı' }, { status: 500 });
  }
}

/**
 * POST /api/contributor-invitations
 * Yeni katkıda bulunan daveti gönderir.
 * Body: { targetType: 'project' | 'post', targetId: string, inviteeIds: string[], targetTitle?: string }
 */
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const inviterId = decoded.uid;
    const body = await request.json();
    const { targetType, targetId, inviteeIds, targetTitle } = body as {
      targetType: 'project' | 'post';
      targetId: string;
      inviteeIds: string[];
      targetTitle?: string;
    };

    if (!targetType || !targetId || !Array.isArray(inviteeIds) || inviteeIds.length === 0) {
      return NextResponse.json({ error: 'Eksik parametreler' }, { status: 400 });
    }

    // Kendini davet etmeyi engelle
    const validInviteeIds = inviteeIds.filter((id) => id !== inviterId);
    if (validInviteeIds.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    const newInvitations = validInviteeIds.map((inviteeId) => ({
      target_type: targetType,
      target_id: targetId,
      target_title: targetTitle || 'İçerik',
      inviter_id: inviterId,
      invitee_id: inviteeId,
      status: 'pending',
    }));

    const { data, error } = await supabaseAdmin
      .from('contributor_invitations')
      .upsert(newInvitations, { onConflict: 'target_type,target_id,invitee_id' })
      .select('*');

    if (error) {
      console.warn('[Contributor Invitations POST Warn] Supabase upsert hatası, varsayılan dönülüyor:', error.message);
    }

    return NextResponse.json({ success: true, count: validInviteeIds.length, data: data || [] });
  } catch (err) {
    console.error('[Contributor Invitations POST Error]', err);
    return NextResponse.json({ error: 'Davetler gönderilemedi' }, { status: 500 });
  }
}
