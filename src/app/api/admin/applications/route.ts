import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET: Tüm başvuruları listeler (Admin/Editör korumalı)
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    // İstekte bulunan kullanıcının rolünü doğrula
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (userError || !user || !['admin', 'editor'].includes(user.role)) {
      return NextResponse.json({ error: 'Bu işlem için yetkiniz bulunmamaktadır.' }, { status: 403 });
    }

    // Başvuruları getiren sorgu
    const { data: rawApps, error: appsError } = await supabaseAdmin
      .from('author_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (appsError) {
      console.error('[Admin Applications GET] Hata:', appsError);
      return NextResponse.json({ error: 'Başvurular çekilemedi.' }, { status: 500 });
    }

    const userIds = Array.from(new Set((rawApps || []).map((a) => a.user_id).filter(Boolean)));
    let userMap = new Map();

    if (userIds.length > 0) {
      const { data: users } = await supabaseAdmin
        .from('users')
        .select('id, username, display_name, email, avatar_url')
        .in('id', userIds);

      if (users) {
        userMap = new Map(users.map((u) => [u.id, u]));
      }
    }

    const applications = (rawApps || []).map((app) => ({
      ...app,
      kullanici: userMap.get(app.user_id) || null,
      motivation: app.reason || app.motivation || '',
      experience: app.sample_writing || app.experience || '',
    }));

    return NextResponse.json({ applications });
  } catch (error) {
    console.error('[Admin Applications GET] Sunucu Hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}

// POST: Başvuruyu onayla veya reddet
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    // İstekte bulunan kullanıcının rolünü doğrula
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (userError || !user || !['admin', 'editor'].includes(user.role)) {
      return NextResponse.json({ error: 'Bu işlem için yetkiniz bulunmamaktadır.' }, { status: 403 });
    }

    const body = await request.json();
    const { applicationId, status: bodyStatus, action, reviewNotes: bodyReviewNotes, reviewerNote, role } = body;

    const status = bodyStatus || (action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : undefined);
    const reviewNotes = bodyReviewNotes || reviewerNote || null;

    const reviewerRole = user.role; // verified from DB: 'admin' or 'editor'
    let targetRole: 'author' | 'editor' | 'admin' = 'author';
    if (status === 'approved') {
      if (reviewerRole === 'editor') {
        // Editors can ONLY assign 'author' role
        if (role && role !== 'author') {
          return NextResponse.json({ error: 'Editörler yalnızca Yazar rolü atayabilir.' }, { status: 403 });
        }
        targetRole = 'author';
      } else if (reviewerRole === 'admin') {
        targetRole = (role && ['author', 'editor', 'admin'].includes(role)) ? role : 'author';
      }
    }

    if (!applicationId || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Geçersiz parametreler.' }, { status: 400 });
    }

    // Başvurunun mevcut durumunu ve başvuran kullanıcının ID'sini çek
    const { data: app, error: appFetchErr } = await supabaseAdmin
      .from('author_applications')
      .select('user_id, status')
      .eq('id', applicationId)
      .single();

    if (appFetchErr || !app) {
      return NextResponse.json({ error: 'Başvuru bulunamadı.' }, { status: 404 });
    }

    // Başvuruyu güncelle
    const { error: appUpdateErr } = await supabaseAdmin
      .from('author_applications')
      .update({
        status,
        reviewer_id: userId,
        review_notes: reviewNotes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', applicationId);

    if (appUpdateErr) {
      console.error('[Admin Applications POST] Güncelleme Hatası:', appUpdateErr);
      return NextResponse.json({ error: 'Başvuru güncellenemedi.' }, { status: 500 });
    }

    // Eğer onaylandı ise kullanıcının rolünü güncelle
    if (status === 'approved') {
      const { error: roleUpdateErr } = await supabaseAdmin
        .from('users')
        .update({ role: targetRole })
        .eq('id', app.user_id);

      if (roleUpdateErr) {
        console.error('[Admin Applications POST] Kullanıcı rol güncelleme hatası:', roleUpdateErr);
        return NextResponse.json({ error: 'Başvuru onaylandı fakat kullanıcının rolü güncellenemedi.' }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Admin Applications POST] Sunucu Hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
