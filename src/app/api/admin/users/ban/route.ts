import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';
import { sendBanNotificationEmail } from '@/lib/mail';

// POST /api/admin/users/ban — Kullanıcıyı askıya al / banla / unban et
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });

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

    const body = await request.json();
    const { userId, reason, duration, description, action } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId parametresi zorunludur.' }, { status: 400 });
    }

    if (userId === adminId) {
      return NextResponse.json({ error: 'Kendi hesabınızı askıya alamazsınız veya banlayamazsınız.' }, { status: 400 });
    }

    // Unban (Ban / Askı Kaldırma) işlemi
    if (action === 'unban') {
      const { error: unbanError } = await supabaseAdmin
        .from('users')
        .update({
          status: 'active',
          account_status: 'active',
          banned_until: null,
          suspended_until: null,
          ban_reason: null,
          ban_description: null,
          banned_at: null,
          banned_by: null,
        })
        .eq('id', userId);

      if (unbanError) throw unbanError;

      return NextResponse.json({
        success: true,
        message: 'Kullanıcının cezası kaldırıldı ve hesabı aktif edildi.',
      });
    }

    // Ban / Askıya Alma işlemi
    if (!reason || !duration) {
      return NextResponse.json({ error: 'Sebep (reason) ve Süre (duration) seçimi zorunludur.' }, { status: 400 });
    }

    let newStatus: 'suspended' | 'banned' = 'suspended';
    let bannedUntil: string | null = null;
    const now = new Date();

    if (duration === '7d' || duration === '7_days') {
      newStatus = 'suspended';
      const until = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      bannedUntil = until.toISOString();
    } else if (duration === '30d' || duration === '30_days') {
      newStatus = 'suspended';
      const until = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      bannedUntil = until.toISOString();
    } else if (duration === 'permanent' || duration === 'kalici') {
      newStatus = 'banned';
      bannedUntil = null;
    } else {
      return NextResponse.json({ error: 'Geçersiz süre seçimi.' }, { status: 400 });
    }

    const { data: updatedUser, error: updateError } = await supabaseAdmin
      .from('users')
      .update({
        status: newStatus,
        account_status: newStatus,
        banned_until: bannedUntil,
        suspended_until: bannedUntil,
        ban_reason: reason,
        ban_description: description?.trim() || null,
        banned_at: now.toISOString(),
        banned_by: adminId,
      })
      .eq('id', userId)
      .select('email')
      .single();

    if (updateError) throw updateError;

    // Kullanıcıya otomatik ban/askı bilgilendirme e-postası gönder
    if (updatedUser?.email) {
      let durationText = 'Kalıcı';
      if (duration === '7d' || duration === '7_days') {
        durationText = '7 Gün';
      } else if (duration === '30d' || duration === '30_days') {
        durationText = '30 Gün';
      }

      try {
        await sendBanNotificationEmail({
          email: updatedUser.email,
          status: newStatus,
          reason,
          description: description?.trim() || null,
          durationText,
          bannedUntil,
        });
      } catch (emailErr) {
        console.error('[Admin Ban Email Error]', emailErr);
      }
    }

    const actionMessage = newStatus === 'banned'
      ? 'Kullanıcı kalıcı olarak banlandı.'
      : `Kullanıcı ${duration === '7d' ? '7 gün' : '30 gün'} süreyle askıya alındı.`;

    return NextResponse.json({
      success: true,
      message: actionMessage,
      status: newStatus,
      banned_until: bannedUntil,
    });
  } catch (err: any) {
    console.error('[Admin Ban API Error]', err);
    return NextResponse.json({ error: err?.message || 'Sunucu hatası' }, { status: 500 });
  }
}

