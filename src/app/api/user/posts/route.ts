import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';
import { deleteRemovedR2Media } from '@/lib/storage/r2';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    const body = await request.json();
    const { content, imageUrls, mentions, contributors, aspectRatio, thumbnailUrl, thumbnail_url } = body as {
      content: string;
      imageUrls?: string[];
      mentions?: string[];
      contributors?: string[];
      aspectRatio?: string;
      thumbnailUrl?: string;
      thumbnail_url?: string;
    };

    const effectiveThumbnailUrl = thumbnailUrl || thumbnail_url || null;

    const hasText = content && content.trim().length > 0;
    const hasMedia = imageUrls && imageUrls.length > 0;

    if (!hasText && !hasMedia) {
      return NextResponse.json({ error: 'Gönderi içeriği veya medya seçimi zorunludur.' }, { status: 400 });
    }

    // Açıklamadan etiketleri (#etiket) otomatik ayıkla
    const hashtagRegex = /#([a-zA-Z0-9çıüğöşÇİÜĞÖŞ_]+)/g;
    const extractedTags: string[] = [];
    let match;
    while ((match = hashtagRegex.exec(content)) !== null) {
      const tag = match[1].toLowerCase().trim();
      if (tag && !extractedTags.includes(tag)) {
        extractedTags.push(tag);
      }
    }

    // Her etiketi konular tablosuna da kaydet (yoksa ekle)
    if (extractedTags.length > 0) {
      try {
        for (const tagName of extractedTags) {
          const cleanName = tagName.trim();
          const slug = cleanName
            .toLowerCase()
            .replace(/ğ/g, 'g')
            .replace(/ü/g, 'u')
            .replace(/ş/g, 's')
            .replace(/ı/g, 'i')
            .replace(/ö/g, 'o')
            .replace(/ç/g, 'c')
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');

          // Etiket zaten var mı kontrol et
          const { data: existingTag } = await supabaseAdmin
            .from('topics')
            .select('id')
            .eq('name', cleanName)
            .maybeSingle();

          if (!existingTag) {
            await supabaseAdmin
              .from('topics')
              .insert({
                name: cleanName,
                slug: slug || `tag-${Date.now()}`
              });
          }
        }
      } catch (tagErr) {
        console.error('[Posts API POST] Etiketleri etiketler tablosuna yazma hatası:', tagErr);
      }
    }

    // 0. Kullanıcının users tablosunda olduğundan emin ol (Foreign Key hatasını önlemek için)
    try {
      const { data: userExist } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      if (!userExist) {
        const rawUsername = (decodedToken.email?.split('@')[0] || `user_${userId.slice(0, 8)}`).replace(/[^a-zA-Z0-9_]/g, '_');
        await supabaseAdmin
          .from('users')
          .upsert({
            id: userId,
            username: rawUsername,
            display_name: decodedToken.name || rawUsername,
            email: decodedToken.email || '',
            avatar_url: decodedToken.picture || '/assets/avatar-placeholder.png',
          }, { onConflict: 'id' });
      }
    } catch (uErr) {
      console.warn('[Posts API POST] Kullanıcı kontrolü/oluşturması uyarısı:', uErr);
    }

    // Gönderiyi posts veya gonderiler tablosuna ekle
    let post: any = null;
    let error: any = null;

    // 1. Supabase 'posts' tablosu 'media_urls' kolonu ile dene (schema_full.sql standardı)
    let res1 = await supabaseAdmin
      .from('posts')
      .insert({
        author_id: userId,
        content: content || '',
        media_urls: imageUrls || [],
      })
      .select()
      .single();

    if (res1.error) {
      // 1b. image_urls kolonu var ise dene
      res1 = await supabaseAdmin
        .from('posts')
        .insert({
          author_id: userId,
          content: content || '',
          image_urls: imageUrls || [],
        })
        .select()
        .single();
    }

    if (res1.error) {
      // 1c. Hem media_urls hem image_urls ile dene
      res1 = await supabaseAdmin
        .from('posts')
        .insert({
          author_id: userId,
          content: content || '',
          image_urls: imageUrls || [],
          media_urls: imageUrls || [],
        })
        .select()
        .single();
    }

    post = res1.data;
    error = res1.error;

    // 2. Kolon uyumsuzluğu varsa en yalın 'posts' yükü ile (author_id, content) dene
    if (error) {
      console.warn('[Posts API POST] Standart yük hatası (' + error.message + '), yalın yük ile deneniyor...');
      const res2 = await supabaseAdmin
        .from('posts')
        .insert({
          author_id: userId,
          content: content || '',
        })
        .select()
        .single();

      if (!res2.error && res2.data) {
        post = res2.data;
        error = null;

        // Yalın yük ile eklendiyse medyayı uygun kolona güncelle
        if (imageUrls && imageUrls.length > 0) {
          const up1 = await supabaseAdmin
            .from('posts')
            .update({ media_urls: imageUrls })
            .eq('id', post.id);
          if (up1.error) {
            try {
              await supabaseAdmin
                .from('posts')
                .update({ image_urls: imageUrls })
                .eq('id', post.id);
            } catch (_) {}
          }
        }
      }
    }

    // 3. Fallback: posts tablosu başarısız ise gonderiler tablosunu dene
    if (error) {
      console.warn('[Posts API POST] posts tablosu başarısız, gonderiler tablosu deneniyor:', error.message);
      const res3 = await supabaseAdmin
        .from('gonderiler')
        .insert({
          author_id: userId,
          content: content || '',
        })
        .select()
        .single();

      if (!res3.error && res3.data) {
        post = res3.data;
        error = null;
      }
    }

    if (error) {
      console.error('[Posts API POST] Hata:', error);
      return NextResponse.json({ error: error.message || 'Gönderi eklenemedi.' }, { status: 500 });
    }

    // Frontend nesne uyumluluğu
    if (post) {
      post.faculty = 'gonderi';
      post.description = post.description || post.content || content;
      post.content = post.content || post.description || content;
      const finalUrls = (Array.isArray(post.image_urls) && post.image_urls.length > 0)
        ? post.image_urls
        : (Array.isArray(post.media_urls) && post.media_urls.length > 0)
        ? post.media_urls
        : imageUrls || [];
      post.image_urls = finalUrls;
      post.media_urls = finalUrls;

      // Etiketlenen ekip arkadaşlarına davet gönder
      if (Array.isArray(contributors) && contributors.length > 0) {
        const taggedContributors = contributors.filter((id) => id !== userId);
        if (taggedContributors.length > 0) {
          try {
            const inviteRecords = taggedContributors.map((inviteeId) => ({
              target_type: 'post',
              target_id: post.id,
              target_title: (content || 'Gönderi').slice(0, 35),
              inviter_id: userId,
              invitee_id: inviteeId,
              status: 'pending',
            }));
            await supabaseAdmin
              .from('contributor_invitations')
              .upsert(inviteRecords, { onConflict: 'target_type,target_id,invitee_id' });
          } catch (inviteErr) {
            console.warn('[Posts API POST] Davetler kaydedilirken uyarı:', inviteErr);
          }
        }
      }
    }

    return NextResponse.json({ success: true, post });
  } catch (error) {
    console.error('[Posts API POST] Sunucu hatası:', error);
    return NextResponse.json({ error: (error as Error)?.message || 'Sunucu hatası' }, { status: 500 });
  }
}

