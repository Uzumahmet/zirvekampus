import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sendAnnouncementEmail } from '@/lib/mail';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST /api/admin/email
// Toplu e-posta duyurusu gönder
export async function POST(request: NextRequest) {
  // Rate limiting: 3 istek / 15 dakika
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limitResult = await rateLimit(ip, 'admin:email', 3, 15 * 60 * 1000);
  if (!limitResult.success) {
    return NextResponse.json(
      { error: 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.' },
      { status: 429 }
    );
  }

  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // Sadece admin yetkisi olanlar toplu e-posta gönderebilir
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (!userProfile || userProfile.role !== 'admin') {
      return NextResponse.json({ error: 'Yetkisiz rol. Sadece adminler e-posta duyurusu gönderebilir.' }, { status: 403 });
    }

    const body = await request.json();
    const { subject, content } = body as { subject: string; content: string };

    if (!subject || !content || !subject.trim() || !content.trim()) {
      return NextResponse.json({ error: 'Konu ve içerik boş olamaz.' }, { status: 400 });
    }

    // Tüm kullanıcıların e-posta adreslerini çek
    const { data: users, error: fetchError } = await supabaseAdmin
      .from('users')
      .select('email')
      .not('email', 'is', null);

    if (fetchError) throw fetchError;

    const emails = (users || []).map((u) => u.email).filter(Boolean);

    if (emails.length === 0) {
      return NextResponse.json({ error: 'Gönderilecek kayıtlı kullanıcı bulunamadı.' }, { status: 400 });
    }

    // Toplu e-postayı gönder
    await sendAnnouncementEmail(emails, subject.trim(), content.trim());

    return NextResponse.json({ success: true, count: emails.length });
  } catch (err) {
    console.error('[Admin Bulk Email Error]', err);
    return NextResponse.json({ error: 'Toplu e-posta gönderilemedi.' }, { status: 500 });
  }
}
