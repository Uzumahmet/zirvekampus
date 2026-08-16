import { NextResponse } from 'next/server';
import { generateCustomToken } from '@/lib/firebase/admin';
import { rateLimit } from '@/lib/rate-limit';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEVICE_SECRET = process.env.DEVICE_AUTH_SECRET || (process.env.NODE_ENV !== 'production' ? 'ideora-dev-secret-only-32bytes-hex' : '');

function verifySignedDeviceToken(targetUid: string, deviceToken: string): boolean {
  try {
    if (!DEVICE_SECRET) {
      console.error('[Device Login] DEVICE_AUTH_SECRET is not configured.');
      return false;
    }
    const parts = deviceToken.split(':');
    if (parts.length !== 3) return false;
    const [userId, timestampStr, hmac] = parts;
    if (userId !== targetUid) return false;

    // Enforce 30-day token expiration
    const tokenTimestamp = Number(timestampStr);
    if (isNaN(tokenTimestamp)) return false;

    const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    if (tokenTimestamp > now + 5 * 60 * 1000 || now - tokenTimestamp > MAX_AGE_MS) {
      return false;
    }

    const rawPayload = `${userId}:${timestampStr}`;
    const expectedHmac = crypto.createHmac('sha256', DEVICE_SECRET).update(rawPayload).digest('hex');

    const bufActual = Buffer.from(hmac);
    const bufExpected = Buffer.from(expectedHmac);

    if (bufActual.length !== bufExpected.length) return false;
    return crypto.timingSafeEqual(bufActual, bufExpected);
  } catch (e) {
    console.error('[Verify Device Token Error]:', e);
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const body = await request.json().catch(() => ({}));
    const { targetUid, deviceToken } = body as { targetUid: string; deviceToken?: string };

    if (!targetUid || !deviceToken) {
      return NextResponse.json({ error: 'Kullanıcı veya cihaz token bilgisi eksik.' }, { status: 400 });
    }

    // Rate limit per IP and targetUid
    const limitRes = await rateLimit(`${ip}:${targetUid}`, 'auth:device-login', 10, 15 * 60 * 1000, { failClosed: true });
    if (!limitRes.success) {
      return NextResponse.json({ error: 'Çok fazla deneme yapıldı. Lütfen şifrenizle giriş yapın.' }, { status: 429 });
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
    console.error('[Device Login Error]:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
