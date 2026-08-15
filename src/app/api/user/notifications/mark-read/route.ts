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

    const now = new Date().toISOString();

    const { error } = await supabaseAdmin
      .from('notification_read_statuses')
      .upsert(
        {
          user_id: userId,
          last_read_at: now,
        },
        { onConflict: 'user_id' }
      );

    if (error) {
      console.error('[Notifications Mark Read] Supabase upsert hatası:', error);
      return NextResponse.json({ error: 'Veritabanı güncelleme hatası' }, { status: 500 });
    }

    return NextResponse.json({ success: true, last_read_at: now });
  } catch (error) {
    console.error('[Notifications Mark Read] Sunucu hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
