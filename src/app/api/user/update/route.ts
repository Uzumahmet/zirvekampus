import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { rateLimit } from '@/lib/rate-limit';
import { deleteObjectFromR2 } from '@/lib/storage/r2';

export const runtime = 'nodejs';

/**
 * POST /api/user/update
 * ──────────────────────
 * Giriş yapmış kullanıcının profil bilgilerini (display_name, bio) günceller.
 * Body: { displayName?: string; bio?: string }
 */
export async function POST(request: NextRequest) {
  // Rate limiting: 5 istek / 1 dakika
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limitResult = await rateLimit(ip, 'user:update', 5, 60 * 1000);
  if (!limitResult.success) {
    return NextResponse.json(
      { error: 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.' },
      { status: 429 }
    );
  }

  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const body = await request.json();
    const { 
      displayName, bio, avatarUrl, username, faculty, fakulteGizli, topics, allowMentions, schoolEmail, personalEmail, phoneNumber,
      experiences, educations, certifications, languages, skills, sosyalBaglantilar
    } = body as {
      displayName?: string;
      bio?: string;
      avatarUrl?: string;
      username?: string;
      faculty?: string;
      fakulteGizli?: boolean;
      topics?: number[];
      allowMentions?: boolean;
      schoolEmail?: string;
      personalEmail?: string;
      phoneNumber?: string;
      experiences?: unknown[];
      educations?: unknown[];
      certifications?: unknown[];
      languages?: unknown[];
      skills?: string[];
      sosyalBaglantilar?: Record<string, string>;
    };

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof allowMentions === 'boolean') {
      updatePayload['is_mention_allowed'] = allowMentions;
    }

    if (typeof schoolEmail === 'string') {
      const cleanSchool = schoolEmail.trim().toLowerCase();
      updatePayload['school_email'] = cleanSchool || null;
    }

    if (typeof personalEmail === 'string' && personalEmail.trim()) {
      const cleanPersonal = personalEmail.trim().toLowerCase();
      if (cleanPersonal.includes('@')) {
        updatePayload['email'] = cleanPersonal;
      }
    }

    if (typeof phoneNumber === 'string') {
      updatePayload['phone_number'] = phoneNumber.trim();
    }

    if (typeof faculty === 'string') {
      const trimmedFaculty = faculty.trim();
      if (!trimmedFaculty) {
        return NextResponse.json(
          { error: 'Fakülte bilgisi girmek zorunludur.' },
          { status: 400 }
        );
      }
      updatePayload['faculty'] = trimmedFaculty;
    }

    if (typeof fakulteGizli === 'boolean') {
      updatePayload['is_faculty_hidden'] = fakulteGizli;
    }

    if (typeof username === 'string') {
      const cleanUsername = username.trim().toLowerCase();
      
      // Kullanıcı adı geçerli formatta mı?
      if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
        return NextResponse.json(
          { error: 'Kullanıcı adı sadece küçük harf, rakam, alt çizgi (_), nokta (.) ve tire (-) içerebilir.' },
          { status: 400 }
        );
      }

      if (cleanUsername.length < 3 || cleanUsername.length > 30) {
        return NextResponse.json(
          { error: 'Kullanıcı adı 3-30 karakter arasında olmalıdır.' },
          { status: 400 }
        );
      }

      // Kullanıcı adının başka birisinde olup olmadığını kontrol et
      const { data: existingUser, error: checkError } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('username', cleanUsername)
        .neq('id', decoded.uid)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingUser) {
        return NextResponse.json(
          { error: 'Bu kullanıcı adı zaten alınmış.' },
          { status: 400 }
        );
      }

      updatePayload['username'] = cleanUsername;
    }

    if (typeof displayName === 'string') {
      const trimmed = displayName.trim();
      if (trimmed.length < 2 || trimmed.length > 60) {
        return NextResponse.json(
          { error: 'Görünen isim 2-60 karakter arasında olmalıdır' },
          { status: 400 }
        );
      }
      updatePayload['display_name'] = trimmed;
    }

    if (typeof bio === 'string') {
      if (bio.length > 300) {
        return NextResponse.json(
          { error: 'Biyografi en fazla 300 karakter olabilir' },
          { status: 400 }
        );
      }
      updatePayload['bio'] = bio.trim();
    }

    if (typeof avatarUrl === 'string') {
      const cleanAvatar = avatarUrl.trim();
      if (cleanAvatar && !cleanAvatar.includes('avatars') && !cleanAvatar.includes('dicebear') && !cleanAvatar.startsWith('data:')) {
        console.warn('[User Update] Suspicious avatar URL rejected:', cleanAvatar);
      } else {
        updatePayload['avatar_url'] = cleanAvatar;
      }
      const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('avatar_url')
        .eq('id', decoded.uid)
        .maybeSingle();
      if (existingUser?.avatar_url && existingUser.avatar_url !== cleanAvatar) {
        const oldUrl = existingUser.avatar_url.toLowerCase();
        const isAvatarPath = oldUrl.includes('avatars/') || oldUrl.includes('/avatars_') || oldUrl.includes('avatars%2f');
        const isDefault = oldUrl.includes('dicebear') || oldUrl.includes('default-') || oldUrl.includes('googleusercontent');
        if (isAvatarPath && !isDefault) {
          deleteObjectFromR2(existingUser.avatar_url).catch((err) => {
            console.warn('[User Avatar Update] Old avatar R2 delete warning:', err);
          });
        }
      }
    }

    // Profil JSONB bölümleri
    if (Array.isArray(experiences)) {
      updatePayload['experiences'] = experiences;
    }
    if (Array.isArray(educations)) {
      updatePayload['educations'] = educations;
    }
    if (Array.isArray(certifications)) {
      updatePayload['certifications'] = certifications;
    }
    if (Array.isArray(languages)) {
      updatePayload['languages'] = languages;
    }
    if (Array.isArray(skills)) {
      updatePayload['skills'] = skills;
    }
    if (sosyalBaglantilar && typeof sosyalBaglantilar === 'object') {
      updatePayload['social_links'] = sosyalBaglantilar;
    }

    const { data: queryResult, error: updateError } = await supabaseAdmin
      .from('users')
      .update(updatePayload)
      .eq('id', decoded.uid)
      .select('*')
      .single();

    if (updateError) {
      console.error('[User Update] Veritabanı güncelleme hatası:', updateError);
      return NextResponse.json(
        { error: `Profil güncellenemedi: ${updateError.message}` },
        { status: 500 }
      );
    }

    // Etiket/İlgi alanları (topics) güncelleniyor
    if (Array.isArray(topics)) {
      // 1. Önceki ilgi alanlarını temizle
      const { error: deleteErr } = await supabaseAdmin
        .from('author_topics')
        .delete()
        .eq('author_id', decoded.uid);

      if (deleteErr) throw deleteErr;

      // 2. Yeni ilgi alanlarını ekle
      if (topics.length > 0) {
        const insertRows = topics.map((topicId) => ({
          author_id: decoded.uid,
          topic_id: topicId,
        }));

        const { error: insertErr } = await supabaseAdmin
          .from('author_topics')
          .insert(insertRows);

        if (insertErr) throw insertErr;
      }
    }

    return NextResponse.json({ user: queryResult });
  } catch (err) {
    console.error('[User Update API] Hata:', err);
    return NextResponse.json({ error: 'Profil güncellenemedi' }, { status: 500 });
  }
}
