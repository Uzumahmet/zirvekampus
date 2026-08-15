import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { adminAuth } from '@/lib/firebase/admin';

// GET: Token geçerliliğini kontrol eder (Şifre sıfırlama sayfası yüklenirken)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Bağlantı anahtarı (token) gereklidir.' }, { status: 400 });
    }

    // Veritabanında eşleşen reset token'ı ara
    const { data: record, error: findError } = await supabaseAdmin
      .from('verification_codes')
      .select('email, expires_at')
      .eq('code', token)
      .eq('type', 'reset')
      .maybeSingle();

    if (findError) throw findError;

    if (!record) {
      return NextResponse.json({ error: 'Geçersiz veya hatalı sıfırlama bağlantısı.' }, { status: 400 });
    }

    // Süre aşımı kontrolü
    const isExpired = new Date(record.expires_at).getTime() < Date.now();
    if (isExpired) {
      return NextResponse.json({ error: 'Sıfırlama bağlantısının süresi dolmuş.' }, { status: 400 });
    }

    return NextResponse.json({ success: true, email: record.email });

  } catch (error) {
    console.error('Token kontrol hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}

// POST: Şifreyi günceller
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, newPassword } = body as { token: string; newPassword?: string };

    if (!token || !newPassword) {
      return NextResponse.json({ error: 'Bağlantı anahtarı (token) ve yeni şifre gereklidir.' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'Şifre en az 6 karakter olmalıdır.' }, { status: 400 });
    }

    // 1. Veritabanında eşleşen reset token'ı ara
    const { data: record, error: findError } = await supabaseAdmin
      .from('verification_codes')
      .select('*')
      .eq('code', token)
      .eq('type', 'reset')
      .maybeSingle();

    if (findError) throw findError;

    if (!record) {
      return NextResponse.json({ error: 'Geçersiz veya hatalı sıfırlama bağlantısı.' }, { status: 400 });
    }

    // 2. Süre aşımı kontrolü (1 saat)
    const isExpired = new Date(record.expires_at).getTime() < Date.now();
    if (isExpired) {
      // Süresi dolan kaydı temizleyelim
      await supabaseAdmin.from('verification_codes').delete().eq('id', record.id);
      return NextResponse.json(
        { error: 'Sıfırlama bağlantısının süresi dolmuş. Lütfen yeni bir bağlantı talep edin.' },
        { status: 400 }
      );
    }

    // 3. E-posta adresiyle eşleşen Firebase kullanıcısını bul
    let firebaseUser;
    try {
      firebaseUser = await adminAuth.getUserByEmail(record.email);
    } catch (firebaseError: unknown) {
      console.error('Firebase kullanıcı getirme hatası:', firebaseError);
      const err = firebaseError as { code?: string };
      if (err.code === 'auth/user-not-found') {
        return NextResponse.json({ error: 'Bu e-posta adresine ait bir kullanıcı bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ error: 'Kullanıcı hesabı doğrulanamadı.' }, { status: 500 });
    }

    // 4. Firebase şifresini güncelle
    try {
      await adminAuth.updateUser(firebaseUser.uid, {
        password: newPassword,
      });
    } catch (updateError: unknown) {
      console.error('Firebase şifre güncelleme hatası:', updateError);
      const err = updateError as { code?: string };
      if (err.code === 'auth/weak-password') {
        return NextResponse.json({ error: 'Şifre çok zayıf. Lütfen daha güçlü bir şifre seçin.' }, { status: 400 });
      }
      return NextResponse.json({ error: 'Şifre güncellenirken bir hata oluştu.' }, { status: 500 });
    }

    // 5. Güvenlik için kullanılan sıfırlama token'ını sil
    await supabaseAdmin
      .from('verification_codes')
      .delete()
      .eq('id', record.id);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Token ile şifre sıfırlama hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
