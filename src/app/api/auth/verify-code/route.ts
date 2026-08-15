import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const ipLimit = await rateLimit(ip, 'auth:verify-code:ip', 10, 10 * 60 * 1000);
    if (!ipLimit.success) {
      return NextResponse.json(
        { error: 'Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { email, code } = body as { email: string; code: string };

    if (!email || !code) {
      return NextResponse.json({ error: 'E-posta ve doğrulama kodu gereklidir.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();

    const emailLimit = await rateLimit(cleanEmail, 'auth:verify-code:email', 8, 10 * 60 * 1000);
    if (!emailLimit.success) {
      return NextResponse.json(
        { error: 'Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin.' },
        { status: 429 }
      );
    }

    // 1. Veritabanında eşleşen kaydı ara
    const { data: record, error: findError } = await supabaseAdmin
      .from('verification_codes')
      .select('*')
      .eq('email', cleanEmail)
      .eq('code', cleanCode)
      .eq('type', 'register')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (findError) throw findError;

    if (!record) {
      return NextResponse.json({ error: 'Doğrulama kodu hatalı veya geçersiz.' }, { status: 400 });
    }

    // 2. Süre aşımı kontrolü (1 saat)
    const isExpired = new Date(record.expires_at).getTime() < Date.now();
    if (isExpired) {
      return NextResponse.json(
        { error: 'Doğrulama kodunun süresi dolmuş (1 saat). Lütfen yeni bir kod talep edin.' },
        { status: 400 }
      );
    }

    // 3. Kaydı onaylandı (is_verified = true) olarak işaretle
    const { error: updateError } = await supabaseAdmin
      .from('verification_codes')
      .update({ is_verified: true })
      .eq('id', record.id);

    if (updateError) {
      console.error('Doğrulama kodu güncellenemedi:', updateError);
      return NextResponse.json({ error: 'Doğrulama işlemi tamamlanamadı.' }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Kod doğrulama hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
