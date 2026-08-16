import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken, admin } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { deleteObjectFromR2 } from '@/lib/storage/r2';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// DELETE /api/user/delete
// KVKK m. 7 & m. 11: Kullanıcının hesabını ve tüm kişisel verilerini kalıcı olarak silme
export async function DELETE(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // 1. Kullanıcı avatarını R2'den temizle (varsa)
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('avatar_url')
      .eq('id', userId)
      .maybeSingle();

    if (userProfile?.avatar_url && userProfile.avatar_url.includes('avatars')) {
      deleteObjectFromR2(userProfile.avatar_url).catch((err: unknown) => {
        console.warn('[Account Delete] Avatar delete warning:', err);
      });
    }

    // 2. Supabase üzerindeki ilişkili verileri ve kullanıcı kaydını sil
    // (ON DELETE CASCADE yabancı anahtarları otomatik temizler)
    const { error: deleteError } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', userId);

    if (deleteError) {
      console.error('[Account Delete Supabase Error]:', deleteError);
      return NextResponse.json({ error: 'Veritabanı kaydı silinemedi: ' + deleteError.message }, { status: 500 });
    }

    // 3. Firebase Auth üzerindeki kullanıcı kaydını sil
    try {
      await admin.auth().deleteUser(userId);
    } catch (fbErr: any) {
      console.warn('[Account Delete Firebase Warning]:', fbErr?.message || fbErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Hesabınız ve tüm kişisel verileriniz başarıyla kalıcı olarak silindi.'
    });
  } catch (error: any) {
    console.error('[Account Delete Error]:', error);
    return NextResponse.json({ error: 'Hesap silinirken bir sunucu hatası oluştu.' }, { status: 500 });
  }
}
