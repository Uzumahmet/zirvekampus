'use client';

import { motion } from 'framer-motion';
import { UserPlus, HelpCircle, CheckCircle2, User, Mail, Lock, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function NasilUyeOlunurClient() {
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
        {/* H1: ideora'e Nasıl Üye Olunur? */}
        <motion.section variants={itemVariants} className="text-center space-y-6">
          <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-secondary text-xs font-semibold tracking-wider text-brand-primary">
            <UserPlus className="w-4 h-4 text-brand-primary" />
            ÜYELİK REHBERİ
          </div>
          <h1 className="hero-heading text-4xl sm:text-5xl md:text-6xl text-foreground">
            ideora'e Nasıl Üye Olunur?
          </h1>
          <p className="text-muted-foreground text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            ideora'e üye olmak için okul e-postası zorunlu değildir — herhangi bir e-posta adresiyle kayıt olabilirsin. Kayıt için gereken tek şey ad-soyad, bir e-posta adresi ve şifre. Kayıt tamamen ücretsizdir ve birkaç dakika sürer.
          </p>
        </motion.section>

        {/* H2: Kayıt için hangi bilgiler gerekli? */}
        <motion.section variants={itemVariants} className="space-y-8 border-t border-border pt-12">
          <h2 className="section-heading text-2xl text-foreground text-center">
            Kayıt için hangi bilgiler gerekli?
          </h2>
          <p className="text-muted-foreground text-center max-w-2xl mx-auto">
            ideora'e kayıt olurken sadece üç bilgi isteniyor:
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border border-border bg-card/40 flex flex-col items-center text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <User className="w-6 h-6 text-blue-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground">1. Ad ve soyad</h3>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 flex flex-col items-center text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                <Mail className="w-6 h-6 text-green-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground">2. E-posta adresi</h3>
              <p className="text-xs text-muted-foreground">(okul e-postası olmak zorunda değil)</p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 flex flex-col items-center text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <Lock className="w-6 h-6 text-purple-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground">3. Şifre</h3>
            </div>
          </div>
        </motion.section>

        {/* H2: Adım Adım Kayıt Süreci */}
        <motion.section variants={itemVariants} className="space-y-8 border-t border-border pt-12">
          <h2 className="section-heading text-3xl text-foreground text-center">
            Adım Adım <span className="text-brand-primary">Kayıt Süreci</span>
          </h2>
          
          <div className="space-y-4 mt-8 max-w-3xl mx-auto">
            <div className="flex gap-4 p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-colors">
              <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center font-bold text-lg">1</div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-foreground">Kayıt sayfasını aç.</h3>
                <p className="text-sm text-muted-foreground">Ana sayfadaki "Kayıt Ol" butonuna tıkla.</p>
              </div>
            </div>

            <div className="flex gap-4 p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-colors">
              <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center font-bold text-lg">2</div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-foreground">Ad-soyad bilgini gir.</h3>
              </div>
            </div>

            <div className="flex gap-4 p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-colors">
              <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center font-bold text-lg">3</div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-foreground">E-posta adresini yaz.</h3>
                <p className="text-sm text-muted-foreground">Okul e-postan olmasa da herhangi bir e-posta adresi kullanabilirsin.</p>
              </div>
            </div>

            <div className="flex gap-4 p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-colors">
              <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center font-bold text-lg">4</div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-foreground">Şifre belirle.</h3>
              </div>
            </div>

            <div className="flex gap-4 p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/70 transition-colors">
              <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center font-bold text-lg">5</div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-foreground">Kaydını tamamla.</h3>
                <p className="text-sm text-muted-foreground">Kayıt işlemi tamamlandığında doğrudan profilin oluşur ve platformu kullanmaya başlayabilirsin.</p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* H2: Kayıt ücretsiz mi? */}
        <motion.section variants={itemVariants} className="space-y-4 border-t border-border pt-12 text-center">
          <h2 className="section-heading text-2xl text-foreground flex justify-center items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-brand-primary" />
            Kayıt ücretsiz mi?
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Evet, ideora'e kayıt olmak ve platformu kullanmak tamamen ücretsizdir.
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
              <h3 className="font-bold text-lg text-foreground">Kayıt olmak için okul e-postası şart mı?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Hayır. Herhangi bir e-posta adresiyle kayıt olabilirsin, okul e-postası zorunlu değildir.</p>
            </div>
            
            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">Kayıt için bölüm veya fakülte bilgisi giriyor muyum?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Kayıt sırasında sadece ad-soyad, e-posta ve şifre isteniyor.</p>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">Kayıt kaç dakika sürer?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Sadece üç bilgi girildiği için kayıt birkaç dakikada tamamlanır.</p>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h3 className="font-bold text-lg text-foreground">Kayıt olduktan sonra ilk ne yapmalıyım?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Profilini tamamlayabilir, bir kulübe başvurabilir veya doğrudan foruma göz atabilirsin.</p>
            </div>
          </div>
        </motion.section>

        {/* CTA */}
        <motion.section variants={itemVariants} className="p-8 mt-12 rounded-3xl border border-border bg-gradient-to-br from-card to-card/50 shadow-lg text-center space-y-6">
          <p className="text-muted-foreground text-base max-w-xl mx-auto leading-relaxed">
            Hemen Kayıt Ol — ad-soyad ve e-postanla birkaç dakikada ideora'e katıl.
          </p>
          <div className="flex justify-center mt-6">
            <Link
              href="/kayit-ol"
              className="px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-brand-primary-hover transition-all shadow-lg shadow-primary/20 flex items-center gap-2 group"
            >
              Hemen Kayıt Ol
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </motion.section>
      </motion.div>
    </div>
  );
}
