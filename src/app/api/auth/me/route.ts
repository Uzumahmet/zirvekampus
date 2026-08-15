import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import type { Kullanici } from '@/types';

export const runtime = 'nodejs';

/**
 * GET /api/auth/me
 * ─────────────────
 * Firebase ID Token ile kullanıcının Supabase profil bilgisini döner.
 * Kullanıcı ilk kez giriş yapıyorsa profil kaydı otomatik oluşturulur.
 */
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz: Token bulunamadı' }, { status: 401 });
  }

  try {
    // 1. Firebase token'ı doğrula
    const decodedToken = await verifyFirebaseToken(token);
    const { uid, email } = decodedToken;

    if (!email) {
      return NextResponse.json({ error: 'E-posta adresi bulunamadı' }, { status: 400 });
    }

    // 2. Supabase'den kullanıcı profilini çek
    const { data: existingUser, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', uid)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = satır bulunamadı — bu beklenen bir durum
      throw error;
    }

    // 3. Kullanıcı askıya alınmış veya engellenmiş mi kontrol et
    if (existingUser) {
      const status = existingUser.status ?? existingUser.account_status ?? 'active';
      const suspendedUntilStr = existingUser.banned_until ?? existingUser.suspended_until ?? null;
      const suspendedUntil = suspendedUntilStr ? new Date(suspendedUntilStr) : null;
      const banReason = existingUser.ban_description ?? existingUser.ban_reason ?? null;
      const now = new Date();

      if (status === 'banned') {
        const reasonText = banReason ? ` (Gerekçe: ${banReason})` : '';
        return NextResponse.json(
          {
            error: `Hesabınız topluluk kuralları ihlali sebebiyle kalıcı olarak kapatılmıştır.${reasonText}`,
            code: 'ACCOUNT_BANNED',
            account_status: 'banned',
            status: 'banned',
            ban_reason: banReason,
          },
          { status: 403 }
        );
      }

      if (status === 'suspended') {
        if (suspendedUntil && suspendedUntil > now) {
          const dateStr = suspendedUntil.toLocaleDateString('tr-TR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
          const reasonText = banReason ? `'${banReason}' sebebiyle ` : '';
          return NextResponse.json(
            {
              error: `Hesabınız ${reasonText}${dateStr} tarihine kadar askıya alınmıştır.`,
              code: 'ACCOUNT_SUSPENDED',
              account_status: 'suspended',
              status: 'suspended',
              suspended_until: suspendedUntilStr,
              banned_until: suspendedUntilStr,
              ban_reason: banReason,
            },
            { status: 403 }
          );
        } else if (suspendedUntil && suspendedUntil <= now) {
          // Süresi dolmuş geçici askı — hesabı otomatik tekrar aktif et
          await supabaseAdmin
            .from('users')
            .update({
              status: 'active',
              account_status: 'active',
              suspended_until: null,
              banned_until: null,
              ban_reason: null,
              ban_description: null,
              banned_at: null,
              banned_by: null,
            })
            .eq('id', uid);
          existingUser.status = 'active';
          existingUser.account_status = 'active';
          existingUser.suspended_until = null;
          existingUser.banned_until = null;
        }
      }
    }

    // 3. Kullanıcı yoksa otomatik oluştur (ilk giriş)
    if (!existingUser) {
      const emailPrefix = email.split('@')[0].replace(/\+[^@]*/g, '');
      // Türkçe ve özel karakterleri temizle
      const charMap: { [key: string]: string } = {
        'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
        'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u'
      };
      const cleanPrefix = emailPrefix
        .split('').map((c: string) => charMap[c] || c).join('')
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, '');

      // Çakışma varsa sayı ekle (UID değil)
      let username = cleanPrefix;
      const { data: existingUsername } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('username', username)
        .maybeSingle();
      if (existingUsername) {
        username = `${cleanPrefix}${Math.floor(10 + Math.random() * 90)}`;
      }

      const displayName = decodedToken.name ?? cleanPrefix;
      const baseEmail = email.replace(/\+[^@]+/, '').toLowerCase();

      const { data: newUser, error: insertError } = await supabaseAdmin
        .from('users')
        .insert({
          id: uid,
          email,
          username,
          display_name: displayName,
          avatar_url: decodedToken.picture ?? null,
          base_email: baseEmail,
          role: 'user',
        })
        .select('*')
        .single();

      if (insertError) throw insertError;

      return NextResponse.json({ ...newUser, topics: [] });
    }

    // 4. Kullanıcı varsa, seçtiği konuları (author_topics) getir
    const { data: userTopics } = await supabaseAdmin
      .from('author_topics')
      .select('topic_id')
      .eq('author_id', uid);

    const topicIds = userTopics?.map((ut) => ut.topic_id) ?? [];

    return NextResponse.json({
      ...existingUser,
      topics: topicIds,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Kimlik doğrulama hatası';
    console.error('[Auth/me API] Hata:', message);

    if (message.includes('token') || message.includes('auth')) {
      return NextResponse.json({ error: 'Geçersiz veya süresi dolmuş token' }, { status: 401 });
    }

    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
