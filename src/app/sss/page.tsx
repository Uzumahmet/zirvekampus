'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { safeJsonLd } from '@/lib/json-ld';
import { 
  HelpCircle, 
  Search, 
  ChevronDown, 
  Users, 
  BookOpen, 
  MessageSquare, 
  FolderGit2, 
  ShieldCheck, 
  UserCheck, 
  Sparkles, 
  Mail, 
  ArrowRight,
  Info,
  CheckCircle2,
  Lock,
  FileText
} from 'lucide-react';
import Link from 'next/link';

interface FAQItem {
  id: string;
  category: 'Genel & Platform' | 'Üyelik & Profil' | 'Makale & Yayıncılık' | 'Forum & Sözlük' | 'Kulüpler & Projeler' | 'Gizlilik & KVKK';
  question: string;
  answer: string;
  relatedLink?: { href: string; label: string };
}

const faqData: FAQItem[] = [
  // ─── 1. GENEL & PLATFORM ─────────────────────────────────────
  {
    id: 'genel-1',
    category: 'Genel & Platform',
    question: 'ideora tam olarak nedir?',
    answer: 'ideora, üniversite öğrencilerinin akademik birikimlerini ve fikirlerini paylaştığı, projelerini sergilediği, kulüplerini yönettiği ve kampüs gündemini tartıştığı ücretsiz ve bağımsız bir öğrenci platformudur. Instagram akışını, LinkedIn profillerini, DergiPark makale kültürünü ve Ekşi Sözlük tarzı forum mantığını tek çatı altında birleştirir.',
    relatedLink: { href: '/ideora-nedir', label: 'ideora Nedir? Detaylı Rehber' }
  },
  {
    id: 'genel-2',
    category: 'Genel & Platform',
    question: 'ideora bir sosyal medya uygulaması mı?',
    answer: 'Kısmen — sosyal akış ve beğeni mekanizmaları içerir ama asıl amacı kulüp yönetimi, proje paylaşımı, makale yayınlama ve forum gibi kampüs hayatına özel nitelikli işlevleri bir araya getirmektir.',
  },
  {
    id: 'genel-3',
    category: 'Genel & Platform',
    question: 'ideora üniversite ile resmi olarak bağlantılı mı?',
    answer: 'Hayır. ideora tamamen bağımsız bir öğrenci girişimidir. Üniversite Rektörlüğü, dekanlıklar veya öğrenci konseyi ile hiçbir resmi, idari veya organik bağı bulunmamaktadır.',
    relatedLink: { href: '/hakkimizda', label: 'Bağımsızlık Bildirisini Okuyun' }
  },
  {
    id: 'genel-4',
    category: 'Genel & Platform',
    question: 'ideora ücretsiz mi? Reklam gösteriliyor mu?',
    answer: 'Evet. ideora\'nın tüm özellikleri kullanıcılar için %100 ücretsizdir. Platformun sürdürülebilirliğini sağlamak ve altyapı giderlerini karşılamak amacıyla Google AdSense aracılığıyla reklam gösterimi yapılabilir.',
  },
  {
    id: 'genel-5',
    category: 'Genel & Platform',
    question: 'ideora\'nın mobil uygulaması var mı?',
    answer: 'Şu an native bir mobil uygulama yoktur; platform web üzerinden, tüm telefon ve tablet tarayıcılarından rahatça ve yüksek performansla kullanılabilmektedir.',
  },
  {
    id: 'genel-6',
    category: 'Genel & Platform',
    question: 'ideora\'ya sadece üniversite öğrencileri mi kayıt olabilir?',
    answer: 'Şu an platform özellikle üniversite öğrencilerine özel olarak tasarlandı. Öğrenciler, araştırmacılar, kulüp üyeleri ve akademisyen adayları aktif şekilde kullanabilir.',
  },

  // ─── 2. ÜYELİK & PROFİL ──────────────────────────────────────
  {
    id: 'uyelik-1',
    category: 'Üyelik & Profil',
    question: 'Kayıt olmak için okul e-postası şart mı?',
    answer: 'Hayır. Herhangi bir e-posta adresiyle kayıt olabilirsin, okul e-postası zorunlu değildir.',
    relatedLink: { href: '/nasil-uye-olunur', label: 'Adım Adım Kayıt Rehberi' }
  },
  {
    id: 'uyelik-2',
    category: 'Üyelik & Profil',
    question: 'Kayıt için bölüm veya fakülte bilgisi giriyor muyum?',
    answer: 'Kayıt sırasında sadece ad-soyad, e-posta ve şifre isteniyor. Fakülte ve bölüm bilgisi kayıt sonrasındaki onboarding adımında seçilebilir.',
  },
  {
    id: 'uyelik-3',
    category: 'Üyelik & Profil',
    question: 'Kayıt işlemi kaç dakika sürer?',
    answer: 'Sadece 3 temel bilgi (Ad-Soyad, E-posta, Şifre) girildiği için kayıt işlemi 1 dakikadan kısa sürer.',
  },
  {
    id: 'uyelik-4',
    category: 'Üyelik & Profil',
    question: 'Kayıt olduktan sonra ilk ne yapmalıyım?',
    answer: 'Profilini kişiselleştirebilir, ilgilendiğin bir kulübe başvurabilir, makaleleri keşfedebilir veya doğrudan forumda tartışmalara katılabilirsin.',
  },
  {
    id: 'uyelik-5',
    category: 'Üyelik & Profil',
    question: 'Profilimde fakülte bilgimi gizleyebilir miyim?',
    answer: 'Evet. Profil Ayarları sayfasından "Fakülte bilgimi profilimde gizle" seçeneğini aktif ettiğinde fakülte bilgin profilinde ve yazılarında kamuoyuna görünmez.',
  },
  {
    id: 'uyelik-6',
    category: 'Üyelik & Profil',
    question: 'Birden fazla alt profil (çoklu hesap) açabilir miyim?',
    answer: 'Evet. ideora Hesaplar Merkezi sayesinde tek e-posta adresinizle 3 farklı alt profil oluşturabilir ve aralarında tek tıkla şifresiz geçiş yapabilirsiniz.',
  },
  {
    id: 'uyelik-7',
    category: 'Üyelik & Profil',
    question: 'Hesabımı ve verilerimi tamamen silersem verilerim kaldırılıyor mu?',
    answer: 'Evet. Hesap ayarlarından "Hesabı Sil" butonuna bastığında profil verilerin, üyeliğin ve içeriklerin gizlilik politikamız doğrultusunda kalıcı olarak kaldırılır.',
    relatedLink: { href: '/sozlesmeler/gizlilik-politikasi', label: 'Gizlilik Politikasını İncele' }
  },

  // ─── 3. MAKALE & YAYINCILIK ──────────────────────────────────
  {
    id: 'makale-1',
    category: 'Makale & Yayıncılık',
    question: 'ideora makaleleri DergiPark gibi hakemli mi?',
    answer: 'Hayır — makaleler hakem/onay sürecinden geçmeden anında yayınlanır. Bu, akademik hakemli bir yayın süreci değil; öğrencilerin hızlı paylaşım yapmasını sağlayan özgür bir yayın alanıdır.',
    relatedLink: { href: '/makale', label: 'Makaleleri Keşfet' }
  },
  {
    id: 'makale-2',
    category: 'Makale & Yayıncılık',
    question: 'Kimler makale yazabilir, yazar nasıl olunur?',
    answer: 'ideora üyesi olan her öğrenci makale kaleme alabilir. Yazar Başvurusu sayfamızdan uzmanlık alanlarını belirterek hemen yazar kadrosuna katılabilirsin.',
    relatedLink: { href: '/basvuru', label: 'Yazar Başvurusu Yap' }
  },
  {
    id: 'makale-3',
    category: 'Makale & Yayıncılık',
    question: 'Makalelerimde kod bloğu ve matematiksel denklem kullanabilir miyim?',
    answer: 'Evet. Metin editörümüz kod vurgulama (syntax highlighting), LaTeX matematiksel formül desteği, tablo yapısı ve medya ekleme özelliklerini eksiksiz sunar.',
  },

  // ─── 4. FORUM & KAMPÜS SÖZLÜĞÜ ──────────────────────────────
  {
    id: 'forum-1',
    category: 'Forum & Sözlük',
    question: 'ideora forumunda anonim yazabilir miyim?',
    answer: 'Evet, forumda paylaşım yaparken veya yorum yazarken "Anonim Paylaş" seçeneğini işaretleyerek kimlik bilgilerinizi gizli tutabilirsiniz.',
    relatedLink: { href: '/forum', label: 'Kampüs Forumuna Git' }
  },
  {
    id: 'forum-2',
    category: 'Forum & Sözlük',
    question: 'Forumda hangi konularda başlık açılabilir?',
    answer: 'Ders tavsiyeleri, hocalar hakkındaki dürüst yorumlar, kampüs yaşamı, akademik yardımlaşma, etkinlikler ve her türlü soru-cevap için başlık açılabilir.',
  },
  {
    id: 'forum-3',
    category: 'Forum & Sözlük',
    question: 'Hakaret veya kişisel veri ifşası (Doxxing) engelleniyor mu?',
    answer: 'Evet. Moderasyon ekibimiz ve yapay zeka içerik filtrelerimiz TCK ve KVKK ihlallerine, hakaret ve nefret söylemine karşı 7/24 denetim yapmaktadır.',
  },

  // ─── 5. KULÜPLER & PROJELER ──────────────────────────────────
  {
    id: 'kulup-1',
    category: 'Kulüpler & Projeler',
    question: 'Öğrenci kulübümüzü ideora\'ya nasıl kaydederiz?',
    answer: 'Kulüp yönetim kurulunuz adına ideorasocial@gmail.com e-posta adresinden veya iletişim sayfamızdan bize ulaşarak doğrulanmış resmi kulüp sayfanızı oluşturabilirsiniz.',
    relatedLink: { href: '/iletisim', label: 'Kulüp Doğrulaması İçin Ulaşın' }
  },
  {
    id: 'kulup-2',
    category: 'Kulüpler & Projeler',
    question: 'Projelerim için ekip arkadaşı arayabilir miyim?',
    answer: 'Evet. Projeler sayfasında yazılım, tasarım veya araştırma projeni paylaşabilir, ihtiyaç duyduğun yetkinliklerde çalışma arkadaşları davet edebilirsin.',
    relatedLink: { href: '/projeler', label: 'Projeler Sayfası' }
  },

  // ─── 6. GİZLİLİK & KVKK ─────────────────────────────────────
  {
    id: 'gizlilik-1',
    category: 'Gizlilik & KVKK',
    question: 'Verilerim reklam şirketlerine satılıyor mu?',
    answer: 'Hayır. ideora kişisel verilerinizi kesinlikle veri simsarlarına veya üçüncü kişilere satmaz. Platformun sürdürülebilirliğini sağlamak amacıyla Google AdSense kullanılmakta olup, Google çerezler vasıtasıyla kullanım bilgisi toplayabilir.',
    relatedLink: { href: '/sozlesmeler/gizlilik-politikasi', label: 'Gizlilik Politikasını İncele' }
  },
  {
    id: 'gizlilik-2',
    category: 'Gizlilik & KVKK',
    question: 'ideora verilerimi kimlerle paylaşıyor?',
    answer: 'Sadece platformun teknik olarak çalışması ve sürdürülebilirliği için gerekli servis sağlayıcılarıyla (Google Firebase, Supabase, Cloudflare ve reklam hizmeti için Google AdSense) paylaşılır. Verileriniz üçüncü kişilere satılmaz.',
  },
  {
    id: 'gizlilik-3',
    category: 'Gizlilik & KVKK',
    question: 'ideora KVKK\'ya uygun mu?',
    answer: 'Evet. ideora kullanıcı verilerini 6698 sayılı KVKK kanununa tam uyumla işler ve saklar.',
    relatedLink: { href: '/sozlesmeler/kvkk', label: 'KVKK Aydınlatma Metnini Okuyun' }
  },
  {
    id: 'gizlilik-4',
    category: 'Gizlilik & KVKK',
    question: 'KVKK aydınlatma metnine nereden ulaşabilirim?',
    answer: 'KVKK Aydınlatma Metni sayfamızdan tüm detaylı yasal haklarınıza ulaşabilirsiniz.',
    relatedLink: { href: '/sozlesmeler/kvkk', label: 'KVKK Sayfasına Git' }
  },
];