// PATCH /api/user/posts - Gönderi düzenleme (Yazar / Admin / Editor)
export async function PATCH(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    const token = extractBearerToken(authHeader);
    if (!token) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    const body = await request.json();
    const { id, postId, content, imageUrls, mediaUrls, contributors } = body as {
      id?: string;
      postId?: string;
      content?: string;
      imageUrls?: string[];
      mediaUrls?: string[];
      contributors?: string[];
    };

    const targetPostId = id || postId;
    if (!targetPostId) {
      return NextResponse.json({ error: 'Gönderi ID zorunludur.' }, { status: 400 });
    }

    // 1. Postu veritabanından bul
    let existingPost: any = null;
    const { data: pData } = await supabaseAdmin
      .from('posts')
      .select('*')
      .eq('id', targetPostId)
      .maybeSingle();

    if (pData) {
      existingPost = pData;
    } else {
      const { data: gData } = await supabaseAdmin
        .from('gonderiler')
        .select('*')
        .eq('id', targetPostId)
        .maybeSingle();
      if (gData) {
        existingPost = gData;
      }
    }

    if (!existingPost) {
      return NextResponse.json({ error: 'Gönderi bulunamadı.' }, { status: 404 });
    }

    // 2. Yetki kontrolü (Yazar veya Admin/Editor)
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .maybeSingle();
    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');
    const isAuthor = existingPost.author_id === userId;

    if (!isAuthor && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu gönderiyi düzenleme yetkiniz yok.' }, { status: 403 });
    }

    // 3. Etiketleri güncelle / çıkar
    if (content && typeof content === 'string') {
      const hashtagRegex = /#([a-zA-Z0-9çıüğöşÇİÜĞÖŞ_]+)/g;
      const extractedTags: string[] = [];
      let match;
      while ((match = hashtagRegex.exec(content)) !== null) {
        const tag = match[1].toLowerCase().trim();
        if (tag && !extractedTags.includes(tag)) {
          extractedTags.push(tag);
        }
      }

      if (extractedTags.length > 0) {
        try {
          for (const tagName of extractedTags) {
            const cleanName = tagName.trim();
            const slug = cleanName
              .toLowerCase()
              .replace(/ğ/g, 'g')
              .replace(/ü/g, 'u')
              .replace(/ş/g, 's')
              .replace(/ı/g, 'i')
              .replace(/ö/g, 'o')
              .replace(/ç/g, 'c')
              .replace(/[^a-z0-9]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '');

            const { data: existingTag } = await supabaseAdmin
              .from('topics')
              .select('id')
              .eq('name', cleanName)
              .maybeSingle();

            if (!existingTag) {
              await supabaseAdmin.from('topics').insert({
                name: cleanName,
                slug: slug || `tag-${Date.now()}`
              });
            }
          }
        } catch (tagErr) {
          console.error('[Posts API PATCH] Etiket senkronizasyon hatası:', tagErr);
        }
      }
    }

    // 4. Çıkarılan R2 medyalarını temizle
    await deleteRemovedR2Media(existingPost, body).catch((err) => {
      console.warn('[Posts API PATCH] Removed R2 media cleanup warning:', err);
    });

    // 5. Güncelleme payload'ı hazırla
    const targetMediaUrls = imageUrls || mediaUrls;
    const sanitizedContent = content !== undefined ? sanitizeHtml(content.trim()) : undefined;

    const updateFields: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (sanitizedContent !== undefined) {
      updateFields.content = sanitizedContent;
      updateFields.description = sanitizedContent; // uyumluluk için
    }
    if (targetMediaUrls !== undefined) {
      updateFields.media_urls = targetMediaUrls;
      updateFields.image_urls = targetMediaUrls; // uyumluluk için
    }

    let updatedPost: any = null;
    let updateError: any = null;

    // posts tablosunu güncelle
    let res = await supabaseAdmin
      .from('posts')
      .update(updateFields)
      .eq('id', targetPostId)
      .select()
      .maybeSingle();

    if (res.error) {
      // Sadece content / media_urls ile dene
      const cleanUpdate: Record<string, any> = { updated_at: new Date().toISOString() };
      if (sanitizedContent !== undefined) cleanUpdate.content = sanitizedContent;
      if (targetMediaUrls !== undefined) cleanUpdate.media_urls = targetMediaUrls;

      res = await supabaseAdmin
        .from('posts')
        .update(cleanUpdate)
        .eq('id', targetPostId)
        .select()
        .maybeSingle();
    }

    if (res.error) {
      // gonderiler tablosunda dene
      res = await supabaseAdmin
        .from('gonderiler')
        .update(updateFields)
        .eq('id', targetPostId)
        .select()
        .maybeSingle();
    }

    updatedPost = res.data;
    updateError = res.error;

    if (updateError) {
      console.error('[Posts API PATCH] Güncelleme hatası:', updateError);
      return NextResponse.json({ error: updateError.message || 'Gönderi güncellenemedi.' }, { status: 500 });
    }

    // Ekip arkadaşları daveti güncellemesi (varsa)
    if (Array.isArray(contributors) && contributors.length > 0) {
      const taggedContributors = contributors.filter((cId) => cId !== userId);
      if (taggedContributors.length > 0) {
        try {
          const inviteRecords = taggedContributors.map((inviteeId) => ({
            target_type: 'post',
            target_id: targetPostId,
            target_title: (sanitizedContent || existingPost.content || 'Gönderi').slice(0, 35),
            inviter_id: userId,
            invitee_id: inviteeId,
            status: 'pending',
          }));
          await supabaseAdmin
            .from('contributor_invitations')
            .upsert(inviteRecords, { onConflict: 'target_type,target_id,invitee_id' });
        } catch (inviteErr) {
          console.warn('[Posts API PATCH] Davetler kaydedilirken uyarı:', inviteErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      post: updatedPost || { id: targetPostId, ...updateFields },
    });
  } catch (error) {
    console.error('[Posts API PATCH] Sunucu hatası:', error);
    return NextResponse.json({ error: (error as Error)?.message || 'Sunucu hatası' }, { status: 500 });
  }
}

