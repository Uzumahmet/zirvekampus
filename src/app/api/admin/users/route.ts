import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/admin/users — Tüm kullanıcıları listele (Admin/Editör erişimi)
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const { data: reqUser } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (!['admin', 'editor'].includes(reqUser?.role ?? '')) {
      return NextResponse.json({ error: 'Yetersiz yetki' }, { status: 403 });
    }

    const { data: users, error } = await supabaseAdmin
      .from('users')
      .select('id, username, display_name, email, role, status, account_status, banned_until, suspended_until, ban_reason, ban_description, banned_at, avatar_url, created_at, bio')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ users: users ?? [] });
  } catch (err) {
    console.error('[Admin Users GET Error]', err);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}

// POST /api/admin/users — Kullanıcı rolünü güncelle (Sadece Admin)
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });

  try {
    const decoded = await verifyFirebaseToken(token);
    const adminId = decoded.uid;

    const { data: adminUser } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', adminId)
      .single();

    if (adminUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Bu işlem için admin yetkisi gereklidir.' }, { status: 403 });
    }

    const { userId, role } = await request.json();

    if (!userId || !role) {
      return NextResponse.json({ error: 'userId ve role gereklidir.' }, { status: 400 });
    }

    if (!['user', 'editor', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Geçersiz rol.' }, { status: 400 });
    }

    if (userId === adminId) {
      return NextResponse.json({ error: 'Kendi rolünüzü değiştiremezsiniz.' }, { status: 400 });
    }

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update({ role })
      .eq('id', userId);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true, message: `Kullanıcı rolü '${role}' olarak güncellendi.` });
  } catch (err) {
    console.error('[Admin Users POST Error]', err);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
