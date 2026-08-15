import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import slugify from 'slugify';
import { sanitizeHtml } from '@/lib/sanitize';
import { uploadBufferToR2, extractAndDeleteR2Media, deleteRemovedR2Media } from '@/lib/storage/r2';
import { FIXED_ARTICLE_CATEGORIES } from '@/lib/constants/categories';


export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit')) || 50;
    const authorId = searchParams.get('authorId');
    const hasStatusParam = searchParams.has('status');
    const statusParam = searchParams.get('status');
    const topicId = searchParams.get('topicId');

    let query = supabaseAdmin
      .from('articles')
      .select(`
        *,
        author:users(username, display_name, avatar_url, faculty, is_faculty_hidden),
        article_topics(topic_id, topics(id, name, slug))
      `)
      .order('created_at', { ascending: false });

    if (authorId) {
      query = query.eq('author_id', authorId);
    }
    
    if (hasStatusParam && statusParam) {
      query = query.eq('status', statusParam);
    } else if (!hasStatusParam && !authorId) {
      query = query.eq('status', 'published');
    }

    if (limit) {
      query = query.limit(limit);
    }

    let { data: articles, error } = await query;

    // Resilient fallback if PostgREST relation join query fails
    if (error) {
      console.warn('[Article GET Relational Join Warning]:', error.message);
      let basicQuery = supabaseAdmin
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false });

      if (authorId) basicQuery = basicQuery.eq('author_id', authorId);
      if (hasStatusParam && statusParam) basicQuery = basicQuery.eq('status', statusParam);
      else if (!hasStatusParam && !authorId) basicQuery = basicQuery.eq('status', 'published');
      if (limit) basicQuery = basicQuery.limit(limit);

      const res = await basicQuery;
      articles = res.data;
      error = res.error;
    }

    if (error) {
      console.error('[Article GET] Hata:', error);
      return NextResponse.json({ error: 'Makaleler çekilemedi.' }, { status: 500 });
    }

    const categorySlugs = new Set(FIXED_ARTICLE_CATEGORIES.map((c) => c.slug));
    const categoryIds = new Set(FIXED_ARTICLE_CATEGORIES.map((c) => c.id));

    let filtered = (articles || []).map((article: any) => {
      let resolvedTopicId = '';
      const extractedTags: string[] = [];

      if (Array.isArray(article.article_topics)) {
        article.article_topics.forEach((at: any) => {
          const t = at.topics;
          if (t && (t.slug || t.name)) {
            const slugVal = t.slug || t.name;
            if ((categorySlugs.has(slugVal) || categoryIds.has(slugVal)) && !resolvedTopicId) {
              resolvedTopicId = slugVal;
            } else {
              const tagFormatted = t.name?.startsWith('#') ? t.name : `#${t.name}`;
              if (!extractedTags.includes(tagFormatted)) {
                extractedTags.push(tagFormatted);
              }
            }
          }
        });
      }

      if (article.author?.is_faculty_hidden) {
        article.author.faculty = null;
      }

      return {
        ...article,
        topicId: article.topic_id || resolvedTopicId || '',
        tags: Array.isArray(article.tags) && article.tags.length > 0 ? article.tags : extractedTags,
      };
    });

    if (topicId) {
      filtered = filtered.filter((art: any) =>
        art.topicId === topicId || art.article_topics?.some((mk: any) => mk.topic_id === Number(topicId) || mk.topics?.slug === topicId)
      );
    }

    return NextResponse.json(filtered);

  } catch (error) {
    console.error('[Article GET] Sunucu Hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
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

    const { data: user, error: userErr } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (userErr || !user || !['author', 'editor', 'admin'].includes(user.role)) {
      return NextResponse.json({ error: 'Bu işlem için yazar olmalısınız.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, title: rawTitle, content: rawContent = '', excerpt, coverImage, topicId, tags = [], status = 'draft' } = body;

    const title = rawTitle?.trim() || (status === 'draft' ? 'İsimsiz Taslak' : '');
    const isJsonContent = typeof rawContent === 'string' && rawContent.trim().startsWith('{') && rawContent.includes('"type"');
    const content = isJsonContent ? rawContent : sanitizeHtml(rawContent || '');

    // Enforce required fields ONLY when publishing
    if (status === 'published') {
      if (!title) {
        return NextResponse.json({ error: 'Makaleyi yayınlamak için başlık girmelisiniz.' }, { status: 400 });
      }
      if (!topicId) {
        return NextResponse.json({ error: 'Makaleyi yayınlamak için kategori/konu seçmelisiniz.' }, { status: 400 });
      }
      if (!content || !content.trim() || content === '<p></p>' || content === '{"type":"doc","content":[{"type":"paragraph"}]}') {
        return NextResponse.json({ error: 'Makaleyi yayınlamak için içerik girmelisiniz.' }, { status: 400 });
      }
    }

    // Helper: Extract plain text from TipTap JSON content for excerpt generation
    function extractTextFromJson(jsonContent: string): string {
      try {
        const parsed = typeof jsonContent === 'string' ? JSON.parse(jsonContent) : jsonContent;
        const extractText = (node: { text?: string; content?: unknown[] }): string => {
          if (node.text) return node.text;
          if (node.content && Array.isArray(node.content)) {
            return node.content.map((child) => extractText(child as { text?: string; content?: unknown[] })).join(' ');
          }
          return '';
        };
        return extractText(parsed).trim();
      } catch {
        return jsonContent.replace(/<[^>]*>/g, '').trim();
      }
    }

    const plainText = isJsonContent ? extractTextFromJson(content) : (typeof content === 'string' ? content.replace(/<[^>]*>/g, '') : '');
    const generatedExcerpt = excerpt?.trim() || (plainText ? plainText.slice(0, 150) + '...' : '');
    
    const baseSlug = slugify(title.toLowerCase().trim() || 'taslak', {
      locale: 'tr',
      lower: true,
      strict: true,
      remove: /[*+~.()'"!:@]/g
    });
    const uniqueSlug = `${baseSlug || 'makale'}-${Date.now().toString().slice(-4)}`;

    // Process cover image: Upload Base64/Data URLs to Cloudflare R2 if needed
    let safeCoverImage: string | null = null;
    if (coverImage && typeof coverImage === 'string') {
      if (coverImage.startsWith('http://') || coverImage.startsWith('https://')) {
        safeCoverImage = coverImage;
      } else if (coverImage.startsWith('data:image/')) {
        try {
          const mimeTypeMatch = coverImage.match(/^data:(image\/[a-zA-Z+]+);base64,/);
          const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/png';
          const ext = mimeType.split('/')[1] || 'png';
          const base64Data = coverImage.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
          const buffer = Buffer.from(base64Data, 'base64');
          const fileName = `cover_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

          const { publicVideoUrl } = await uploadBufferToR2(buffer, fileName, mimeType, 'article');
          if (publicVideoUrl) {
            safeCoverImage = publicVideoUrl;
          }
        } catch (imgErr) {
          console.error('[Article POST Cover Image Upload Error]:', imgErr);
        }
      }
    }


    let articleResult;

    if (id) {
      const { data: existingArt } = await supabaseAdmin
        .from('articles')
        .select('*')
        .eq('id', id)
        .single();

      const isStaff = ['admin', 'editor'].includes(user.role);
      if (!existingArt || (existingArt.author_id !== userId && !isStaff)) {
        return NextResponse.json({ error: 'Bu makaleyi düzenleme yetkiniz yok.' }, { status: 403 });
      }

      const { data, error } = await supabaseAdmin
        .from('articles')
        .update({
          title,
          content,
          summary: generatedExcerpt,
          cover_image_url: safeCoverImage,
          status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('[Article POST Update] Hata:', error);
        return NextResponse.json({ error: error.message || 'Makale güncellenemedi.' }, { status: 500 });
      }

      // Düzenleme sırasında kaldırılan R2 medya dosyalarını Cloudflare'den temizle
      deleteRemovedR2Media(existingArt, {
        cover_image_url: safeCoverImage,
        content,
        summary: generatedExcerpt
      }).catch((err) => {
        console.warn('[Article Update] Removed R2 media delete warning:', err);
      });

      articleResult = data;
    } else {
      const { data, error } = await supabaseAdmin
        .from('articles')
        .insert({
          title,
          slug: uniqueSlug,
          content,
          summary: generatedExcerpt,
          cover_image_url: safeCoverImage,
          author_id: userId,
          status,
        })
        .select()
        .single();

      if (error) {
        console.error('[Article POST Insert] Hata:', error);
        return NextResponse.json({ error: error.message || 'Makale oluşturulamadı.' }, { status: 500 });
      }
      articleResult = data;
    }

    // Save topics & tags associations to article_topics table
    if (articleResult?.id) {
      try {
        const topicIdsToLink: number[] = [];

        // 1. Process Category (topicId)
        if (topicId) {
          const numTopicId = Number(topicId);
          if (!isNaN(numTopicId)) {
            topicIdsToLink.push(numTopicId);
          } else if (typeof topicId === 'string' && topicId.trim()) {
            const catObj = FIXED_ARTICLE_CATEGORIES.find((c) => c.id === topicId || c.slug === topicId);
            const catName = catObj ? catObj.name : topicId.trim();
            const catSlug = catObj ? catObj.slug : topicId.trim();

            // Safe query by slug or name without PostgREST special char syntax bugs
            const { data: existingCat } = await supabaseAdmin
              .from('topics')
              .select('id')
              .eq('slug', catSlug)
              .maybeSingle();

            if (existingCat?.id) {
              topicIdsToLink.push(existingCat.id);
            } else {
              const { data: newCat } = await supabaseAdmin
                .from('topics')
                .insert({ name: catName, slug: catSlug })
                .select('id')
                .single();
              if (newCat?.id) {
                topicIdsToLink.push(newCat.id);
              }
            }
          }
        }

        // 2. Process Tags
        if (Array.isArray(tags) && tags.length > 0) {
          const cleanTags = tags
            .slice(0, 10)
            .map((t: string) => t.replace(/^#/, '').trim())
            .filter(Boolean);

          for (const tagName of cleanTags) {
            const cleanName = tagName.toLowerCase();
            const slug = cleanName
              .replace(/ğ/g, 'g')
              .replace(/ü/g, 'u')
              .replace(/ş/g, 's')
              .replace(/ı/g, 'i')
              .replace(/ö/g, 'o')
              .replace(/ç/g, 'c')
              .replace(/[^a-z0-9]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '');

            const tagSlugToQuery = slug || cleanName;

            const { data: existingTag } = await supabaseAdmin
              .from('topics')
              .select('id')
              .eq('slug', tagSlugToQuery)
              .maybeSingle();

            if (existingTag?.id) {
              topicIdsToLink.push(existingTag.id);
            } else {
              const { data: newTag } = await supabaseAdmin
                .from('topics')
                .insert({
                  name: tagName, // preserve tag display casing (e.g. React, Nextjs)
                  slug: tagSlugToQuery || `tag-${Date.now()}`
                })
                .select('id')
                .single();

              if (newTag?.id) {
                topicIdsToLink.push(newTag.id);
              }
            }
          }
        }

        const uniqueTopicIds = Array.from(new Set(topicIdsToLink));

        await supabaseAdmin.from('article_topics').delete().eq('article_id', articleResult.id);

        if (uniqueTopicIds.length > 0) {
          const insertPayload = uniqueTopicIds.map((tid) => ({
            article_id: articleResult.id,
            topic_id: tid,
          }));
          await supabaseAdmin.from('article_topics').insert(insertPayload);
        }
      } catch (topicErr) {
        console.error('[Article POST Topic & Tags Linking] Hata:', topicErr);
      }
    }

    return NextResponse.json({ success: true, article: articleResult });
  } catch (error) {
    console.error('[Article POST] Sunucu Hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Makale id gereklidir.' }, { status: 400 });
    }

    const { data: user } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    const userRole = user?.role ?? '';
    const isStaff = ['admin', 'editor'].includes(userRole);

    const { data: article } = await supabaseAdmin
      .from('articles')
      .select('*')
      .eq('id', id)
      .single();

    if (!article || (article.author_id !== userId && !isStaff)) {
      return NextResponse.json({ error: 'Bu makaleyi silme yetkiniz yok.' }, { status: 403 });
    }

    // Cloudflare R2 üzerindeki ilişkili görselleri / videoları (kapak ve içerik resimleri) otomatik temizle
    extractAndDeleteR2Media(article).catch((err) => {
      console.warn('[Article Delete] Cloudflare R2 medya temizleme uyarısı:', err);
    });

    // Delete linked child records first to prevent Foreign Key constraint violations
    await supabaseAdmin.from('article_topics').delete().eq('article_id', id);
    await supabaseAdmin.from('saved_articles').delete().eq('article_id', id);
    await supabaseAdmin.from('comments').delete().eq('article_id', id);
    await supabaseAdmin.from('user_likes').delete().eq('target_id', id);
    await supabaseAdmin.from('reports').delete().eq('content_id', id);


    const { error } = await supabaseAdmin
      .from('articles')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[Article DELETE Error]:', error);
      return NextResponse.json({ error: error.message || 'Makale silinemedi.' }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('[Article DELETE] Hata:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
