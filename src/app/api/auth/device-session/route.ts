import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import crypto from 'crypto';

const DEVICE_SECRET = process.env.FIREBASE_PROJECT_ID || 'ideora-device-secret-key-2026';

function createSignedDeviceToken(userId: string): string {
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

    return NextResponse.json({ success: true, deviceToken });
  } catch (error) {
    console.error('Device session hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json({ success: true });
}
