import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

interface Params {
  params: { id: string };
}

// GET /api/projects/[id]/handover
// Projeye ait aktif (pending) devir isteğini getirir
export async function GET(request: NextRequest, { params }: Params) {
  const projectId = params.id;

  try {
    const { data: pendingReq } = await supabaseAdmin
      .from('project_handovers')
      .select(`
        id,
        project_id,
        from_user_id,
        to_user_id,
        status,
        created_at,
        expires_at,
        from_user:users!project_handovers_owner_id_fkey(id, username, display_name, avatar_url),
        to_user:users!project_handovers_candidate_id_fkey(id, username, display_name, avatar_url)
      `)
      .eq('project_id', projectId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (pendingReq) {
      if (new Date(pendingReq.expires_at) <= new Date()) {
        await supabaseAdmin
          .from('project_handovers')
          .update({ status: 'expired' })
          .eq('id', pendingReq.id);
        return NextResponse.json({ request: null });
      }
      return NextResponse.json({ request: pendingReq });
    }

    return NextResponse.json({ request: null });
  } catch (err) {
    console.error('[Project Handover GET Error]', err);
    return NextResponse.json({ error: 'Devir isteği bilgisi alınamadı.' }, { status: 500 });
  }
}

// POST /api/projects/[id]/handover
// Proje yöneticiliğini devretmek için devir isteği gönder
export async function POST(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const body = await request.json();
    const { newManagerId } = body as { newManagerId: string };

    if (!newManagerId) {
      return NextResponse.json({ error: 'Yeni yönetici ID zorunludur.' }, { status: 400 });
    }

    if (newManagerId === userId) {
      return NextResponse.json({ error: 'Zaten bu projenin yöneticisisiniz.' }, { status: 400 });
    }

    // 1. Projeyi kontrol et (Sadece mevcut proje sahibi veya admin/editor istek gönderebilir)
    const { data: project, error: projectError } = await supabaseAdmin
      .from('projects')
      .select('author_id, title')
      .eq('id', projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: 'Proje bulunamadı.' }, { status: 404 });
    }

    // Rol kontrolü
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');
    const isOwner = project.author_id === userId;

    if (!isOwner && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Yöneticilik devir isteği gönderme yetkiniz yok.' }, { status: 403 });
    }

    // 2. Yeni yöneticinin varlığını kontrol et
    const { data: newManager } = await supabaseAdmin
      .from('users')
      .select('id, username')
      .eq('id', newManagerId)
      .single();

    if (!newManager) {
      return NextResponse.json({ error: 'Yeni yönetici kullanıcı bulunamadı.' }, { status: 404 });
    }

    // 3. Zaten aktif bekleyen bir devir isteği var mı kontrol et
    const { data: existingReq } = await supabaseAdmin
      .from('project_handovers')
      .select('id, expires_at')
      .eq('project_id', projectId)
      .eq('status', 'pending')
      .maybeSingle();

    if (existingReq) {
      if (new Date(existingReq.expires_at) <= new Date()) {
        await supabaseAdmin
          .from('project_handovers')
          .update({ status: 'expired' })
          .eq('id', existingReq.id);
      } else {
        return NextResponse.json({ error: 'Zaten bu proje için bekleyen bir devir isteği var.' }, { status: 400 });
      }
    }

    // 4. Devir isteği kaydı ekle
    const { data: newRequest, error: insertError } = await supabaseAdmin
      .from('project_handovers')
      .insert({
        project_id: projectId,
        from_user_id: userId,
        to_user_id: newManagerId,
        status: 'pending',
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      message: `Devir isteği gönderildi, @${newManager.username} onayladığında tamamlanacak.`,
      request: newRequest,
    });
  } catch (err) {
    console.error('[Project Handover POST Error]', err);
    return NextResponse.json({ error: 'Devir isteği oluşturulurken bir hata oluştu.' }, { status: 500 });
  }
}

