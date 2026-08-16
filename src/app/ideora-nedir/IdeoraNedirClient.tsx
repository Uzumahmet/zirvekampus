'use client';

import { motion } from 'framer-motion';
import { Info, HelpCircle, CheckCircle2, LayoutGrid, Users, Lightbulb, FileText, MessageSquare, User, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function IdeoraNedirClient() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 80, damping: 15 },
    },
  };

  return (
    <div className="min-h-screen py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-16"
      >
        {/* H1: ideora Nedir? */}
        <motion.section variants={itemVariants} className="text-center space-y-6">
          <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-secondary text-xs font-semibold tracking-wider text-brand-primary">
            <Info className="w-4 h-4 text-brand-primary" />
            İDEORA NEDİR
          </div>
          <h1 className="hero-heading text-4xl sm:text-5xl md:text-6xl text-foreground">
            ideora Nedir?
          </h1>
          <p className="text-muted-foreground text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            ideora, üniversite ve kampüs öğrencileri için geliştirilmiş ücretsiz bir dijital buluşma platformudur. Kulüp yönetimi, öğrenci projeleri, makale yayınlama ve forum tartışmalarını tek bir yerde birleştirir. Instagram'ın sosyal akışını, LinkedIn'in profesyonel profil mantığını, DergiPark'ın makale yayınlama imkanını ve Ekşi Sözlük'ün forum kültürünü tek platformda bir araya getirir.
          </p>
        </motion.section>

        {/* H2: ideora'da neler yapabilirsin? */}
        <motion.section variants={itemVariants} className="space-y-8 border-t border-border pt-12">
          <h2 className="section-heading text-3xl text-foreground text-center">
            ideora'da <span className="text-brand-primary">neler yapabilirsin?</span>
          </h2>
          <p className="text-muted-foreground text-center max-w-2xl mx-auto">
            ideora beş temel alan üzerine kurulu:
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/5 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground"><Link href="/kulupler" className="hover:text-blue-500 transition-colors">Kulüpler</Link></h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Kendi kulübünü kur veya var olan bir kulübe başvur, kulüp etkinliklerini duyur, üyelerini yönet.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-green-600/5 flex items-center justify-center">
                <Lightbulb className="w-6 h-6 text-green-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground"><Link href="/projeler" className="hover:text-green-500 transition-colors">Projeler</Link></h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Öğrenci projeni tanıt, proje ekibi kur, kulüpler kendi projelerini de paylaşabilir.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary/20 to-red-600/5 flex items-center justify-center">
                <FileText className="w-6 h-6 text-brand-primary" />
              </div>
              <h3 className="font-bold text-lg text-foreground"><Link href="/makale" className="hover:text-brand-primary transition-colors">Makale</Link></h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Akademik veya kişisel yazılarını hemen yayınla — onay sürecini bekleme gerekmez.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500/20 to-yellow-600/5 flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-yellow-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground"><Link href="/forum" className="hover:text-yellow-500 transition-colors">Forum</Link></h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Sorularını sor, tartışmalara katıl; istersen anonim olarak paylaş.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-600/5 flex items-center justify-center">
                <User className="w-6 h-6 text-purple-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground">Profil</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Kulüp üyeliklerin, projelerin ve yazıların tek bir profilde toplanır.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto mt-8 bg-card/40 rounded-2xl border border-border">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50">
                  <th className="p-4 font-semibold text-foreground">Özellik</th>
                  <th className="p-4 font-semibold text-foreground">ideora'da Karşılığı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="hover:bg-secondary/20 transition-colors">
                  <td className="p-4 text-muted-foreground">Sosyal akış</td>
                  <td className="p-4 font-medium">Ana sayfa feed'i, kulüp ve arkadaş paylaşımları</td>
                </tr>
                <tr className="hover:bg-secondary/20 transition-colors">
                  <td className="p-4 text-muted-foreground">Profesyonel profil</td>
                  <td className="p-4 font-medium">Kulüp/proje geçmişini gösteren öğrenci profili</td>
                </tr>
                <tr className="hover:bg-secondary/20 transition-colors">
                  <td className="p-4 text-muted-foreground">Makale yayınlama</td>
                  <td className="p-4 font-medium">Anında yayınlanan makale bölümü</td>
                </tr>
                <tr className="hover:bg-secondary/20 transition-colors">
                  <td className="p-4 text-muted-foreground">Forum/tartışma</td>
                  <td className="p-4 font-medium">Anonim yazabildiğin forum alanı</td>
                </tr>
              </tbody>
            </table>
          </div>
        </motion.section>

        {/* H2: Diğer Bölümler */}
        <motion.section variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-border pt-12">
          <div className="space-y-4">
            <h2 className="section-heading text-2xl text-foreground flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-brand-primary" />
              ideora kimler için?
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              ideora kampüs öğrencilerine özel olarak tasarlandı. Kulüp yöneticileri, proje ekibi kurmak isteyen öğrenciler, akademik veya kişisel yazı paylaşmak isteyenler ve kampüs gündemini forumda takip etmek isteyenler için uygundur.
            </p>
          </div>
          
          <div className="space-y-4">
            <h2 className="section-heading text-2xl text-foreground flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-brand-primary" />
              ideora ücretsiz mi?
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Evet. ideora'nın tamamı — kulüp yönetimi, proje paylaşımı, makale yayınlama ve forum kullanımı dahil — ücretsizdir.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="section-heading text-2xl text-foreground flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-brand-primary" />
              Verilerim güvende mi?
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              ideora kullanıcı verilerini asla veri simsarlarına veya üçüncü kişilere satmaz. Detaylar için <Link href="/sozlesmeler/gizlilik-politikasi" className="text-brand-primary hover:underline font-semibold">gizlilik ve güvenlik</Link> sayfamıza göz atabilirsin.
            </p>
          </div>
        </motion.section>

        <motion.section variants={itemVariants} className="space-y-4 border-t border-border pt-12">
          <h2 className="section-heading text-2xl text-foreground">
            ideora'nın diğer platformlardan farkı ne?
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            ideora, WhatsApp/Telegram gruplarının dağınıklığı, Instagram'ın kulüp yönetimi için yetersiz kalması, DergiPark'ın hakem süreci gerektirmesi ve Ekşi Sözlük'ün üniversiteye özel olmaması gibi eksiklikleri tek bir platformda çözmeyi hedefler.
          </p>
        </motion.section>

        {/* H2: Sıkça Sorulan Sorular */}
        <motion.section variants={itemVariants} className="space-y-6 border-t border-border pt-12">
          <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-secondary text-xs font-semibold tracking-wider text-brand-primary">
            <HelpCircle className="w-4 h-4 text-brand-primary" />
            SSS
          </div>
          <h2 className="section-heading text-3xl text-foreground">
            Sıkça Sorulan Sorular
          </h2>
          
          <div className="space-y-6 mt-8">
            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">ideora bir sosyal medya uygulaması mı?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Kısmen — sosyal akış içerir ama asıl amacı kulüp yönetimi, proje paylaşımı, makale yayınlama ve forum gibi kampüs hayatına özel işlevleri bir araya getirmek.</p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">ideora'ya sadece üniversite öğrencileri mi kayıt olabilir?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Platform özellikle üniversite ve kampüs öğrencilerine yönelik olarak tasarlanmıştır.</p>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">ideora'nın mobil uygulaması var mı?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Şu an native bir mobil uygulama yok; platform web üzerinden, telefon tarayıcısından da PWA desteğiyle rahatça kullanılabiliyor.</p>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">ideora makaleleri DergiPark gibi hakemli mi?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Hayır — makaleler hakem/onay sürecinden geçmeden anında yayınlanır. Bu, akademik hakemli bir yayın süreci değil; hızlı paylaşım imkanı sunan bir öğrenci yayın alanıdır.</p>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">ideora forumunda anonim yazabilir miyim?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Evet, forumda anonim olarak paylaşım yapabilirsin.</p>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">ideora üniversiteler ile resmi olarak bağlantılı mı?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Hayır, ideora bağımsız bir öğrenci platformu girişimidir ve öğrencilere özgür bir dijital sosyal alan sunmayı hedefler.</p>
            </div>
          </div>
        </motion.section>

        {/* CTA */}
        <motion.section variants={itemVariants} className="p-8 mt-12 rounded-3xl border border-border bg-gradient-to-br from-card to-card/50 shadow-lg text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
            Hemen Aramıza Katıl
          </h2>
          <p className="text-muted-foreground text-base max-w-xl mx-auto leading-relaxed">
            ideora'yı kullanmaya başlamak için <Link href="/kayit-ol" className="text-brand-primary hover:underline font-semibold">kayıt ol</Link> — kulübünü ekle, projeni paylaş, ilk makaleni yayınla.
          </p>
          <div className="flex justify-center mt-6">
            <Link
              href="/kayit-ol"
              className="px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-brand-primary-hover transition-all shadow-lg shadow-primary/20 flex items-center gap-2 group"
            >
              Kayıt Ol
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </motion.section>
      </motion.div>
    </div>
  );
}
