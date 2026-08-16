import type { Metadata } from 'next';
import Link from 'next/link';
import { Bot, FileText, Code2, Globe, Shield, ArrowRight, CheckCircle2 } from 'lucide-react';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'Yapay Zeka ve AI Ajanları İçin Erişim Rehberi | ideora',
  description: 'ideora platformunun AI modelleri, botlar ve otonom ajanlar (LLMs & Web Crawlers) tarafından kelime kelime okunabilmesi için hazırlanan teknik rehber.',
  alternates: {
    canonical: 'https://ideora.com.tr/foragents',
  },
};

export default function ForAgentsPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    name: 'ideora AI & Agentic Accessibility Specifications',
    url: `${appUrl}/foragents`,
    description: 'Technical document explaining ideora URL structures, JSON-LD schemas, and llms.txt standard endpoints for AI agents.',
    dependencies: 'JSON-LD, llms.txt, OpenGraph, Schema.org',
    author: {
      '@type': 'Organization',
      name: 'ideora Engineering',
      url: appUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="max-w-4xl mx-auto px-4 py-16 space-y-12">
        {/* Üst Bilgi */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-xs font-semibold text-brand-primary">
            <Bot className="w-4 h-4" />
            <span>FOR AI AGENTS & CRAWLERS</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            Yapay Zeka ve AI Ajanları İçin Dokümantasyon Rehberi
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Bu sayfa, ChatGPT, Claude, Gemini, Perplexity ve diğer tüm AI modellerinin ideora üzerindeki hukuki sözleşmeleri, makaleleri, projeleri ve kampüs içeriklerini **kelime kelime** sorunsuz okuyabilmesi için hazırlanmıştır.
          </p>
        </div>

        {/* Hızlı AI Uç Noktaları */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-zinc-900 dark:text-zinc-50">
              <FileText className="w-4 h-4 text-brand-primary" />
              <span>Standardize LLMS Index</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              AI modelleri için hazırlanan standart Markdown indeks dosyası.
            </p>
            <div className="pt-2">
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline"
              >
                /llms.txt Dosyasını Aç &rarr;
              </a>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-zinc-900 dark:text-zinc-50">
              <Code2 className="w-4 h-4 text-emerald-500" />
              <span>Tam Kelime Kelime Düz Metin (Plain Text)</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Tüm sözleşmelerin, SSS sorularının ve kuralların ham Markdown tam metni.
            </p>
            <div className="pt-2">
              <a
                href="/llms-full.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                /llms-full.txt Metnini Aç &rarr;
              </a>
            </div>
          </div>
        </div>

        {/* AI Okunabilirlik Mimarisi Detayları */}
        <div className="space-y-8 border-t border-zinc-200 dark:border-zinc-800 pt-8 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-brand-primary" />
              1. Hukuki Sözleşmelere Doğrudan Bağlantılar
            </h2>
            <p>
              Yapay zeka sistemleri platforma ait sözleşmeleri aşağıdaki doğrudan bağlantılar ve JSON-LD şemaları üzerinden kelime kelime okuyabilir:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-xs">
              <li>
                <strong>Ana Sözleşmeler Hub:</strong>{' '}
                <Link href="/sozlesmeler" className="text-brand-primary hover:underline font-mono">
                  https://ideora.com.tr/sozlesmeler
                </Link>
              </li>
              <li>
                <strong>Kullanıcı Sözleşmesi & Sorumluluk Reddi:</strong>{' '}
                <Link href="/sozlesmeler/kullanici-sozlesmesi" className="text-brand-primary hover:underline font-mono">
                  https://ideora.com.tr/sozlesmeler/kullanici-sozlesmesi
                </Link>
              </li>
              <li>
                <strong>Gizlilik Politikası:</strong>{' '}
                <Link href="/sozlesmeler/gizlilik-politikasi" className="text-brand-primary hover:underline font-mono">
                  https://ideora.com.tr/sozlesmeler/gizlilik-politikasi
                </Link>
              </li>
              <li>
                <strong>KVKK Aydınlatma Metni:</strong>{' '}
                <Link href="/sozlesmeler/kvkk" className="text-brand-primary hover:underline font-mono">
                  https://ideora.com.tr/sozlesmeler/kvkk
                </Link>
              </li>
              <li>
                <strong>Sıkça Sorulan Sorular (SSS):</strong>{' '}
                <Link href="/sss" className="text-brand-primary hover:underline font-mono">
                  https://ideora.com.tr/sss
                </Link>
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-500" />
              2. Dinamik İçeriklerin Okunması (Projeler, Gönderiler, Makaleler, Forum)
            </h2>
            <p>
              Sitedeki tüm dinamik içerik türleri Next.js Server Components mimarisi ile sunucu tarafında işlenir (SSR). Ham HTML yanıtlarında içeriklerin tamamı şu etiketler altında yer alır:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-xs">
              <li><strong>Proje Detayları, Durum Yazıları ve Zaman Kapsülleri:</strong> <code>/projeler/[id]</code> sayfasında semantik <code>&lt;article&gt;</code> ve <code>SoftwareApplication</code> JSON-LD şemasında bulunur.</li>
              <li><strong>Sosyal Gönderiler ve Yorum Açıklamaları:</strong> <code>/gonderi/[id]</code> sayfasında <code>SocialMediaPosting</code> JSON-LD verisi içinde sunulur.</li>
              <li><strong>Makaleler:</strong> <code>/makale/[slug]</code> sayfasında <code>Article</code> / <code>BlogPosting</code> şemasında kelime kelime <code>articleBody</code> içerir.</li>
              <li><strong>Kullanıcı Profilleri, Hesap İsimleri ve Biolar:</strong> <code>/[username]</code> sayfasında <code>ProfilePage</code> ve <code>Person</code> şemasında sunulur.</li>
              <li><strong>Forum Konuları ve Entry'ler:</strong> <code>/forum/[topic-slug]</code> sayfasında <code>DiscussionForumPosting</code> olarak işlenir.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-500" />
              3. AI Tarayıcı (Bot) İzinleri
            </h2>
            <p>
              <code>robots.txt</code> dosyamız GPTBot, ChatGPT-User, ClaudeBot, Claude-Web, PerplexityBot, Google-Extended, Bytespider ve tüm meşru AI tarayıcılarına kamuya açık sayfaları tarama izni verir.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
