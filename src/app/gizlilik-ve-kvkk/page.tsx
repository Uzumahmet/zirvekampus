import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, HelpCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'ideora Gizlilik ve KVKK — Verileriniz Nasıl Korunuyor?',
  description: 'ideora kullanıcı verilerini üçüncü taraflarla pazarlama amacıyla paylaşmaz. KVKK kapsamında veri güvenliği ve hesap silme süreci hakkında merak edilenler.',
};

export default function GizlilikVeKvkkPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Verilerim reklam şirketlerine satılıyor mu?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Hayır. ideora kişisel verilerinizi kesinlikle veri simsarlarına veya üçüncü kişilere satmaz. Platform sürdürülebilirliği için Google AdSense kullanılabilir."
        }
      },
      {
        "@type": "Question",
        "name": "ideora verilerimi kimlerle paylaşıyor?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Sadece platformun teknik olarak çalışması ve sürdürülmesi için gerekli servis sağlayıcılarıyla (Firebase, Supabase, Cloudflare ve Google AdSense) paylaşılır."
        }
      },
      {
        "@type": "Question",
        "name": "Hesabımı silersem verilerim tamamen kaldırılıyor mu?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Hesabını hesap ayarlarından kendin silebilirsin; verilerin işlenmesi gizlilik politikası kapsamında sona erer."
        }
      },
      {
        "@type": "Question",
        "name": "ideora'da reklam gösteriliyor mu?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "ideora platform sürdürülebilirliği amacıyla Google AdSense reklam hizmetini kullanabilir."
        }
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 mb-8 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Ana Sayfaya Dön
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            ideora'da Verileriniz Nasıl Korunuyor?
          </h1>
        </div>

        <div className="space-y-8 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <section className="space-y-3">
            <p>
              ideora, kullanıcı verilerini veri simsarlarına satmaz veya kiralamaz. Platform, altyapısını saklamak ve çalıştırmak için Supabase, Firebase ve Cloudflare gibi servis sağlayıcılarını kullanır; sürdürülebilirlik amacıyla da Google AdSense reklam hizmetinden yararlanabilir.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">
              Verilerim üçüncü taraflarla paylaşılıyor mu?
            </h2>
            <p>
              ideora kişisel verilerinizi üçüncü kişilere satmaz. Platformun teknik altyapısı bulut hizmet sağlayıcıları üzerinden çalışır; ayrıca platform sürdürülebilirliği için Google AdSense reklam hizmeti kullanılabilir ve Google çerezler vasıtasıyla kullanım bilgisi toplayabilir.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">
              Hesabımı ve verilerimi nasıl silerim?
            </h2>
            <p>
              Hesabını hesap ayarları üzerinden kendin silebilirsin. Hesabını sildiğinde, verilerinin işlenmesi ideora'yın{' '}
              <Link href="/sozlesmeler/gizlilik-politikasi" className="text-blue-600 hover:underline dark:text-blue-400">gizlilik politikası</Link>
              {' '}ve{' '}
              <Link href="/sozlesmeler/kvkk" className="text-blue-600 hover:underline dark:text-blue-400">KVKK aydınlatma metni</Link>
              {' '}kapsamında sona erer.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">
              ideora KVKK'ya uygun mu?
            </h2>
            <p>
              ideora, kullanıcı verilerinin işlenmesine dair detaylı bilgiyi{' '}
              <Link href="/sozlesmeler/kvkk" className="text-blue-600 hover:underline dark:text-blue-400">KVKK Aydınlatma Metni</Link>
              {' '}sayfasında paylaşır. Verilerinin nasıl toplandığı, işlendiği ve korunduğu hakkında en güncel ve kapsamlı bilgiyi bu sayfada bulabilirsin.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">
              Reklam gösteriliyor mu?
            </h2>
            <p>
              ideora, platformun sürdürülebilirliğini ve sunucu maliyetlerini karşılamak amacıyla Google AdSense reklam hizmetini kullanabilir.
            </p>
          </section>

          <section className="space-y-6 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Sıkça Sorulan Sorular</h2>
            </div>
            
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-2">
                <h3 className="font-bold text-zinc-900 dark:text-zinc-50">Verilerim reklam şirketlerine satılıyor mu?</h3>
                <p>Hayır. ideora kişisel verilerinizi kesinlikle veri simsarlarına satmaz. Platform sürdürülebilirliği için Google AdSense çerezleri kullanılabilir.</p>
              </div>

              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-2">
                <h3 className="font-bold text-zinc-900 dark:text-zinc-50">Hesabımı silersem verilerim tamamen kaldırılıyor mu?</h3>
                <p>
                  Hesap silme talebinin nasıl işlendiğine dair güncel ve kesin bilgi{' '}
                  <Link href="/sozlesmeler/gizlilik-politikasi" className="text-blue-600 hover:underline dark:text-blue-400">gizlilik politikası</Link>
                  {' '}sayfasında yer alır.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-2">
                <h3 className="font-bold text-zinc-900 dark:text-zinc-50">ideora verilerimi kimlerle paylaşıyor?</h3>
                <p>Sadece platformun çalışması ve sürdürülebilirliği için gerekli servis sağlayıcılarıyla (Firebase, Supabase, Cloudflare ve Google AdSense) — verileriniz üçüncü kişilere satılmaz.</p>
              </div>

              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-2">
                <h3 className="font-bold text-zinc-900 dark:text-zinc-50">KVKK aydınlatma metnine nereden ulaşabilirim?</h3>
                <p>
                  <Link href="/sozlesmeler/kvkk" className="text-blue-600 hover:underline dark:text-blue-400">KVKK Aydınlatma Metni</Link>
                  {' '}sayfasından tüm detaylara ulaşabilirsin.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-2">
                <h3 className="font-bold text-zinc-900 dark:text-zinc-50">ideora'da reklam gösteriliyor mu?</h3>
                <p>Platformun sürdürülebilirliğini sağlamak amacıyla Google AdSense reklam hizmeti kullanılabilir.</p>
              </div>
            </div>
          </section>

          <section className="mt-8 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-4">
            <p className="text-emerald-900 dark:text-emerald-100 font-medium">
              Verilerinin nasıl işlendiğine dair tüm detaylar için{' '}
              <Link href="/sozlesmeler/gizlilik-politikasi" className="font-bold hover:underline">Gizlilik Politikası</Link>
              {' '}ve{' '}
              <Link href="/sozlesmeler/kvkk" className="font-bold hover:underline">KVKK Aydınlatma Metni</Link>
              {' '}sayfalarımızı incele.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
