import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';
import { deleteObjectFromR2 } from '@/lib/storage/r2';

export async function POST(req: NextRequest) {
  try {
    const token = extractBearerToken(req.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
    }

    try {
      await verifyFirebaseToken(token);
    } catch {
      return NextResponse.json({ error: 'Geçersiz kimlik doğrulaması.' }, { status: 401 });
    }

    const { url, fileKey } = await req.json().catch(() => ({}));
    const targetPath = fileKey || url;

    if (!targetPath) {
      return NextResponse.json({ error: 'Silinecek dosya adresi bulunamadı.' }, { status: 400 });
    }

    const deleted = await deleteObjectFromR2(targetPath);

    return NextResponse.json({ success: deleted });
  } catch (err: unknown) {
    console.error('[API Delete Error]', err);
    return NextResponse.json(
      { error: (err as Error)?.message || 'Dosya silinirken hata oluştu.' },
      { status: 500 }
    );
  }
}
