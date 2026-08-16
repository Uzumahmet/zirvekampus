import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const data = {
    name: 'ideora Platform AI Compatibility API',
    description: 'Structured index and documentation endpoints for AI agents and web crawlers.',
    version: '1.0.0',
    app_url: appUrl,
    endpoints: {
      llms_index: `${appUrl}/llms.txt`,
      llms_full_text: `${appUrl}/llms-full.txt`,
      for_agents_page: `${appUrl}/foragents`,
      sitemap: `${appUrl}/sitemap.xml`,
      robots: `${appUrl}/robots.txt`,
    },
    contracts: {
      hub: `${appUrl}/sozlesmeler`,
      terms_of_service: `${appUrl}/sozlesmeler/kullanici-sozlesmesi`,
      privacy_policy: `${appUrl}/sozlesmeler/gizlilik-politikasi`,
      kvkk_disclosure: `${appUrl}/sozlesmeler/kvkk`,
      privacy_faq_summary: `${appUrl}/sozlesmeler/gizlilik-politikasi`,
      faq: `${appUrl}/sss`,
    },
    content_types: [
      { type: 'article', path: '/makale/[slug]', schema: 'Article' },
      { type: 'project', path: '/projeler/[id]', schema: 'SoftwareApplication', includes: ['status_updates', 'time_capsule'] },
      { type: 'post', path: '/gonderi/[id]', schema: 'SocialMediaPosting' },
      { type: 'profile', path: '/[username]', schema: 'ProfilePage/Person' },
      { type: 'forum_thread', path: '/forum/[topic-slug]', schema: 'DiscussionForumPosting' },
      { type: 'club', path: '/kulup/[slug]', schema: 'Organization' },
    ],
  };

  return NextResponse.json(data, {
    status: 200,
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
