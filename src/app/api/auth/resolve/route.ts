import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***@***';
  const [name, domain] = parts;
  const maskedName = name.length <= 2 ? `${name[0]}***` : `${name[0]}***${name[name.length - 1]}`;
  return `${maskedName}@${domain}`;
}

export async function GET(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const limitRes = await rateLimit(ip, 'auth:resolve', 15, 15 * 60 * 1000);
    if (!limitRes.success) {
      return NextResponse.json({ error: 'Çok fazla istek gönderildi. Lütfen bekleyin.' }, { status: 429 });
    }

    const { searchParams } = new URL(request.url);
    const username = searchParams.get('username')?.trim().toLowerCase();

    if (!username) {
      return NextResponse.json({ error: 'Kullanıcı adı parametresi gereklidir.' }, { status: 400 });
    }

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('email')
      .eq('username', username)
      .maybeSingle();

    if (error) throw error;

    if (!user) {
      return NextResponse.json({ error: 'Bu kullanıcı adına sahip bir hesap bulunamadı.' }, { status: 404 });
    }

    return NextResponse.json({
      exists: true,
      email: maskEmail(user.email),
      masked: true
    });
  } catch (error) {
    console.error('[Auth Resolve Error]:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
