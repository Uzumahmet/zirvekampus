import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/server';
import HakkimizdaClient, { HakkimizdaStats, YazarSummary } from './hakkimizda-client';

export const metadata: Metadata = {
  title: 'Hakkımızda | ideora — Bağımsız Öğrenci Platformu',
  description:
    'ideora, üniversite öğrencilerinin bağımsız sosyal akış, kulüp yönetimi, makale yayınlama ve kampüs sözlüğü platformudur. Vizyonumuz, canlı verilerimiz ve öne çıkan yazarlarımız.',
  openGraph: {
    title: 'Hakkımızda | ideora — Bağımsız Öğrenci Platformu',
    description:
      'ideora, üniversite öğrencilerinin bağımsız sosyal akış, kulüp yönetimi, makale yayınlama ve kampüs sözlüğü platformudur.',
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr'}/hakkimizda`,
    siteName: 'ideora',
    locale: 'tr_TR',
    type: 'website',
  },
};

export const revalidate = 60; // 1 dakikada bir ISR ile Supabase veritabanından canlı yenile

async function getHakkimizdaData(): Promise<{ stats: HakkimizdaStats; yazarlar: YazarSummary[] }> {
  try {
    const [
      usersResult,
      writersResult,
      articlesResult,
      forumResult,
      clubsResult,
      projectsResult,
      kullanicilarResult
    ] = await Promise.all([
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }).in('role', ['author', 'yazar', 'editor', 'admin']),
      supabaseAdmin.from('articles').select('*', { count: 'exact', head: true }).eq('status', 'published'),
      supabaseAdmin.from('forum_entries').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('clubs').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('projects').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('users').select('id, username, display_name, avatar_url, bio, faculty, department, role, show_as_writer, created_at').order('created_at', { ascending: false }).limit(16)
    ]);

    const stats: HakkimizdaStats = {
      totalUsers: usersResult.count ?? 0,
      totalWriters: writersResult.count ?? 0,
      totalArticles: articlesResult.count ?? 0,
      totalForumEntries: forumResult.count ?? 0,
      totalClubsAndProjects: (clubsResult.count ?? 0) + (projectsResult.count ?? 0),
    };

    const kullanicilar = kullanicilarResult.data ?? [];

    // Öne çıkan yazarları makale ve gönderi sayıları ile zenginleştir
    const yazarlar = await Promise.all(
      kullanicilar.map(async (k) => {
        const [makaleRes, gonderiRes] = await Promise.all([
          supabaseAdmin.from('articles').select('id', { count: 'exact' }).eq('author_id', k.id).eq('status', 'published'),
          supabaseAdmin.from('posts').select('id', { count: 'exact' }).eq('author_id', k.id),
        ]);

        return {
          id: k.id,
          username: k.username,
          display_name: k.display_name,
          avatar_url: k.avatar_url,
          bio: k.bio,
          faculty: k.faculty,
          department: k.department,
          role: k.role,
          makale_sayisi: makaleRes.count ?? 0,
          gonderi_sayisi: gonderiRes.count ?? 0,
        } as YazarSummary;
      })
    );

    // En aktif veya içerik üreten yazarları öne çıkar (makale ve gönderi sayısına göre sırala)
    yazarlar.sort((a, b) => (b.makale_sayisi + b.gonderi_sayisi) - (a.makale_sayisi + a.gonderi_sayisi));

    return {
      stats,
      yazarlar: yazarlar.slice(0, 8),
    };
  } catch (error) {
    console.error('Hakkımızda verileri çekilirken hata oluştu:', error);
    return {
      stats: {
        totalUsers: 0,
        totalWriters: 0,
        totalArticles: 0,
        totalForumEntries: 0,
        totalClubsAndProjects: 0,
      },
      yazarlar: [],
    };
  }
}

export default async function HakkimizdaPage() {
  const { stats, yazarlar } = await getHakkimizdaData();

  return <HakkimizdaClient stats={stats} yazarlar={yazarlar} />;
}
