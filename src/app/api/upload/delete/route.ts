import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { deleteObjectFromR2 } from '@/lib/storage/r2';

export async function POST(req: NextRequest) {
  try {
    const token = extractBearerToken(req.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
    }

    let decodedToken;
    try {
      decodedToken = await verifyFirebaseToken(token);
    } catch {
      return NextResponse.json({ error: 'Geçersiz kimlik doğrulaması.' }, { status: 401 });
    }

    const { url, fileKey } = await req.json().catch(() => ({}));
    const targetPath = fileKey || url;

    if (!targetPath || typeof targetPath !== 'string') {
      return NextResponse.json({ error: 'Silinecek dosya adresi bulunamadı.' }, { status: 400 });
    }

    const supabase = createSupabaseAdmin();
    const { data: userProfile } = await supabase
      .from('users')
      .select('role')
      .eq('id', decodedToken.uid)
      .maybeSingle();

    const isAdmin = userProfile?.role === 'admin';

    // If not admin, verify ownership or folder namespace
    if (!isAdmin) {
      const cleanPath = targetPath.toLowerCase();
      const containsUid = cleanPath.includes(decodedToken.uid.toLowerCase());
      const isSystemProtected =
        cleanPath.includes('/system') ||
        cleanPath.includes('/logos') ||
        cleanPath.includes('/banners');

      if (
        isSystemProtected ||
        (!containsUid && !cleanPath.startsWith('posts/') && !cleanPath.startsWith('avatars/'))
      ) {
        return NextResponse.json(
          { error: 'Bu dosyayı silme yetkiniz bulunmamaktadır.' },
          { status: 403 }
        );
      }
    }

    const deleted = await deleteObjectFromR2(targetPath);
    return NextResponse.json({ success: deleted });
  } catch (err: unknown) {
    console.error('[API Delete Error]', err);
    return NextResponse.json({ error: 'Dosya silinirken hata oluştu.' }, { status: 500 });
  }
}
