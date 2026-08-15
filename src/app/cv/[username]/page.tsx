import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import CVPageClient from './cv-page-client';
import type { Kullanici } from '@/types';

interface Props {
  params: { username: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data: kullanici } = await supabaseAdmin
    .from('users')
    .select('display_name, username, bio, avatar_url')
    .eq('username', params.username)
    .single();

  if (!kullanici) {
    return { title: 'CV Bulunamadı | ideora' };
  }

  const displayName = kullanici.display_name ?? kullanici.username;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr';

  return {
    title: `${displayName} — CV & Özgeçmiş | ideora`,
    description:
      kullanici.bio ??
      `${displayName} kullanıcısının ideora platformundaki özgeçmiş ve CV sayfası.`,
    openGraph: {
      title: `${displayName} — Özgeçmiş | ideora`,
      description: kullanici.bio ?? `${displayName} özgeçmiş sayfası.`,
      images: kullanici.avatar_url ? [{ url: kullanici.avatar_url }] : [],
      url: `${appUrl}/cv/${kullanici.username}`,
      type: 'profile',
    },
    twitter: {
      card: 'summary',
      title: `${displayName} — Özgeçmiş | ideora`,
      description: kullanici.bio ?? `${displayName} özgeçmiş sayfası.`,
      images: kullanici.avatar_url ? [kullanici.avatar_url] : [],
    },
    alternates: {
      canonical: `${appUrl}/cv/${kullanici.username}`,
    },
  };
}

export default async function CVPage({ params }: Props) {
  const { data: kullanici } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('username', params.username)
    .single();

  if (!kullanici) {
    notFound();
  }

  return <CVPageClient user={kullanici as Kullanici} />;
}
