import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '15', 10);

    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await verifyFirebaseToken(token);
    const userId = decodedToken.uid;

    // 0. Otomatik Temizlik (30 Günden Eski Bildirimleri Sil & 7 Günü Dolan Davetleri Expire Yap)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // 7 günü geçen davetlerin durumunu expired yap
    await supabaseAdmin
      .from('contributor_invitations')
      .update({ status: 'expired' })
      .eq('status', 'pending')
      .lt('created_at', sevenDaysAgo);

    interface NotificationItem {
      id: string;
      type: string;
      user?: unknown;
      message?: string;
      created_at: string | unknown;
      link?: string;
      requestId?: string;
      projectId?: string;
      projectTitle?: string;
      invitationId?: string;
      status?: string;
      targetType?: string;
      targetId?: string;
    }

    const notificationsList: NotificationItem[] = [];

    // Katkıda Bulunan Davetlerini Çek (Hem gelen hem giden)
    const { data: incomingInvites } = await supabaseAdmin
      .from('contributor_invitations')
      .select('*, inviter:users!contributor_invitations_inviter_id_fkey(username, display_name, avatar_url)')
      .eq('invitee_id', userId)
      .gt('created_at', thirtyDaysAgo)
      .order('created_at', { ascending: false });

    if (incomingInvites) {
      incomingInvites.forEach((inv: any) => {
        const itemType = inv.status === 'expired' ? 'contributor_invitation_expired' : 'contributor_invitation';
        const targetName = inv.target_type === 'project' ? 'projesine' : 'gönderisine';
        let msg = `sizi "${inv.target_title || 'bir içerik'}" ${targetName} katkıda bulunan olarak davet etti.`;
        if (inv.status === 'expired') {
          msg = `"${inv.target_title || 'içerik'}" ${targetName} gönderilen davet 7 gün yanıtlanmadığı için zaman aşımına uğradı.`;
        }

        notificationsList.push({
          id: `contrib-invite-${inv.id}`,
          type: itemType,
          invitationId: inv.id,
          targetType: inv.target_type,
          targetId: inv.target_id,
          status: inv.status,
          user: inv.inviter,
          message: msg,
          created_at: inv.created_at,
          link: inv.target_type === 'project' ? `/projeler/${inv.target_id}` : `/gonderi/${inv.target_id}`,
        });
      });
    }

    const { data: outgoingInvites } = await supabaseAdmin
      .from('contributor_invitations')
      .select('*, invitee:users!contributor_invitations_invitee_id_fkey(username, display_name, avatar_url)')
      .eq('inviter_id', userId)
      .gt('created_at', thirtyDaysAgo)
      .order('created_at', { ascending: false });

    if (outgoingInvites) {
      outgoingInvites.forEach((inv: any) => {
        const targetName = inv.target_type === 'project' ? 'projesine' : 'gönderisine';
        let msg = '';
        if (inv.status === 'pending') {
          msg = `"${inv.target_title || 'içerik'}" ${targetName} katkıda bulunan daveti gönderildi. (Yanıt bekleniyor)`;
        } else if (inv.status === 'accepted') {
          msg = `"${inv.target_title || 'içerik'}" ${targetName} davetinizi kabul etti! 🎉`;
        } else if (inv.status === 'declined') {
          msg = `"${inv.target_title || 'içerik'}" ${targetName} davetinizi reddetti.`;
        } else if (inv.status === 'expired') {
          msg = `"${inv.target_title || 'içerik'}" ${targetName} gönderilen davet 7 gün dolduğu için zaman aşımına uğradı.`;
        }

        notificationsList.push({
          id: `contrib-invite-sent-${inv.id}`,
          type: 'contributor_invitation_sent',
          invitationId: inv.id,
          targetType: inv.target_type,
          targetId: inv.target_id,
          status: inv.status,
          user: inv.invitee,
          message: msg,
          created_at: inv.created_at,
          link: inv.target_type === 'project' ? `/projeler/${inv.target_id}` : `/gonderi/${inv.target_id}`,
        });
      });
    }

    // 1. Takipçileri çek (yazar_takip)
    const { data: followers } = await supabaseAdmin
      .from('user_follows')
      .select('follower_id, created_at, follower:users!user_follows_follower_id_fkey(username, display_name, avatar_url)')
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (followers) {
      followers.forEach((f: { follower_id: string; created_at: string; follower: unknown }) => {
        if (f.follower) {
          notificationsList.push({
            id: `follow-${f.follower_id}-${f.created_at}`,
            type: 'follow',
            user: f.follower,
            message: 'seni takip etmeye başladı.',
            created_at: f.created_at
          });
        }
      });
    }

    // 2. Profil beğenilerini çek (user_likes)
    const { data: likes } = await supabaseAdmin
      .from('user_likes')
      .select('user_id, created_at, liker:users!user_likes_user_id_fkey(username, display_name, avatar_url)')
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (likes) {
      likes.forEach((l: Record<string, unknown>) => {
        if (l.liker) {
          notificationsList.push({
            id: `like-${l.user_id}-${l.created_at}`,
            type: 'like',
            user: l.liker,
            message: 'profilini beğendi.',
            created_at: l.created_at
          });
        }
      });
    }

    // 2b. Gelen Proje Devir İstekleri
    const { data: handoverRequests } = await supabaseAdmin
      .from('project_handovers')
      .select('id, project_id, from_user_id, created_at, expires_at, project:projects(id, title), from_user:users!project_handovers_owner_id_fkey(username, display_name, avatar_url)')
      .eq('to_user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (handoverRequests) {
      const now = new Date();
      for (const hr of (handoverRequests as unknown) as { id: string; project_id: string; created_at: string; expires_at: string; project?: { title?: string }; from_user?: unknown }[]) {
        if (new Date(hr.expires_at) <= now) {
          await supabaseAdmin
            .from('project_handovers')
            .update({ status: 'expired' })
            .eq('id', hr.id);
        } else if (hr.from_user) {
          const projectTitle = hr.project?.title || 'bir proje';
          notificationsList.push({
            id: `project-handover-${hr.id}`,
            type: 'project_handover_request',
            requestId: hr.id,
            projectId: hr.project_id,
            projectTitle,
            user: hr.from_user,
            message: `sana "${projectTitle}" projesinin yöneticiliğini devretmek istiyor.`,
            created_at: hr.created_at,
            link: `/projeler/${hr.project_id}`
          });
        }
      }
    }

    // 3. Proje Beğenileri ve Yorumları
    const { data: myProjects } = await supabaseAdmin
      .from('projects')
      .select('id, title')
      .eq('author_id', userId);

    const myProjectIds = myProjects?.map(p => p.id) || [];

    if (myProjectIds.length > 0) {
      // Proje Beğenileri
      const { data: pLikes } = await supabaseAdmin
        .from('project_likes')
        .select('user_id, project_id, created_at, liker:users(username, display_name, avatar_url)')
        .in('project_id', myProjectIds)
        .order('created_at', { ascending: false })
        .limit(20);

      if (pLikes) {
        pLikes.forEach((pl: Record<string, unknown>) => {
          if (pl.liker && pl.user_id !== userId) {
            const project = myProjects?.find(p => p.id === pl.project_id);
            notificationsList.push({
              id: `project-like-${pl.user_id}-${pl.created_at}`,
              type: 'project_like',
              user: pl.liker,
              message: `"${project?.title || 'projenizi'}" beğendi.`,
              created_at: pl.created_at,
              link: `/projeler/${pl.project_id}`
            });
          }
        });
      }

      // Proje Yorumları
      const { data: pComments } = await supabaseAdmin
        .from('project_comments')
        .select('author_id, project_id, content, created_at, commenter:users(username, display_name, avatar_url)')
        .in('project_id', myProjectIds)
        .order('created_at', { ascending: false })
        .limit(20);

      if (pComments) {
        pComments.forEach((pc: { content?: string; commenter?: unknown; author_id?: string; project_id?: string; created_at?: string }) => {
          if (pc.commenter && pc.author_id !== userId) {
            const project = myProjects?.find(p => p.id === pc.project_id);
            notificationsList.push({
              id: `project-comment-${pc.author_id}-${pc.created_at}`,
              type: 'project_comment',
              user: pc.commenter,
              message: `"${project?.title || 'projenize'}" yorum yaptı: "${(pc.content || '').slice(0, 30)}..."`,
              created_at: pc.created_at,
              link: `/projeler/${pc.project_id}`
            });
          }
        });
      }
    }

    // 3b. Gönderi Beğenileri ve Yorumları
    const { data: myPosts } = await supabaseAdmin
      .from('posts')
      .select('id')
      .eq('author_id', userId);

    const myPostIds = myPosts?.map(p => p.id) || [];

    if (myPostIds.length > 0) {
      // Gönderi Beğenileri
      const { data: postLikes } = await supabaseAdmin
        .from('post_likes')
        .select('user_id, post_id, created_at, liker:users(username, display_name, avatar_url)')
        .in('post_id', myPostIds)
        .order('created_at', { ascending: false })
        .limit(20);

      if (postLikes) {
        postLikes.forEach((pl: Record<string, unknown>) => {
          if (pl.liker && pl.user_id !== userId) {
            notificationsList.push({
              id: `post-like-${pl.user_id}-${pl.created_at}`,
              type: 'project_like',
              user: pl.liker,
              message: 'gönderinizi beğendi.',
              created_at: pl.created_at,
              link: pl.post_id ? `/gonderi/${pl.post_id}` : '/'
            });
          }
        });
      }

      // Gönderi Yorumları
      const { data: postComments } = await supabaseAdmin
        .from('post_comments')
        .select('author_id, post_id, content, created_at, commenter:users(username, display_name, avatar_url)')
        .in('post_id', myPostIds)
        .order('created_at', { ascending: false })
        .limit(20);

      if (postComments) {
        postComments.forEach((pc: { content?: string; commenter?: unknown; author_id?: string; post_id?: string; created_at?: string }) => {
          if (pc.commenter && pc.author_id !== userId) {
            notificationsList.push({
              id: `post-comment-${pc.author_id}-${pc.created_at}`,
              type: 'project_comment',
              user: pc.commenter,
              message: `gönderinize yorum yaptı: "${(pc.content || '').slice(0, 30)}..."`,
              created_at: pc.created_at,
              link: pc.post_id ? `/gonderi/${pc.post_id}` : '/'
            });
          }
        });
      }
    }

    // 4. Makale Kaydetmeleri
    const { data: myArticles } = await supabaseAdmin
      .from('articles')
      .select('id, title, slug')
      .eq('author_id', userId);

    const myArticleIds = myArticles?.map(a => a.id) || [];

    if (myArticleIds.length > 0) {
      const { data: aSaves } = await supabaseAdmin
        .from('saved_articles')
        .select('user_id, article_id, created_at, saver:users(username, display_name, avatar_url)')
        .in('article_id', myArticleIds)
        .order('created_at', { ascending: false })
        .limit(20);

      if (aSaves) {
        aSaves.forEach((asv: Record<string, unknown>) => {
          if (asv.saver && asv.user_id !== userId) {
            const article = myArticles?.find(a => a.id === asv.article_id);
            notificationsList.push({
              id: `article-save-${asv.user_id}-${asv.created_at}`,
              type: 'article_save',
              user: asv.saver,
              message: `"${article?.title || 'makalenizi'}" kaydetti.`,
              created_at: asv.created_at,
              link: `/makale/${article?.slug}`
            });
          }
        });
      }
    }

    // 5. Bahsetmeler (Mentions)
    const { data: currentUser } = await supabaseAdmin
      .from('users')
      .select('username')
      .eq('id', userId)
      .single();

    const myUsername = currentUser?.username;

    if (myUsername) {
      const mentionPattern = `%@${myUsername}%`;

      // Proje yorumlarındaki bahsetmeler
      const { data: commentMentions } = await supabaseAdmin
        .from('project_comments')
        .select('author_id, project_id, content, created_at, commenter:users(username, display_name, avatar_url)')
        .neq('author_id', userId)
        .ilike('content', mentionPattern)
        .order('created_at', { ascending: false })
        .limit(10);

      if (commentMentions) {
        commentMentions.forEach((m: { content?: string; commenter?: unknown; author_id?: string; project_id?: string; created_at?: string }) => {
          if (m.commenter) {
            notificationsList.push({
              id: `mention-comment-${m.author_id}-${m.created_at}`,
              type: 'mention',
              user: m.commenter,
              message: `bir yorumda senden bahsetti: "${(m.content || '').slice(0, 30)}..."`,
              created_at: m.created_at,
              link: `/projeler/${m.project_id}`
            });
          }
        });
      }

      // Forum entrylerindeki bahsetmeler
      const { data: entryMentions } = await supabaseAdmin
        .from('forum_entries')
        .select('author_id, topic_id, content, created_at, author:users(username, display_name, avatar_url), topic:forum_threads(slug)')
        .neq('author_id', userId)
        .ilike('content', mentionPattern)
        .order('created_at', { ascending: false })
        .limit(10);

      if (entryMentions) {
        entryMentions.forEach((em: any) => {
          if (em.author) {
            const topicSlug = em.topic?.slug || em.topic_id;
            notificationsList.push({
              id: `mention-entry-${em.author_id}-${em.created_at}`,
              type: 'mention',
              user: em.author,
              message: `bir forum yazısında senden bahsetti: "${(em.content || '').slice(0, 30)}..."`,
              created_at: em.created_at,
              link: topicSlug ? `/forum/${topicSlug}` : '/forum'
            });
          }
        });
      }
    }

    // 6. Takip Edilenlerin Yeni Gönderileri (Son 48 saat)
    const { data: followingList } = await supabaseAdmin
      .from('user_follows')
      .select('author_id')
      .eq('follower_id', userId);

    const followedUserIds = followingList?.map(f => f.author_id) || [];

    if (followedUserIds.length > 0) {
      const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
      // Projeleri çek (Gönderiler hariç)
      const { data: newProjects } = await supabaseAdmin
        .from('projects')
        .select('id, title, created_at, author:users!projects_author_id_fkey(username, display_name, avatar_url)')
        .in('author_id', followedUserIds)
        .gt('created_at', twoDaysAgo)
        .not('fakulte', 'eq', 'gonderi')
        .order('created_at', { ascending: false })
        .limit(15);

      // Gönderileri çek
      const { data: newPosts } = await supabaseAdmin
        .from('posts')
        .select('id, created_at, author:users!posts_author_id_fkey(username, display_name, avatar_url)')
        .in('author_id', followedUserIds)
        .gt('created_at', twoDaysAgo)
        .order('created_at', { ascending: false })
        .limit(15);

      if (newProjects) {
        newProjects.forEach((p: Record<string, unknown>) => {
          if (p.author) {
            notificationsList.push({
              id: `newproject-${p.id}-${p.created_at}`,
              type: 'new_post',
              user: p.author,
              message: `yeni bir proje yayınladı: "${p.title}"`,
              created_at: p.created_at,
              link: `/projeler/${p.id}`
            });
          }
        });
      }

      if (newPosts) {
        newPosts.forEach((p: Record<string, unknown>) => {
          if (p.author) {
            const isRecruitment = p.faculty === 'proje_ilani';
            notificationsList.push({
              id: `newpost-${p.id}-${p.created_at}`,
              type: isRecruitment ? 'recruitment' : 'new_post',
              user: p.author,
              message: isRecruitment ? 'ekip arkadaşı arayış ilanı paylaştı 🚀' : 'yeni bir gönderi paylaştı.',
              created_at: p.created_at,
              link: p.id ? `/gonderi/${p.id}` : '/'
            });
          }
        });
      }
    }

    // 7. Genel Proje Ekip Arkadaşı İlanları (Son 7 gün içinde yayınlanan ilanlar)
    const { data: recruitmentPosts } = await supabaseAdmin
      .from('posts')
      .select('id, description, created_at, author:users!posts_author_id_fkey(username, display_name, avatar_url)')
      .eq('fakulte', 'proje_ilani')
      .gt('created_at', sevenDaysAgo)
      .neq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (recruitmentPosts) {
      recruitmentPosts.forEach((r: Record<string, unknown>) => {
        if (r.author) {
          notificationsList.push({
            id: `recruitment-${r.id}-${r.created_at}`,
            type: 'recruitment',
            user: r.author,
            message: 'yeni bir proje ekip arkadaşı arayış ilanı paylaştı 🚀',
            created_at: r.created_at,
            link: r.id ? `/gonderi/${r.id}` : '/'
          });
        }
      });
    }

    // 8. Genel Kulüp Etkinlikleri ve İlanları (Son 7 gün - Tüm kullanıcıların bildirim akışında)
    const { data: recentClubEvents } = await supabaseAdmin
      .from('club_events')
      .select('id, title, description, location, event_date, created_at, club:clubs(id, name, slug, logo_url)')
      .gt('created_at', sevenDaysAgo)
      .order('created_at', { ascending: false })
      .limit(10);

    if (recentClubEvents) {
      recentClubEvents.forEach((ev: Record<string, unknown>) => {
        const club = Array.isArray(ev.club) ? ev.club[0] : ev.club;
        if (club) {
          notificationsList.push({
            id: `club-event-${ev.id}-${ev.created_at}`,
            type: 'club_event',
            user: {
              username: `kulup/${club.slug}`,
              display_name: club.name,
              avatar_url: club.logo_url,
            },
            message: `yeni bir kulüp etkinliği yayınladı: "${ev.title}" 🎪`,
            created_at: ev.created_at,
            link: `/kulup/${club.slug}`,
          });
        }
      });
    }

    const { data: recentClubRecruitments } = await supabaseAdmin
      .from('club_recruitments')
      .select('id, title, description, created_at, club:clubs(id, name, slug, logo_url)')
      .gt('created_at', sevenDaysAgo)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(10);

    if (recentClubRecruitments) {
      recentClubRecruitments.forEach((rec: Record<string, unknown>) => {
        const club = Array.isArray(rec.club) ? rec.club[0] : rec.club;
        if (club) {
          notificationsList.push({
            id: `club-recruitment-${rec.id}-${rec.created_at}`,
            type: 'club_recruitment',
            user: {
              username: `kulup/${club.slug}`,
              display_name: club.name,
              avatar_url: club.logo_url,
            },
            message: `yeni bir kulüp ilan/başvuru duyurusu paylaştı: "${rec.title}" 📢`,
            created_at: rec.created_at,
            link: `/kulup/${club.slug}`,
          });
        }
      });
    }

    // Tarihe göre azalan sıralama (En yeni en üstte)
    notificationsList.sort((a, b) => new Date(String(b.created_at)).getTime() - new Date(String(a.created_at)).getTime());

    // 9. Kullanıcının bildirim okuma durumunu al
    const { data: readStatus } = await supabaseAdmin
      .from('notification_read_statuses')
      .select('last_read_at')
      .eq('user_id', userId)
      .maybeSingle();

    const lastReadAt = readStatus?.last_read_at ? new Date(readStatus.last_read_at) : new Date(0);

    let unreadCount = 0;
    const finalNotifications = notificationsList.map((item) => {
      const isRead = item.created_at ? new Date(String(item.created_at)) <= lastReadAt : false;
      if (!isRead) unreadCount++;
      return {
        ...item,
        is_read: isRead,
      };
    });

    const startIndex = (page - 1) * limit;
    const paginatedNotifications = finalNotifications.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < finalNotifications.length;

    return NextResponse.json({
      notifications: paginatedNotifications,
      total: finalNotifications.length,
      page,
      has_more: hasMore,
      unread_count: unreadCount,
      last_read_at: readStatus?.last_read_at || null,
    });
  } catch (error) {
    console.error('[Notifications API] Sunucu hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
