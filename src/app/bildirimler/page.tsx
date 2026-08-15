'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/app/providers';
import { useRouter } from 'next/navigation';
import { Bell, Heart, UserPlus, MessageSquare, Bookmark, Share2, Loader2, ArrowRight, ShieldCheck, Check, X, Clock, UserCheck, UserX } from 'lucide-react';
import { formatRelativeTime, cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';

export default function NotificationsPage() {
  const { firebaseUser, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [answeringHandoverId, setAnsweringHandoverId] = useState<string | null>(null);
  const [answeringInvitationId, setAnsweringInvitationId] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (pageNum: number, isInitial = false) => {
    if (!firebaseUser) return;
    if (isInitial) setLoading(true);
    else setLoadingMore(true);

    try {
      const token = firebaseUser.idToken;
      const res = await fetch(`/api/user/notifications?page=${pageNum}&limit=15`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const newItems = data.notifications || [];
        setHasMore(data.has_more ?? false);

        if (isInitial) {
          setNotifications(newItems);
          // Okundu olarak işaretle
          await fetch('/api/user/notifications/mark-read', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          }).catch((err) => console.error('Mark read error:', err));
        } else {
          setNotifications((prev) => [...prev, ...newItems]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/giris-yap');
      return;
    }

    if (firebaseUser) {
      fetchNotifications(1, true);
    }
  }, [firebaseUser, isAuthenticated, isLoading, router, fetchNotifications]);

  // Kaydırdıkça daha fazla yükle (Infinite Scroll)
  const handleScroll = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchNotifications(nextPage, false);
    }
  }, [loading, loadingMore, hasMore, page, fetchNotifications]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const handleHandoverResponse = async (projectId: string, requestId: string, action: 'accept' | 'reject') => {
    if (!firebaseUser) return;
    setAnsweringHandoverId(requestId);
    try {
      const res = await fetch(`/api/projects/${projectId}/handover`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ requestId, action }),
      });

      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.requestId !== requestId));
      } else {
        const data = await res.json();
        alert(data.error || 'İşlem gerçekleştirilemedi.');
      }
    } catch (err) {
      console.error(err);
      alert('Bağlantı hatası.');
    } finally {
      setAnsweringHandoverId(null);
    }
  };

  const handleInvitationResponse = async (invitationId: string, action: 'accept' | 'decline') => {
    if (!firebaseUser) return;
    setAnsweringInvitationId(invitationId);
    try {
      const res = await fetch(`/api/contributor-invitations/${invitationId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ action }),
      });

      if (res.ok) {
        const newStatus = action === 'accept' ? 'accepted' : 'declined';
        setNotifications((prev) =>
          prev.map((n) => (n.invitationId === invitationId ? { ...n, status: newStatus } : n))
        );
      } else {
        const data = await res.json();
        alert(data.error || 'İşlem gerçekleştirilemedi.');
      }
    } catch (err) {
      console.error(err);
      alert('Bağlantı hatası.');
    } finally {
      setAnsweringInvitationId(null);
    }
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-xs text-muted-foreground font-semibold">Bildirimler yükleniyor...</p>
      </div>
    );
  }

  // Bildirim Tipine Göre İkon ve Renk Seç
  const getNotificationConfig = (type: string, status?: string) => {
    switch (type) {
      case 'like':
      case 'project_like':
        return {
          icon: <Heart className="w-2.5 h-2.5 fill-current" />,
          colorClass: 'bg-red-500',
          textColor: 'text-red-500'
        };
      case 'follow':
        return {
          icon: <UserPlus className="w-2.5 h-2.5" />,
          colorClass: 'bg-blue-500',
          textColor: 'text-blue-500'
        };
      case 'project_comment':
        return {
          icon: <MessageSquare className="w-2.5 h-2.5" />,
          colorClass: 'bg-cyan-500',
          textColor: 'text-cyan-400'
        };
      case 'article_save':
        return {
          icon: <Bookmark className="w-2.5 h-2.5 fill-current" />,
          colorClass: 'bg-amber-500',
          textColor: 'text-amber-500'
        };
      case 'mention':
        return {
          icon: <Share2 className="w-2.5 h-2.5" />,
          colorClass: 'bg-purple-500',
          textColor: 'text-purple-400'
        };
      case 'new_post':
        return {
          icon: <Bell className="w-2.5 h-2.5" />,
          colorClass: 'bg-emerald-500',
          textColor: 'text-emerald-450'
        };
      case 'project_handover_request':
        return {
          icon: <ShieldCheck className="w-2.5 h-2.5" />,
          colorClass: 'bg-amber-500',
          textColor: 'text-amber-500'
        };
      case 'contributor_invitation':
        return {
          icon: status === 'accepted' ? <UserCheck className="w-2.5 h-2.5" /> : status === 'declined' ? <UserX className="w-2.5 h-2.5" /> : <UserPlus className="w-2.5 h-2.5" />,
          colorClass: status === 'accepted' ? 'bg-emerald-500' : status === 'declined' ? 'bg-red-500' : 'bg-brand-primary',
          textColor: 'text-brand-primary'
        };
      case 'contributor_invitation_sent':
        return {
          icon: status === 'accepted' ? <UserCheck className="w-2.5 h-2.5" /> : status === 'declined' ? <UserX className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />,
          colorClass: status === 'accepted' ? 'bg-emerald-500' : status === 'declined' ? 'bg-red-500' : 'bg-amber-500',
          textColor: 'text-amber-500'
        };
      case 'contributor_invitation_expired':
        return {
          icon: <Clock className="w-2.5 h-2.5" />,
          colorClass: 'bg-gray-500',
          textColor: 'text-gray-400'
        };
      default:
        return {
          icon: <Bell className="w-2.5 h-2.5" />,
          colorClass: 'bg-secondary',
          textColor: 'text-muted-foreground'
        };
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-10 space-y-6">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <div className="p-2 bg-brand-primary/10 border border-brand-primary/20 rounded-xl">
          <Bell className="w-5 h-5 text-brand-primary" />
        </div>
        <div>
          <h1 className="text-xl font-black text-foreground">Bildirimler</h1>
          <p className="text-[10px] text-muted-foreground mt-0.5">Etkileşimlerinizi ve davet durumlarını takip edin</p>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-2xl space-y-3">
          <Bell className="w-10 h-10 mx-auto opacity-25 text-muted-foreground" />
          <p className="font-semibold text-sm text-muted-foreground">Henüz yeni bir bildirim bulunmuyor.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const shownName = notification.user?.display_name ?? notification.user?.username ?? 'Bir öğrenci';
            const avatarUrl = notification.user?.avatar_url;
            const config = getNotificationConfig(notification.type, notification.status);
            const isUnread = !notification.is_read;

            return (
              <div
                key={notification.id}
                className={cn(
                  "flex items-center justify-between gap-3 p-4 rounded-2xl transition-all duration-300 relative",
                  isUnread
                    ? "bg-brand-primary/[0.05] border border-brand-primary/30 shadow-sm"
                    : "bg-card border border-border hover:border-border/80 hover:shadow-sm"
                )}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {/* Sol İkon / Avatar */}
                  <div className="relative flex-shrink-0">
                    <Link href={notification.user?.username ? `/${notification.user.username}` : '#'}>
                      {avatarUrl ? (
                        <Image
                          src={avatarUrl}
                          alt={shownName}
                          width={38}
                          height={38}
                          className="rounded-full border border-border object-cover"
                        />
                      ) : (
                        <div className="w-9.5 h-9.5 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs uppercase border border-border">
                          {shownName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </Link>

                    {/* Küçük Durum İkonu */}
                    <div className={`absolute -bottom-1 -right-1 p-1 rounded-full text-white border border-card flex items-center justify-center ${config.colorClass}`}>
                      {config.icon}
                    </div>
                  </div>

                  {/* Bildirim İçeriği */}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground leading-normal flex items-center gap-1.5 flex-wrap">
                      {notification.user?.username && (
                        <Link href={`/${notification.user.username}`} className="font-bold hover:text-brand-primary transition-colors mr-1">
                          @{notification.user.username}
                        </Link>
                      )}
                      <span className="text-muted-foreground">{notification.message}</span>
                    </p>
                    <span className="text-[9px] text-muted-foreground/60 mt-1 block">
                      {formatRelativeTime(notification.created_at)}
                    </span>
                  </div>
                </div>

                {/* Okunmadı İndikatörü */}
                {isUnread && (
                  <span className="w-2 h-2 rounded-full bg-brand-primary flex-shrink-0 animate-pulse" title="Okunmadı" />
                )}

                {/* Katkıda Bulunan Daveti Butonları (Gelen Davetler) */}
                {notification.type === 'contributor_invitation' && notification.status === 'pending' && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {notification.link && (
                      <Link
                        href={notification.link}
                        className="px-2.5 py-1.5 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground transition-all flex items-center gap-1"
                      >
                        İncele
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={answeringInvitationId === notification.invitationId}
                      onClick={() => handleInvitationResponse(notification.invitationId, 'accept')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1 shadow-sm"
                    >
                      {answeringInvitationId === notification.invitationId ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Kabul Et
                    </button>
                    <button
                      type="button"
                      disabled={answeringInvitationId === notification.invitationId}
                      onClick={() => handleInvitationResponse(notification.invitationId, 'decline')}
                      className="px-3 py-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reddet
                    </button>
                  </div>
                )}

                {/* Katkıda Bulunan Davet Durum Rozetleri */}
                {notification.type === 'contributor_invitation' && notification.status !== 'pending' && (
                  <div className="flex-shrink-0">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                      notification.status === 'accepted' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500" : "bg-red-500/10 border-red-500/30 text-red-500"
                    )}>
                      {notification.status === 'accepted' ? 'Kabul Edildi' : 'Reddedildi'}
                    </span>
                  </div>
                )}

                {/* Devir İsteği Kabul/Red Butonları */}
                {notification.type === 'project_handover_request' && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      disabled={answeringHandoverId === notification.requestId}
                      onClick={() => handleHandoverResponse(notification.projectId, notification.requestId, 'accept')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1 shadow-sm"
                    >
                      {answeringHandoverId === notification.requestId ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Kabul Et
                    </button>
                    <button
                      type="button"
                      disabled={answeringHandoverId === notification.requestId}
                      onClick={() => handleHandoverResponse(notification.projectId, notification.requestId, 'reject')}
                      className="px-3 py-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reddet
                    </button>
                  </div>
                )}

                {/* Tıklanabilir hedef yönlendirme butonu */}
                {notification.link && notification.type !== 'contributor_invitation' && (
                  <Link
                    href={notification.link}
                    className="p-2 rounded-xl border border-border/80 bg-secondary/30 hover:bg-secondary hover:text-brand-primary text-muted-foreground transition-all flex-shrink-0"
                    title="İçeriğe Git"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })}

          {/* Infinite Scroll Yükleme Göstergesi */}
          {loadingMore && (
            <div className="py-4 text-center flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
              <span>Daha fazla bildirim yükleniyor...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
