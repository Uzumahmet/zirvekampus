import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { sendVerificationEmail } from '@/lib/mail';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const limitResult = await rateLimit(ip, 'auth:send-code', 5, 10 * 60 * 1000);
    if (!limitResult.success) {
      return NextResponse.json({ error: 'Çok fazla istek gönderdiniz. Lütfen 10 dakika sonra tekrar deneyin.' }, { status: 429 });
    }

    const body = await request.json();
    const { email, username } = body as { email: string; username: string };

    if (!email || !username) {
      return NextResponse.json({ error: 'E-posta ve kullanıcı adı gereklidir.' }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    // 1. Kullanıcı adının benzersizliğini kontrol et
    const { data: existingUser, error: checkError } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('username', cleanUsername)
      .maybeSingle();

    if (checkError) {
      console.error('Kullanıcı adı sorgusu veritabanı hatası:', checkError);
      return NextResponse.json({ error: 'Veritabanı kontrolü sırasında bir hata oluştu.' }, { status: 500 });
    }

    if (existingUser) {
      return NextResponse.json({ error: 'Bu kullanıcı adı zaten alınmış.' }, { status: 400 });
    }

    // 2. Bu e-posta ile (plus kısmı atılmış base_email) kaç hesap açılmış?
    const baseEmail = cleanEmail.replace(/\+[^@]+/, '');

    const { data: accounts, error: countError } = await supabaseAdmin
      .from('users')
      .select('id')
      .or(`base_email.eq."${baseEmail}",email.eq."${baseEmail}"`);

    let accountCount = 0;
    if (countError) {
      console.error('Hesap sayısı sorgu hatası:', countError);
      const { data: fallbackAccounts } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('email', baseEmail);
      accountCount = fallbackAccounts ? fallbackAccounts.length : 0;
    } else {
      accountCount = accounts ? accounts.length : 0;
    }

    if (accountCount >= 3) {
      return NextResponse.json(
        { error: 'Bu e-posta adresi ile en fazla 3 hesap oluşturabilirsiniz.' },
        { status: 400 }
      );
    }

    // 3. Çöp Temizleyici (Garbage Collector): 2 saatten eski tüm doğrulama kayıtlarını temizle
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    await supabaseAdmin
      .from('verification_codes')
      .delete()
      .lt('created_at', twoHoursAgo);

    // 4. Gönderim Limiti Kontrolü (Throttle): Son 3 dakikada yeni kod gönderilmiş mi?
    const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    const { data: recentCode, error: recentError } = await supabaseAdmin
      .from('verification_codes')
      .select('created_at')
      .eq('email', baseEmail)
      .eq('type', 'register')
      .gt('created_at', threeMinutesAgo)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentError) {
      console.error('Son doğrulama kodu sorgusu hatası:', recentError);
    }

    if (recentCode) {
      const lastSentTime = new Date(recentCode.created_at).getTime();
      const nextAllowedTime = lastSentTime + 3 * 60 * 1000;
      const remainingSeconds = Math.ceil((nextAllowedTime - Date.now()) / 1000);
      return NextResponse.json(
        { error: `Yeni kod talep etmek için lütfen ${remainingSeconds} saniye bekleyin.` },
        { status: 429 }
      );
    }

    // 5. Kod Üretimi (6 haneli)
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 saat geçerli

    // 6. Veritabanına kaydet
    const { error: insertError } = await supabaseAdmin
      .from('verification_codes')
      .insert({
        email: baseEmail,
        code: code,
        type: 'register',
        expires_at: expiresAt,
        is_verified: false
      });

    if (insertError) {
      console.error('Kod veritabanına eklenemedi:', insertError);
      return NextResponse.json({ error: `Doğrulama kodu oluşturulamadı: ${insertError.message}` }, { status: 500 });
    }

    // 7. E-posta gönderimi
    try {
      await sendVerificationEmail(cleanEmail, code);
    } catch (emailError: any) {
      console.error('E-posta gönderim hatası:', emailError);
      // Kaydı silelim ki kullanıcı beklemesin
      await supabaseAdmin
        .from('verification_codes')
        .delete()
        .eq('email', baseEmail)
        .eq('code', code)
        .eq('type', 'register');
      const details = emailError?.message ? `: ${emailError.message}` : '';
      return NextResponse.json({ error: `Doğrulama e-postası gönderilemedi${details}` }, { status: 500 });
    }

    // 8. İleride kullanılacak olan plus-addressed email ve baseEmail bilgilerini dönelim
    let targetRegisterEmail = baseEmail;
    if (accountCount > 0) {
      const [localPart, domainPart] = baseEmail.split('@');
      targetRegisterEmail = `${localPart}+${cleanUsername}@${domainPart}`;
    }

    return NextResponse.json({
      success: true,
      registerEmail: targetRegisterEmail,
      baseEmail: baseEmail
    });

  } catch (error: any) {
    console.error('Doğrulama kodu gönderme hatası:', error);
    const errorMsg = error?.message || (typeof error === 'string' ? error : 'Sunucu hatası oluştu. Lütfen tekrar deneyin.');
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
