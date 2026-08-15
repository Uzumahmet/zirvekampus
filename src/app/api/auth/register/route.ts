import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    const body = await request.json();
    const { username, displayName, email, baseEmail } = body as {
      username: string;
      displayName: string;
      email: string;
      baseEmail: string;
    };

    if (!username || !displayName || !email || !baseEmail) {
      return NextResponse.json({ error: 'Tüm alanların doldurulması zorunludur.' }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanBaseEmail = baseEmail.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    // 1. Kullanıcı adı, isim ve e-posta uzunluk & format doğrulaması
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return NextResponse.json({ error: 'Kullanıcı adı 3 ile 30 karakter arasında olmalıdır.' }, { status: 400 });
    }

    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      return NextResponse.json({ error: 'Kullanıcı adı sadece küçük harf, rakam, alt çizgi (_), nokta (.) ve tire (-) içerebilir.' }, { status: 400 });
    }

    if (cleanDisplayName.length < 2 || cleanDisplayName.length > 60) {
      return NextResponse.json({ error: 'Görünen isim 2 ile 60 karakter arasında olmalıdır.' }, { status: 400 });
    }

    if (email.length > 100 || cleanBaseEmail.length > 100) {
      return NextResponse.json({ error: 'E-posta adresi en fazla 100 karakter olabilir.' }, { status: 400 });
    }

    // 2. Doğrulama kodunu kontrol et (Kayıt öncesi onaylanmış olması gerekir)
    const { data: codeRecord, error: codeCheckError } = await supabaseAdmin
      .from('verification_codes')
      .select('id, expires_at')
      .eq('email', cleanBaseEmail)
      .eq('type', 'register')
      .eq('is_verified', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (codeCheckError) {
      console.error('Doğrulama kodu kontrol hatası:', codeCheckError);
      return NextResponse.json({ error: 'Doğrulama kontrolü sırasında bir hata oluştu.' }, { status: 500 });
    }

    if (!codeRecord) {
      return NextResponse.json({ error: 'Lütfen kayıt işleminden önce e-posta adresinizi doğrulayın.' }, { status: 400 });
    }

    if (new Date(codeRecord.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Doğrulama kodunun süresi dolmuş. Lütfen yeni bir kod isteyin.' }, { status: 400 });
    }

    const isSchoolEmail = cleanBaseEmail.endsWith('@erciyes.edu.tr') || email.toLowerCase().includes('@erciyes.edu.tr');

    // base_email hesap sınırı kontrolü (In-Memory Pre-Check)
    const checkBaseEmail = email.replace(/\+[^@]+/, '').toLowerCase();
    const { data: existingAccounts } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('base_email', checkBaseEmail);
    if (existingAccounts && existingAccounts.length >= 3) {
      return NextResponse.json(
        { error: 'Bu e-posta adresi ile en fazla 3 hesap oluşturabilirsiniz.' },
        { status: 400 }
      );
    }

    // 3. Supabase'e kaydet (upsert ile id çakışmasını engelle)
    const { data: newUser, error: insertError } = await supabaseAdmin
      .from('users')
      .upsert({
        id: userId,
        email: email.trim().toLowerCase(),
        username: cleanUsername,
        display_name: cleanDisplayName,
        base_email: cleanBaseEmail,
        school_email: isSchoolEmail ? cleanBaseEmail : null,
        role: 'user',
      }, { onConflict: 'id' })
      .select('*')
      .single();

    if (insertError) {
      if (insertError.code === '23505' || insertError.message?.includes('en fazla 3 hesap')) {
        return NextResponse.json(
          { error: insertError.message?.includes('en fazla 3 hesap') ? insertError.message : 'Bu kullanıcı adı veya e-posta zaten kayıtlı.' },
          { status: 400 }
        );
      }
      console.error('Supabase insert hatası:', insertError);
      return NextResponse.json({ error: 'Profil veritabanına kaydedilemedi.' }, { status: 500 });
    }

    // 4. Güvenlik amacıyla doğrulanmış kod kaydını sil
    await supabaseAdmin
      .from('verification_codes')
      .delete()
      .eq('email', cleanBaseEmail)
      .eq('type', 'register');

    return NextResponse.json({ success: true, user: newUser });
  } catch (error) {
    console.error('Kayıt API hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