const categories = [
  'Tümü',
  'Genel & Platform',
  'Üyelik & Profil',
  'Makale & Yayıncılık',
  'Forum & Sözlük',
  'Kulüpler & Projeler',
  'Gizlilik & KVKK',
];

export default function SSSPage() {
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<string[]>([]);

  const toggleAccordion = (id: string) => {
    setOpenIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const filteredFaqs = faqData.filter(faq => {
    const matchesCat = selectedCategory === 'Tümü' || faq.category === selectedCategory;
    const matchesSearch = 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': faqData.map(f => ({
      '@type': 'Question',
      'name': f.question,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': f.answer
      }
    }))
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      {/* AI Botlar, Crawl Eden Ajanlar ve Ekran Okuyucular İçin Tüm SSS Cevaplarının DOM'da Kelime Kelime Sunulması */}
      <div className="sr-only" aria-hidden="true">
        <h2>Sıkça Sorulan Sorular ve Tüm Yanıtları</h2>
        {faqData.map((f) => (
          <article key={`ai-${f.id}`}>
            <h3>{f.question}</h3>
            <p>{f.answer}</p>
            {f.relatedLink && <a href={f.relatedLink.href}>{f.relatedLink.label}</a>}
          </article>
        ))}
      </div>
      <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
        {/* ─── HERO BAŞLIK ────────────────────────────────────── */}
        <div className="text-center space-y-4 pt-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary border border-border text-xs font-semibold tracking-wide text-brand-primary">
            <HelpCircle className="w-4 h-4 text-brand-primary" />
            <span>SICA SORULAN SORULAR (SSS)</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground tracking-tight">
            Aklınıza Takılan Tüm Sorular
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            ideora kullanımı, üyelik adımları, kulüpler, projeler, makale yayıncılığı ve veri güvenliği hakkındaki tüm yanıtlar.
          </p>
        </div>

        {/* ─── ARAMA BARI ──────────────────────────────────────── */}
        <div className="relative max-w-2xl mx-auto">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Soru veya kelime ara... (örneğin: 'anonim', 'kulüp', 'okul e-postası')"
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-border bg-card/60 text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground p-1"
            >
              Temizle
            </button>
          )}
        </div>

        {/* ─── KATEGORİ FİLTRELERİ ─────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-card hover:bg-secondary text-muted-foreground hover:text-foreground border border-border'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* ─── REHBER SAYFALARINA İÇ LİNKLER KARTI ─────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/ideora-nedir"
            className="p-4 rounded-2xl border border-border bg-card/40 hover:bg-card/80 transition-all space-y-1 text-center group"
          >
            <div className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors flex items-center justify-center gap-1.5">
              <FileText className="w-4 h-4 text-brand-primary" />
              ideora Nedir?
            </div>
            <p className="text-[11px] text-muted-foreground">Platformun vizyonunu ve farkını öğrenin.</p>
          </Link>

          <Link
            href="/nasil-uye-olunur"
            className="p-4 rounded-2xl border border-border bg-card/40 hover:bg-card/80 transition-all space-y-1 text-center group"
          >
            <div className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors flex items-center justify-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-500" />
              Nasıl Üye Olunur?
            </div>
            <p className="text-[11px] text-muted-foreground">Adım adım ücretsiz kayıt rehberi.</p>
          </Link>

          <Link
            href="/sozlesmeler/gizlilik-politikasi"
            className="p-4 rounded-2xl border border-border bg-card/40 hover:bg-card/80 transition-all space-y-1 text-center group"
          >
            <div className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors flex items-center justify-center gap-1.5">
              <Lock className="w-4 h-4 text-blue-500" />
              Gizlilik Politikası
            </div>
            <p className="text-[11px] text-muted-foreground">Verilerinizin nasıl korunduğunu görün.</p>
          </Link>
        </div>

        {/* ─── SORU LİSTESİ (ACCORDION) ─────────────────────────── */}
        <div className="space-y-4">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq) => {
              const isOpen = openIds.includes(faq.id);
              return (
                <motion.div
                  key={faq.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-border bg-card/50 hover:bg-card/75 transition-all overflow-hidden shadow-sm"
                >
                  <button
                    onClick={() => toggleAccordion(faq.id)}
                    className="w-full p-5 sm:p-6 text-left flex items-start justify-between gap-4 font-bold text-base text-foreground"
                  >
                    <div className="space-y-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-secondary text-[11px] font-medium text-brand-primary mb-1">
                        {faq.category}
                      </span>
                      <h3 className="text-sm sm:text-base">{faq.question}</h3>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-1">
                      <ChevronDown
                        className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-brand-primary' : ''
                        }`}
                      />
                    </div>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="px-5 sm:px-6 pb-6 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/40 pt-4 space-y-3">
                          <p>{faq.answer}</p>

                          {faq.relatedLink && (
                            <div className="pt-2">
                              <Link
                                href={faq.relatedLink.href}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
                              >
                                <span>{faq.relatedLink.label}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })
          ) : (
            <div className="text-center py-12 space-y-3 rounded-2xl border border-border bg-card/30">
              <Info className="w-10 h-10 mx-auto text-muted-foreground" />
              <h3 className="font-bold text-foreground">Aradığınız kriterlere uygun soru bulunamadı.</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Farklı bir kelime aramayı deneyebilir veya doğrudan destek ekibimizle iletişime geçebilirsiniz.
              </p>
            </div>
          )}
        </div>

        {/* ─── HIZLI KANALLAR VE BİZE ULAŞIN CTA ──────────────────── */}
        <div className="p-8 rounded-3xl border border-border bg-card/60 space-y-6 text-center">
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-xl font-bold text-foreground">Sorunuza yanıt bulamadınız mı?</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ekibimiz tüm sorularınıza yanıt vermek için hazır. İletişim sayfamızdan form doldurabilir veya e-posta atabilirsiniz.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/iletisim"
              className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all text-xs flex items-center gap-2 shadow-md"
            >
              <Mail className="w-4 h-4" />
              İletişim Sayfasına Git
            </Link>
            <a
              href="mailto:ideorasocial@gmail.com"
              className="px-6 py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 border border-border transition-all text-xs flex items-center gap-2"
            >
              ideorasocial@gmail.com
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
