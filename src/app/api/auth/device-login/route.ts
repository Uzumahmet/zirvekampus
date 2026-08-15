import { NextResponse } from 'next/server';
import { generateCustomToken } from '@/lib/firebase/admin';
import crypto from 'crypto';

const DEVICE_SECRET = process.env.FIREBASE_PROJECT_ID || 'ideora-device-secret-key-2026';

function verifySignedDeviceToken(targetUid: string, deviceToken: string): boolean {
  try {
    const parts = deviceToken.split(':');
    if (parts.length !== 3) return false;
    const [userId, timestampStr, hmac] = parts;
    if (userId !== targetUid) return false;

    const rawPayload = `${userId}:${timestampStr}`;
    const expectedHmac = crypto.createHmac('sha256', DEVICE_SECRET).update(rawPayload).digest('hex');

    const bufActual = Buffer.from(hmac);
    const bufExpected = Buffer.from(expectedHmac);

    if (bufActual.length !== bufExpected.length) return false;
    return crypto.timingSafeEqual(bufActual, bufExpected);
  } catch (e) {
    console.error('Verify device token error:', e);
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { targetUid, deviceToken } = body as { targetUid: string; deviceToken?: string };

    if (!targetUid || !deviceToken) {
      return NextResponse.json({ error: 'Kullanıcı veya cihaz token bilgisi eksik.' }, { status: 400 });
    }

    const isValid = verifySignedDeviceToken(targetUid, deviceToken);

    if (isValid) {
      const customToken = await generateCustomToken(targetUid);
      return NextResponse.json({ success: true, customToken });
    }

    return NextResponse.json(
      { error: 'Cihaz oturumu doğrulanamadı. Lütfen şifrenizle giriş yapın.' },
      { status: 403 }
    );
  } catch (error) {
    console.error('Device login hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
