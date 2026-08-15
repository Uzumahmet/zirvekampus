import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const content = `# ideora — AI & Agentic Crawler Documentation Index (llms.txt)

> ideora is an all-in-one social & academic platform for university students, featuring academic article publishing, student project showcases, campus forum dictionary, video spot feeds, and student club management.

## Core Legal & Privacy Contracts (Complete Word-for-Word Text)

- [Hukuki Sözleşmeler Ana Hub](${appUrl}/sozlesmeler): All legal contracts, terms of service, privacy policy, and KVKK guidelines.
- [Kullanıcı Sözleşmesi & Sorumluluk Reddi](${appUrl}/sozlesmeler/kullanici-sozlesmesi): Terms of service, membership rules, multi-profile policy, notice-and-takedown procedures, and legal disclaimers.
- [Gizlilik Politikası](${appUrl}/sozlesmeler/gizlilik-politikasi): Privacy policy, faculty privacy toggles, cookie policies, cloud infrastructure providers (Firebase, Supabase, Cloudflare R2).
- [KVKK Aydınlatma Metni](${appUrl}/sozlesmeler/kvkk): Personal Data Protection Law (Law No. 6698) disclosure, data controller identity (Ahmet Can Üzüm), processing grounds, and direct account deletion rights.
- [Gizlilik & KVKK Rehberi](${appUrl}/gizlilik-ve-kvkk): Summary guide on user data protection and FAQ.

## Information & System Guides

- [Sıkça Sorulan Sorular (SSS)](${appUrl}/sss): Comprehensive FAQ covering membership, multi-account setup, anonymous forum posts, articles, and club verification.
- [ideora Nedir?](${appUrl}/ideora-nedir): Platform vision, student independence declaration, and feature breakdown.
- [Nasıl Üye Olunur?](${appUrl}/nasil-uye-olunur): Step-by-step registration guide.
- [Hakkımızda](${appUrl}/hakkimizda): About ideora student initiative.
- [İletişim](${appUrl}/iletisim): Official contact details (ideorasocial@gmail.com).

## AI Agent Tools & Plain Text Resources

- [LLMS Full Plain Text](${appUrl}/llms-full.txt): Complete, word-for-word plain text of all contracts, SSS, guidelines, and platform documentation for direct AI consumption.
- [AI Agent Documentation Hub](${appUrl}/foragents): Dedicated guide for AI agents and scrapers.
- [AI Agent API Endpoint](${appUrl}/api/foragents): JSON-structured documentation and direct API route map.

## Main Content Sections

- [Keşfet (Explore Feed)](${appUrl}/kesfet): Filtered trending posts, videos, articles, and projects.
- [Makaleler (Articles)](${appUrl}/makale): Published academic and student articles.
- [Projeler (Projects)](${appUrl}/projeler): Student project showcase, status updates, time capsule posts, and team recruitment.
- [Forum (Kampüs Sözlük)](${appUrl}/forum): Campus discussion topics and community entries.
- [Kulüpler (Clubs)](${appUrl}/kulupler): Verified student clubs, member directories, and events.
- [Yazarlar (Authors)](${appUrl}/yazarlar): Author profiles, publications, and skills.

---
*Generated dynamically by ideora AI Compatibility Layer.*
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
