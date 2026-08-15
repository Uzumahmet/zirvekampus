'use client';

import { useState, useTransition, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Heart, Users, BookOpen, TrendingUp, Eye, UserPlus, UserMinus, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/providers';
import type { YazarProfile } from '@/types';

interface YazarKartProps {
  yazar: YazarProfile;
  index: number;
  baslangicTakip?: boolean;
  hideRoleBadge?: boolean;
}

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.07, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function YazarKart({ yazar, index, baslangicTakip = false, hideRoleBadge = false }: YazarKartProps) {
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const [isFollowing, setIsFollowing] = useState(baslangicTakip);
  const [isPending, startTransition] = useTransition();

  const isOwnProfile = dbUser?.id === yazar.id;

  // baslangicTakip prop'u değiştikçe state'i güncelle
  useEffect(() => {
    setIsFollowing(baslangicTakip);
  }, [baslangicTakip]);

  async function handleFollow() {
    if (!isAuthenticated || !firebaseUser) return;
    startTransition(async () => {
      try {
        const idToken = firebaseUser.idToken;
        const res = await fetch('/api/author/follow', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ yazarId: yazar.id }),
        });
        if (res.ok) {
          const json = await res.json();
          setIsFollowing(json.followed);
        }
      } catch {}
    });
  }

  const displayName = yazar.display_name ?? yazar.username;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      custom={index}
      className="group relative bg-card border border-border rounded-2xl p-6 hover:border-brand-primary/40 hover:shadow-card-hover transition-all duration-400 overflow-hidden flex flex-col justify-between"
    >
      {/* Arka plan dekor */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/3 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      <div>
        {/* Üst: Avatar + İsim */}
        <div className="flex items-start justify-between mb-4">
          <Link href={`/${yazar.username}`} className="flex items-center gap-3 group/link">
            {yazar.avatar_url ? (
              <Image
                src={yazar.avatar_url}
                alt={displayName}
                width={52}
                height={52}
                className="rounded-full border-2 border-border group-hover/link:border-brand-primary transition-colors duration-300 flex-shrink-0"
              />
            ) : (
              <div className="w-13 h-13 rounded-full bg-gradient-to-br from-brand-primary/30 to-red-900/30 flex items-center justify-center border-2 border-border group-hover/link:border-brand-primary transition-colors duration-300 flex-shrink-0">
                <span className="font-bold text-base text-brand-primary">{initials}</span>
              </div>
            )}
            <div>
              <p className="font-semibold text-foreground group-hover/link:text-brand-primary transition-colors leading-tight truncate max-w-[120px]">
                {displayName}
              </p>
              <p className="text-xs text-muted-foreground truncate max-w-[120px]">@{yazar.username}</p>
              {!hideRoleBadge && yazar.role === 'editor' && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-accent/15 text-brand-accent border border-brand-accent/30">
                  Editör
                </span>
              )}
              {!hideRoleBadge && yazar.role === 'admin' && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
                  Admin
                </span>
              )}
              {!hideRoleBadge && yazar.role === 'author' && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Yazar
                </span>
              )}
              {yazar.faculty && (
                <span className="block mt-1 text-[10px] text-muted-foreground font-medium truncate max-w-[130px]" title={yazar.faculty}>
                  🏫 {yazar.faculty}
                </span>
              )}
            </div>
          </Link>

          {/* Takip butonu */}
          {isAuthenticated && !isOwnProfile && (
            <button
              onClick={handleFollow}
              disabled={isPending}
              aria-label={isFollowing ? 'Takibi bırak' : 'Takip et'}
              className={cn(
                'flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200',
                isPending && 'opacity-50 cursor-wait',
                isFollowing
                  ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/30 hover:bg-brand-primary hover:text-white'
                  : 'bg-secondary text-muted-foreground border border-border hover:bg-brand-primary hover:text-white hover:border-brand-primary'
              )}
            >
              {isFollowing ? (
                <><UserMinus className="w-3 h-3" /> Takipte</>
              ) : (
                <><UserPlus className="w-3 h-3" /> Takip</>
              )}
            </button>
          )}
        </div>

        {/* Biyografi */}
        {yazar.bio && (
          <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-2">
            {yazar.bio}
          </p>
        )}
      </div>

      <div>
        {/* İstatistikler (4 Sütun) */}
        <div className="grid grid-cols-4 gap-1.5 mb-4">
          <div className="flex flex-col items-center justify-center gap-0.5 p-2 rounded-xl bg-secondary/50 text-center">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400 mb-0.5" />
            <span className="font-bold text-xs">{yazar.gonderi_sayisi ?? 0}</span>
            <span className="text-[9px] text-muted-foreground truncate w-full">Gönderi</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 p-2 rounded-xl bg-secondary/50 text-center">
            <BookOpen className="w-3.5 h-3.5 text-brand-primary mb-0.5" />
            <span className="font-bold text-xs">{yazar.makale_sayisi ?? 0}</span>
            <span className="text-[9px] text-muted-foreground truncate w-full">Makale</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 p-2 rounded-xl bg-secondary/50 text-center">
            <Users className="w-3.5 h-3.5 text-blue-400 mb-0.5" />
            <span className="font-bold text-xs">{yazar.takipci_sayisi ?? 0}</span>
            <span className="text-[9px] text-muted-foreground truncate w-full">Takipçi</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 p-2 rounded-xl bg-secondary/50 text-center">
            <Heart className="w-3.5 h-3.5 text-pink-400 mb-0.5" />
            <span className="font-bold text-xs">{yazar.begeni_sayisi ?? 0}</span>
            <span className="text-[9px] text-muted-foreground truncate w-full">Beğeni</span>
          </div>
        </div>
      </div>

      {/* Toplam Okuma */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
        <Eye className="w-3.5 h-3.5" />
        <span>
          <span className="font-medium text-foreground">
            {(yazar.toplam_okuma ?? 0).toLocaleString('tr-TR')}
          </span>{' '}
          toplam okuma
        </span>
      </div>

      {/* Son Makale */}
      {yazar.son_makale && (
        <Link
          href={`/makale/${yazar.son_makale.slug}`}
          className="block p-3 rounded-xl border border-border/50 bg-background/50 hover:border-brand-primary/30 hover:bg-brand-primary/3 transition-all duration-200 group/article"
        >
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
            <TrendingUp className="w-3 h-3" />
            Son yazı
          </div>
          <p className="text-sm font-medium line-clamp-1 group-hover/article:text-brand-primary transition-colors">
            {yazar.son_makale.title}
          </p>
        </Link>
      )}
    </motion.div>
  );
}
