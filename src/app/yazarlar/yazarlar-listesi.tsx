'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2 } from 'lucide-react';
import YazarKart from '@/components/author/yazar-kart';
import type { YazarProfile } from '@/types';
import { useAuth } from '@/app/providers';

interface Props {
  yazarlar: YazarProfile[];
}

export default function YazarlarListesi({ yazarlar }: Props) {
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const [query, setQuery] = useState('');
  const [activeRole, setActiveRole] = useState<'tumu' | 'yazar' | 'editor' | 'kullanici'>('tumu');
  const [minPostCount, setMinPostCount] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'gonderi' | 'okuma' | 'takipci' | 'makale' | 'yeni'>('gonderi');
  
  const [myFollowingIds, setMyFollowingIds] = useState<string[]>([]);
  const [loadingFollows, setLoadingFollows] = useState(false);

  // Giriş yapmış kullanıcının kendi takip ettiği kişileri çek
  useEffect(() => {
    if (isAuthenticated && dbUser) {
      const fetchFollowings = async () => {
        setLoadingFollows(true);
        try {
          const headers: Record<string, string> = { Authorization: `Bearer ${firebaseUser?.idToken}` };
          const res = await fetch(`/api/user/connections?username=${dbUser.username}`, { headers });
          if (res.ok) {
            const data = await res.json();
            const ids = (data.following ?? []).map((u: { id: string }) => u.id);
            setMyFollowingIds(ids);
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingFollows(false);
        }
      };
      fetchFollowings();
    }
  }, [isAuthenticated, dbUser, firebaseUser]);

  const filteredAndSorted = useMemo(() => {
    let result = [...yazarlar];

    // 1. Rol Filtresi
    if ((activeRole as string) === 'author' || (activeRole as string) === 'yazar') {
      result = result.filter((y) => y.role === 'author' || (y as unknown as { show_as_writer?: boolean }).show_as_writer === true);
    } else if (activeRole === 'editor') {
      result = result.filter((y) => y.role === 'editor' || y.role === 'admin');
    } else if ((activeRole as string) === 'user' || (activeRole as string) === 'kullanici') {
      result = result.filter((y) => y.role === 'user' && !(y as unknown as { show_as_writer?: boolean }).show_as_writer);
    }

    // 2. Gönderi Sayısı Filtresi
    if (minPostCount > 0) {
      result = result.filter((y) => (y.gonderi_sayisi ?? 0) >= minPostCount);
    }

    // 3. Arama Filtresi
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      result = result.filter(
        (y) =>
          y.username.toLowerCase().includes(q) ||
          (y.display_name ?? '').toLowerCase().includes(q) ||
          (y.bio ?? '').toLowerCase().includes(q) ||
          (y.faculty ?? '').toLowerCase().includes(q)
      );
    }

    // 4. Sıralama
    result.sort((a, b) => {
      if (sortBy === 'gonderi') return (b.gonderi_sayisi ?? 0) - (a.gonderi_sayisi ?? 0);
      if (sortBy === 'okuma') return (b.toplam_okuma ?? 0) - (a.toplam_okuma ?? 0);
      if (sortBy === 'takipci') return (b.takipci_sayisi ?? 0) - (a.takipci_sayisi ?? 0);
      if (sortBy === 'makale') return (b.makale_sayisi ?? 0) - (a.makale_sayisi ?? 0);
      if (sortBy === 'yeni') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return 0;
    });

    return result;
  }, [yazarlar, activeRole, minPostCount, query, sortBy]);

  return (
    <>
      {/* Sekmeler (Rol Filtreleme) */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-6 border-b border-border pb-4">
        {[
          { id: 'tum', label: 'Tüm Kullanıcılar', count: yazarlar.length },
          { id: 'yazar', label: 'Yazarlar', count: yazarlar.filter(y => y.role === 'author' || (y as unknown as { show_as_writer?: boolean }).show_as_writer).length },
          { id: 'kullanici', label: 'Kullanıcılar', count: yazarlar.filter(y => y.role === 'user' && !(y as unknown as { show_as_writer?: boolean }).show_as_writer).length },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveRole(tab.id as 'tumu' | 'yazar' | 'kullanici')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeRole === tab.id
                ? 'bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all shadow-md'
                : 'bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <span>{tab.label}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
              activeRole === tab.id ? 'bg-white/20 text-white' : 'bg-background text-muted-foreground'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Arama & Filtreleme & Sıralama Barı */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-8 items-center bg-card p-4 rounded-2xl border border-border shadow-sm">
        {/* Arama İnputu */}
        <div className="relative md:col-span-6">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-muted-foreground" />
          </div>
          <input
            type="search"
            placeholder="İsim, kullanıcı adı veya fakülte ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-primary/40 text-xs transition-all"
          />
          {loadingFollows && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-primary" />
            </div>
          )}
        </div>

        {/* Gönderi Sayısına Göre Filtre */}
        <div className="md:col-span-3">
          <select
            value={minPostCount}
            onChange={(e) => setMinPostCount(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
          >
            <option value={0}>Gönderi Sayısı: Tümü</option>
            <option value={1}>En az 1 Gönderi</option>
            <option value={5}>En az 5 Gönderi</option>
            <option value={10}>En az 10 Gönderi</option>
            <option value={20}>En az 20 Gönderi</option>
          </select>
        </div>

        {/* Sıralama Seçeneği */}
        <div className="md:col-span-3">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'gonderi' | 'makale' | 'takipci' | 'yeni' | 'okuma')}
            className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/40 font-medium"
          >
            <option value="gonderi">Sırala: En Çok Gönderi</option>
            <option value="okuma">Sırala: En Çok Okunan</option>
            <option value="takipci">Sırala: En Çok Takip Edilen</option>
            <option value="makale">Sırala: En Çok Makale</option>
            <option value="yeni">Sırala: En Yeni Katılan</option>
          </select>
        </div>
      </div>

      {/* Sonuçlar Listesi */}
      {filteredAndSorted.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20 text-muted-foreground bg-card border border-border rounded-2xl"
        >
          <p className="text-lg font-medium">Eşleşen kullanıcı veya yazar bulunamadı</p>
          <p className="text-sm mt-1">Farklı bir arama terimi veya filtre seçeneği deneyin.</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAndSorted.map((yazar, index) => (
            <YazarKart
              key={yazar.id}
              yazar={yazar}
              index={index}
              baslangicTakip={myFollowingIds.includes(yazar.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
