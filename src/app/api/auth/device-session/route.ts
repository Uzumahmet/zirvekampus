import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEVICE_SECRET = process.env.DEVICE_AUTH_SECRET || (process.env.NODE_ENV !== 'production' ? 'ideora-dev-secret-only-32bytes-hex' : '');

function createSignedDeviceToken(userId: string): string | null {
  if (!DEVICE_SECRET) {
    console.error('[Device Session] DEVICE_AUTH_SECRET is not configured.');
    return null;
  }
  const timestamp = Date.now();
  const rawPayload = `${userId}:${timestamp}`;
  const hmac = crypto.createHmac('sha256', DEVICE_SECRET).update(rawPayload).digest('hex');
  return `${rawPayload}:${hmac}`;
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    const deviceToken = createSignedDeviceToken(userId);
    if (!deviceToken) {
      return NextResponse.json({ error: 'Cihaz oturumu oluşturulamadı.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, deviceToken });
  } catch (error) {
    console.error('Device session hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json({ success: true });
}