// PUT /api/projects/[id]/handover
// Devir isteğini yanıtla (accept | reject) veya iptal et (cancel)
export async function PUT(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const body = await request.json();
    const { requestId, action } = body as { requestId: string; action: 'accept' | 'reject' | 'cancel' };

    if (!requestId || !action || !['accept', 'reject', 'cancel'].includes(action)) {
      return NextResponse.json({ error: 'requestId ve geçerli bir action (accept, reject, cancel) zorunludur.' }, { status: 400 });
    }

    // 1. Devir isteğini bul
    const { data: handoverReq, error: reqError } = await supabaseAdmin
      .from('project_handovers')
      .select('*')
      .eq('id', requestId)
      .eq('project_id', projectId)
      .single();

    if (reqError || !handoverReq) {
      return NextResponse.json({ error: 'Devir isteği bulunamadı.' }, { status: 404 });
    }

    if (handoverReq.status !== 'pending') {
      return NextResponse.json({ error: 'Bu devir isteği zaten yanıtlanmış veya geçerli değil.' }, { status: 400 });
    }

    // Süre kontrolü
    if (new Date(handoverReq.expires_at) <= new Date()) {
      await supabaseAdmin
        .from('project_handovers')
        .update({ status: 'expired' })
        .eq('id', requestId);
      return NextResponse.json({ error: 'Devir isteğinin süresi dolmuş.' }, { status: 400 });
    }

    // 2. Action'a göre işlem yap
    if (action === 'cancel') {
      // SADECE isteği başlatan kişi iptal edebilir
      if (handoverReq.from_user_id !== userId) {
        return NextResponse.json({ error: 'Devir isteğini sadece isteği oluşturan kişi iptal edebilir.' }, { status: 403 });
      }

      const { error: cancelError } = await supabaseAdmin
        .from('project_handovers')
        .update({
          status: 'cancelled',
          responded_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (cancelError) throw cancelError;

      return NextResponse.json({
        success: true,
        message: 'Devir isteği başarıyla iptal edildi.',
      });
    }

    if (action === 'reject') {
      // SADECE hedef kullanıcı reddedebilir
      if (handoverReq.to_user_id !== userId) {
        return NextResponse.json({ error: 'Devir isteğini sadece hedef kullanıcı yanıtlayabilir.' }, { status: 403 });
      }

      const { error: rejectError } = await supabaseAdmin
        .from('project_handovers')
        .update({
          status: 'rejected',
          responded_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (rejectError) throw rejectError;

      return NextResponse.json({
        success: true,
        message: 'Devir isteği reddedildi.',
      });
    }

    if (action === 'accept') {
      // SADECE hedef kullanıcı kabul edebilir
      if (handoverReq.to_user_id !== userId) {
        return NextResponse.json({ error: 'Devir isteğini sadece hedef kullanıcı yanıtlayabilir.' }, { status: 403 });
      }

      // Projeyi bul
      const { data: project, error: projectError } = await supabaseAdmin
        .from('projects')
        .select('author_id, contributors')
        .eq('id', projectId)
        .single();

      if (projectError || !project) {
        return NextResponse.json({ error: 'Proje bulunamadı.' }, { status: 404 });
      }

      // 1. İsteği kabul edildi yap
      const { error: acceptError } = await supabaseAdmin
        .from('project_handovers')
        .update({
          status: 'accepted',
          responded_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (acceptError) throw acceptError;

      // 2. Proje sahipliğini ve katkıda bulunanları güncelle
      const currentContributors = project.contributors || [];
      let updatedContributors = currentContributors.filter((id: string) => id !== handoverReq.to_user_id);
      if (!updatedContributors.includes(project.author_id)) {
        updatedContributors.push(project.author_id);
      }

      const { error: updateError } = await supabaseAdmin
        .from('projects')
        .update({
          author_id: handoverReq.to_user_id,
          contributors: updatedContributors,
        })
        .eq('id', projectId);

      if (updateError) throw updateError;

      return NextResponse.json({
        success: true,
        message: 'Devir isteği kabul edildi, proje yöneticiliği başarıyla devredildi.',
      });
    }

    return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
  } catch (err) {
    console.error('[Project Handover PUT Error]', err);
    return NextResponse.json({ error: 'Devir isteği yanıtlanırken bir hata oluştu.' }, { status: 500 });
  }
}
