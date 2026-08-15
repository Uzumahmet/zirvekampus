import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';
import { deleteRemovedR2Media, extractAndDeleteR2Media } from '@/lib/storage/r2';

export const runtime = 'nodejs';

/**
 * POST /api/forum/entry
 * ──────────────────────
 * Yeni bir forum entry'si oluşturur.
 * Kullanıcı kimliği Firebase token ile doğrulanır.
 */
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const { topicId, content, isAnonymous } = await request.json();

    if (!topicId || !content || content.trim().length < 5) {
      return NextResponse.json({ error: 'Geçersiz veri' }, { status: 400 });
    }

    if (content.length > 2000) {
      return NextResponse.json({ error: 'Entry en fazla 2000 karakter olabilir' }, { status: 400 });
    }

    let { data, error } = await supabaseAdmin
      .from('forum_entries')
      .insert({
        topic_id: topicId,
        content: sanitizeHtml(content.trim()),
        author_id: decoded.uid,
      })
      .select()
      .single();

    if (error && isAnonymous) {
      // Try with is_anonymous field if column exists in some schemas
      const res = await supabaseAdmin
        .from('forum_entries')
        .insert({
          topic_id: topicId,
          content: sanitizeHtml(content.trim()),
          author_id: decoded.uid,
          is_anonymous: true,
        } as any)
        .select()
        .single();
      data = res.data;
      error = res.error;
    }

    if (error) throw error;

    return NextResponse.json({ entry: data }, { status: 201 });
  } catch (err) {
    console.error('[Forum Entry API] Hata:', err);
    return NextResponse.json({ error: 'Entry oluşturulamadı' }, { status: 500 });
  }
}

// PUT /api/forum/entry
// Forum entry'sini düzenle
export async function PUT(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const { entryId, content, isAnonymous } = await request.json();

    if (!entryId || !content || content.trim().length < 5) {
      return NextResponse.json({ error: 'Geçersiz veri' }, { status: 400 });
    }

    if (content.length > 2000) {
      return NextResponse.json({ error: 'Entry en fazla 2000 karakter olabilir' }, { status: 400 });
    }

    const { data: entry } = await supabaseAdmin
      .from('forum_entries')
      .select('*')
      .eq('id', entryId)
      .maybeSingle();

    if (!entry) {
      return NextResponse.json({ error: 'Entry bulunamadı' }, { status: 404 });
    }

    if (entry.author_id !== userId) {
      return NextResponse.json({ error: 'Bu entry\'i düzenleme yetkiniz yok.' }, { status: 403 });
    }

    const { data: updatedEntry, error: updateError } = await supabaseAdmin
      .from('forum_entries')
      .update({
        content: sanitizeHtml(content.trim()),
        is_anonymous: !!isAnonymous,
        updated_at: new Date().toISOString()
      })
      .eq('id', entryId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Düzenleme sırasında çıkarılan R2 medyasını sil
    deleteRemovedR2Media(entry?.content, content).catch((err) => {
      console.warn('[Forum Entry Update] Removed R2 media delete warning:', err);
    });

    return NextResponse.json({ success: true, entry: updatedEntry });
  } catch (err) {
    console.error('[Forum Entry Update Error]', err);
    return NextResponse.json({ error: 'Entry güncellenemedi.' }, { status: 500 });
  }
}

// DELETE /api/forum/entry
// Forum entry'sini sil
export async function DELETE(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get('entryId');

    if (!entryId) {
      return NextResponse.json({ error: 'Entry ID eksik.' }, { status: 400 });
    }

    // Kullanıcının rolünü al (Admin/Editor de silebilir)
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');

    const { data: entry } = await supabaseAdmin
      .from('forum_entries')
      .select('*')
      .eq('id', entryId)
      .maybeSingle();

    if (!entry) {
      return NextResponse.json({ error: 'Entry bulunamadı' }, { status: 404 });
    }

    if (entry.author_id !== userId && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu entry\'i silme yetkiniz yok.' }, { status: 403 });
    }

    extractAndDeleteR2Media(entry).catch((err) => {
      console.warn('[Forum Entry Delete] R2 media delete warning:', err);
    });

    const { error: deleteError } = await supabaseAdmin
      .from('forum_entries')
      .delete()
      .eq('id', entryId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true, message: 'Entry silindi.' });
  } catch (err) {
    console.error('[Forum Entry Delete Error]', err);
    return NextResponse.json({ error: 'Entry silinemedi.' }, { status: 500 });
  }
}
