import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';

const FIREBASE_API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const currentUid = decodedToken.uid;

    const body = await request.json();
    const { action, targetUsername, targetPassword, targetUid } = body as {
      action: 'link' | 'unlink';
      targetUsername?: string;
      targetPassword?: string;
      targetUid?: string;
    };

    if (action === 'link') {
      if (!targetUsername || !targetPassword) {
        return NextResponse.json({ error: 'Kullanıcı adı ve şifre gereklidir.' }, { status: 400 });
      }

      // 1. Hedef kullanıcıyı veritabanında ara ve email'ini bul
      const { data: targetUser, error: findError } = await supabaseAdmin
        .from('users')
        .select('id, email, username')
        .eq('username', targetUsername.trim().toLowerCase())
        .maybeSingle();

      if (findError) throw findError;
      if (!targetUser) {
        return NextResponse.json({ error: 'Bağlanacak kullanıcı bulunamadı.' }, { status: 404 });
      }

      if (targetUser.id === currentUid) {
        return NextResponse.json({ error: 'Kendi hesabınızı kendinize bağlayamazsınız.' }, { status: 400 });
      }

      // 2. Şifreyi doğrulamak için Firebase Auth REST API'ına istek at
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: targetUser.email,
            password: targetPassword,
            returnSecureToken: true,
          }),
        }
      );

      if (!verifyRes.ok) {
        return NextResponse.json({ error: 'Girdiğiniz kullanıcı adı veya şifre hatalı.' }, { status: 400 });
      }

      // Şifre doğrulandı! Şimdi hesapları bağlayalım.
      // Zaten bağlı mı kontrol et
      const { data: existingLink } = await supabaseAdmin
        .from('linked_accounts')
        .select('id')
        .or(`and(user_id.eq."${currentUid}",provider_id.eq."${targetUser.id}"),and(user_id.eq."${targetUser.id}",provider_id.eq."${currentUid}")`)
        .maybeSingle();

      if (!existingLink) {
        const { error: insertError } = await supabaseAdmin
          .from('linked_accounts')
          .insert({
            user_id: currentUid,
            provider: 'linked_account',
            provider_id: targetUser.id,
          });

        if (insertError) {
          console.error('linked_accounts insert hatası:', insertError);
          return NextResponse.json({ error: 'Hesap bağlama veritabanı hatası' }, { status: 500 });
        }
      }

      return NextResponse.json({ success: true, message: 'Hesap başarıyla bağlandı.' });
    } 
    
    if (action === 'unlink') {
      if (!targetUid) {
        return NextResponse.json({ error: 'Bağlantısı kesilecek hesabın UID bilgisi gereklidir.' }, { status: 400 });
      }

      const { error: deleteError } = await supabaseAdmin
        .from('linked_accounts')
        .delete()
        .or(`and(user_id.eq."${currentUid}",provider_id.eq."${targetUid}"),and(user_id.eq."${targetUid}",provider_id.eq."${currentUid}")`);

      if (deleteError) {
        console.error('linked_accounts delete hatası:', deleteError);
        return NextResponse.json({ error: 'Bağlantı kesme veritabanı hatası' }, { status: 500 });
      }

      return NextResponse.json({ success: true, message: 'Hesap bağlantısı başarıyla kesildi.' });
    }

    return NextResponse.json({ error: 'Geçersiz eylem' }, { status: 400 });
  } catch (error) {
    console.error('Hesap bağlama hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
