import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { sendResetLinkEmail } from '@/lib/mail';
import { rateLimit } from '@/lib/rate-limit';
import crypto from 'crypto';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || ''}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const limitResult = await rateLimit(ip, 'auth:send-reset-link', 3, 15 * 60 * 1000);
    if (!limitResult.success) {
      return NextResponse.json({ error: 'Çok fazla sıfırlama isteği gönderdiniz. Lütfen 15 dakika sonra tekrar deneyin.' }, { status: 429 });
    }

    const body = await request.json();
    const { emailOrUsername } = body as { emailOrUsername: string };

    if (!emailOrUsername) {
      return NextResponse.json({ error: 'Kullanıcı adı veya e-posta adresi gereklidir.' }, { status: 400 });
    }

    let targetEmail = emailOrUsername.trim().toLowerCase();

    // 1. Kullanıcı adını e-posta adresine çözümle (veya doğrudan e-posta adresinin sistemde olup olmadığını kontrol et)
    if (!targetEmail.includes('@')) {
      const { data: user, error: userError } = await supabaseAdmin
        .from('users')
        .select('email')
        .eq('username', targetEmail)
        .maybeSingle();

      if (userError) throw userError;
      if (!user) {
        return NextResponse.json({ error: 'Bu kullanıcı adına ait bir hesap bulunamadı.' }, { status: 404 });
      }
      targetEmail = user.email;
    } else {
      const { data: user, error: userError } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('email', targetEmail)
        .maybeSingle();

      if (userError) throw userError;
      if (!user) {
        return NextResponse.json({ error: 'Bu e-posta adresine kayıtlı bir hesap bulunamadı.' }, { status: 404 });
      }
    }

    // 2. Çöp Temizleyici (Garbage Collector): 2 saatten eski tüm doğrulama kayıtlarını temizle
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    await supabaseAdmin
      .from('verification_codes')
      .delete()
      .lt('created_at', twoHoursAgo);

    // 3. Gönderim Limiti Kontrolü (Throttle): Son 3 dakikada sıfırlama linki gönderilmiş mi?
    const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    const { data: recentCode, error: recentError } = await supabaseAdmin
      .from('verification_codes')
      .select('created_at')
      .eq('email', targetEmail)
      .eq('type', 'reset')
      .gt('created_at', threeMinutesAgo)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentError) throw recentError;
    if (recentCode) {
      const lastSentTime = new Date(recentCode.created_at).getTime();
      const nextAllowedTime = lastSentTime + 3 * 60 * 1000;
      const remainingSeconds = Math.ceil((nextAllowedTime - Date.now()) / 1000);
      return NextResponse.json(
        { error: `Yeni sıfırlama bağlantısı talep etmek için lütfen ${remainingSeconds} saniye bekleyin.` },
        { status: 429 }
      );
    }

    // 4. Token Üretimi (UUID)
    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 saat geçerli

    // 5. Veritabanına kaydet (Token'ı code kolonunda saklıyoruz)
    const { error: insertError } = await supabaseAdmin
      .from('verification_codes')
      .insert({
        email: targetEmail,
        code: token,
        type: 'reset',
        expires_at: expiresAt,
        is_verified: false
      });

    if (insertError) {
      console.error('Token veritabanına eklenemedi:', insertError);
      return NextResponse.json({ error: 'Sıfırlama bağlantısı oluşturulamadı.' }, { status: 500 });
    }

    // 6. Sıfırlama linkini dinamik olarak oluştur
    const host = request.headers.get('host') || 'localhost:3000';
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const resetLink = `${protocol}://${host}/sifre-sifirla?token=${token}`;

    // 7. E-posta gönderimi
    try {
      await sendResetLinkEmail(targetEmail, resetLink);
    } catch (emailError) {
      console.error('E-posta gönderim hatası:', emailError);
      // Kaydı silelim ki kullanıcı beklemesin
      await supabaseAdmin
        .from('verification_codes')
        .delete()
        .eq('email', targetEmail)
        .eq('code', token)
        .eq('type', 'reset');
      return NextResponse.json({ error: 'Sıfırlama e-postası gönderilemedi.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      maskedEmail: maskEmail(targetEmail)
    });

  } catch (error) {
    console.error('Şifre sıfırlama linki gönderme hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
