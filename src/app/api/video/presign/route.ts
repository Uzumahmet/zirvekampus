import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { generateR2UploadUrl } from '@/lib/storage/r2';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const MAX_VIDEO_SIZE = 200 * 1024 * 1024; // 200MB

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const token = extractBearerToken(req.headers.get('Authorization'));

    if (!token) {
      return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
    }

    let decodedToken;
    try {
      decodedToken = await verifyFirebaseToken(token);
    } catch {
      return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
    }

    // Rate limiting: 20 requests per 15 minutes per user/IP
    const limitResult = await rateLimit(decodedToken.uid || ip, 'api:video:presign', 20, 15 * 60 * 1000);
    if (!limitResult.success) {
      return NextResponse.json(
        { error: 'Çok fazla video yükleme isteği gönderdiniz. Lütfen daha sonra tekrar deneyin.' },
        { status: 429 }
      );
    }

    const supabase = createSupabaseAdmin();

    const email = decodedToken.email || '';
    const isEduEmail = email.endsWith('.edu.tr') || email.includes('.edu.');

    const { data: kullanici } = await supabase
      .from('users')
      .select('role, school_email')
      .eq('id', decodedToken.uid)
      .single();

    const schoolEmail = kullanici?.school_email || '';
    const isSchoolEdu = schoolEmail.endsWith('.edu.tr') || schoolEmail.includes('.edu.');

    const isVerified = isEduEmail || isSchoolEdu || kullanici?.role === 'admin';

    if (!isVerified) {
      return NextResponse.json({
        error: 'Video yükleyebilmek için onaylı bir okul e-postasına (@*.edu.tr) veya doğrulanmış üniversite profilinize sahip olmalısınız.',
      }, { status: 403 });
    }

    const { fileName, contentType, durationSeconds, videoType, fileSize } = await req.json();

    if (!fileName || !contentType) {
      return NextResponse.json({ error: 'Geçersiz dosya parametreleri.' }, { status: 400 });
    }

    // Sabit MAX_FILE_SIZE kontrolü (200MB)
    if (fileSize && typeof fileSize === 'number' && fileSize > MAX_VIDEO_SIZE) {
      return NextResponse.json({ error: 'Video dosyası boyutu 200MB sınırını aşamaz.' }, { status: 400 });
    }

    // Check duration limits - durationSeconds is mandatory
    // Kampüs Spot = max 30s
    // Project = max 180s (3 mins)
    const maxDuration = videoType === 'project' ? 180 : 30;
    if (!durationSeconds || typeof durationSeconds !== 'number' || durationSeconds > maxDuration + 2) {
      return NextResponse.json({
        error: !durationSeconds || typeof durationSeconds !== 'number'
          ? 'Video süresi (durationSeconds) zorunludur.'
          : `${videoType === 'project' ? 'Proje sunum' : 'Kampüs Spot'} videoları en fazla ${maxDuration} saniye olabilir.`,
      }, { status: 400 });
    }

    const { uploadUrl, publicVideoUrl, fileKey } = await generateR2UploadUrl(
      fileName,
      contentType,
      videoType === 'project' ? 'projects' : 'spot'
    );

    return NextResponse.json({
      uploadUrl,
      publicVideoUrl,
      fileKey,
    });
  } catch (err: unknown) {
    console.error('R2 Presign API Error:', err);
    return NextResponse.json({ error: 'Upload URL oluşturulamadı.' }, { status: 500 });
  }
}


