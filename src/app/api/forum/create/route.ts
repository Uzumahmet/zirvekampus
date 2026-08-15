import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { sanitizeHtml } from '@/lib/sanitize';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    const { title, content } = await request.json();

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Başlık boş olamaz.' }, { status: 400 });
    }
    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'İçerik boş olamaz.' }, { status: 400 });
    }

    const sanitizedContent = sanitizeHtml(content.trim());

    // Türkçe karakterleri uygun şekilde slug'a çevir
    const baseSlug = title
      .toLowerCase()
      .trim()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '');
    const slug = `${baseSlug || 'baslik'}-${Date.now().toString().slice(-4)}`;

    // 1. Forum Başlığını Oluştur (author_id kullanılıyor)
    let topicData: any = null;
    const { data: topic, error: topicError } = await supabaseAdmin
      .from('forum_threads')
      .insert({
        title: title.trim(),
        slug,
        author_id: userId,
      })
      .select()
      .single();

    if (topicError || !topic) {
      console.error('[Forum Create Topic Error]:', topicError);
      // Fallback try with created_by if schema had legacy created_by
      const { data: fallbackTopic, error: fbError } = await supabaseAdmin
        .from('forum_threads')
        .insert({
          title: title.trim(),
          slug,
          created_by: userId,
        } as any)
        .select()
        .single();

      if (fbError || !fallbackTopic) {
        console.error('[Forum Create Topic Fallback Error]:', fbError);
        return NextResponse.json({ error: topicError?.message || 'Forum başlığı oluşturulamadı.' }, { status: 500 });
      }
      topicData = fallbackTopic;
    } else {
      topicData = topic;
    }

    // 2. İlk Entry'yi ekle (is_anonymous kolonu veritabanında olmadığı için standart alanlar eklenir)
    const { error: entryError } = await supabaseAdmin
      .from('forum_entries')
      .insert({
        topic_id: topicData.id,
        content: sanitizedContent,
        author_id: userId,
      });

    if (entryError) {
      console.error('[Forum Create Entry Error]:', entryError);
      
      // is_anonymous kolonu içeren veritabanı şeması varsa fallback dene
      const { error: fbEntryError } = await supabaseAdmin
        .from('forum_entries')
        .insert({
          topic_id: topicData.id,
          content: sanitizedContent,
          author_id: userId,
          is_anonymous: false,
        } as any);

      if (fbEntryError) {
        console.error('[Forum Create Entry Fallback Error]:', fbEntryError);
        // Sadece tüm denemeler başarısız olursa başlığı sil (rollback)
        await supabaseAdmin.from('forum_threads').delete().eq('id', topicData.id);
        return NextResponse.json({ error: entryError.message || 'İlk forum mesajı eklenemedi.' }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true, slug: topicData.slug || slug, id: topicData.id });
  } catch (error: any) {
    console.error('Forum başlığı oluşturma hatası:', error);
    return NextResponse.json({ error: error?.message || 'Sunucu hatası' }, { status: 500 });
  }
}
