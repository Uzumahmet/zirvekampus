'use client';

import { motion } from 'framer-motion';
import { 
  Award, 
  BookOpen, 
  Users, 
  ShieldAlert, 
  MessageSquare, 
  Sparkles, 
  ArrowRight,
  FolderGit2,
  HelpCircle,
  Share2,
  User,
  GraduationCap,
  FileText,
  Globe,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export interface HakkimizdaStats {
  totalWriters: number;
  totalUsers: number;
  totalArticles: number;
  totalForumEntries: number;
  totalClubsAndProjects: number;
}

export interface YazarSummary {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  faculty: string | null;
  department: string | null;
  role: string;
  makale_sayisi: number;
  gonderi_sayisi: number;
}

interface HakkimizdaClientProps {
  stats: HakkimizdaStats;
  yazarlar: YazarSummary[];
}

export default function HakkimizdaClient({ stats, yazarlar }: HakkimizdaClientProps) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 90, damping: 14 },
    },
  };

  const statCards = [
    { 
      label: 'Kayıtlı Yazar & Üye', 
      value: stats.totalUsers > 0 ? `${stats.totalUsers}` : '0', 
      detail: stats.totalWriters > 0 ? `${stats.totalWriters} aktif yazar` : 'Aktif topluluk',
      icon: Users, 
      color: 'from-amber-500/20 to-orange-500/10 text-amber-500' 
    },
    { 
      label: 'Yayınlanan Makale', 
      value: stats.totalArticles > 0 ? `${stats.totalArticles}` : '0', 
      detail: 'Özgün öğrenci makalesi',
      icon: BookOpen, 
      color: 'from-rose-500/20 to-red-500/10 text-rose-500' 
    },
    { 
      label: 'Kampüs Forum Girdisi', 
      value: stats.totalForumEntries > 0 ? `${stats.totalForumEntries}` : '0', 
      detail: 'Özgür tartışma & girdi',
      icon: MessageSquare, 
      color: 'from-blue-500/20 to-cyan-500/10 text-blue-500' 
    },
    { 
      label: 'Aktif Kulüp & Proje', 
      value: stats.totalClubsAndProjects > 0 ? `${stats.totalClubsAndProjects}` : '0', 
      detail: 'Topluluk & içerik modülü',
      icon: FolderGit2, 
      color: 'from-emerald-500/20 to-teal-500/10 text-emerald-500' 
    },
  ];

  const corePillars = [
    {
      icon: Users,
      iconBg: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      title: '1. Kulüpler Modülü',
      href: '/kulupler',
      desc: 'Üniversite kulüplerinin dijital vitrini. Kulüp oluşturabilir, etkinlik duyurabilir, yeni üye başvuruları alabilir ve topluluk faaliyetlerini yönetebilirsiniz.',
    },
    {
      icon: LightbulbIcon,
      iconBg: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      title: '2. Projeler Pazarı',
      href: '/projeler',
      desc: 'Öğrencilerin hazırladığı yazılım, tasarım ve araştırma projelerini sergilediği; yetenekli ekip arkadaşları (yazılımcı, tasarımcı vb.) bulduğu alan.',
    },
    {
      icon: BookOpen,
      iconBg: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
      title: '3. Makale Yayıncılığı',
      href: '/makale',
      desc: 'DergiPark titizliği ama bürokrasi olmadan! Zengin metin editörü, kod blokları ve matematiksel denklem desteğiyle anında makale yayınlayabilirsiniz.',
    },
    {
      icon: MessageSquare,
      iconBg: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      title: '4. Kampüs Forum & Sözlük',
      href: '/forum',
      desc: 'Ekşi Sözlük tarzı özgür tartışma ortamı. Dersler, hocalar ve kampüs yaşamı hakkında dürüst yorumlar; isterseniz anonim paylaşım imkanı.',
    },
    {
      icon: User,
      iconBg: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
      title: '5. Öğrenci Profili & Çoklu Hesap',
      href: '/ayarlar',
      desc: 'LinkedIn tarzı öğrenci profili. Kulüp geçmişinizi ve projelerinizi sergileyin. Hesaplar Merkezi ile 3 farklı alt profili tek tıkla yönetin.',
    },
  ];

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-16">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-16"
      >
        {/* ─── 1. HERO BÖLÜMÜ ────────────────────────────────────── */}
        <motion.section variants={itemVariants} className="text-center space-y-6 pt-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary border border-border text-xs font-semibold tracking-wide text-brand-primary">
            <Sparkles className="w-4 h-4 text-brand-primary" />
            <span>BAĞIMSIZ ÖĞRENCİ EKOSİSTEMİ</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground tracking-tight leading-[1.15]">
            Fikirlerin ve Bilginin{' '}
            <span className="bg-gradient-to-r from-rose-500 via-red-500 to-amber-500 bg-clip-text text-transparent italic">
              Özgürce
            </span>{' '}
            Buluştuğu Platform
          </h1>

          <p className="text-muted-foreground text-base sm:text-lg max-w-3xl mx-auto leading-relaxed">
            <strong className="text-foreground font-semibold">ideora</strong>; Instagram&apos;ın sosyal akışını, LinkedIn&apos;in profesyonel profil yapısını, DergiPark&apos;ın makale kültürünü ve Ekşi Sözlük&apos;ün kampüs forumunu tek çatıda toplayan bağımsız öğrenci platformudur.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/basvuru"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-md text-sm"
            >
              <Award className="w-4 h-4" />
              Yazar Başvurusu Yap
            </Link>
            <Link
              href="/yazarlar"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 transition-all border border-border text-sm"
            >
              <Users className="w-4 h-4 text-brand-primary" />
              Yazarları & Üyeleri Keşfet
            </Link>
          </div>
        </motion.section>

        {/* ─── 2. CANLI VERİTABANI İSTATİSTİKLERİ ────────────────── */}
        <motion.section variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Supabase Veritabanından Canlı İstatistikler
            </h2>
            <span className="text-[11px] text-muted-foreground">Anlık Canlı Veri</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((s, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl border border-border bg-card/40 backdrop-blur-sm text-center space-y-2 hover:border-border/80 transition-all shadow-sm"
              >
                <div className={`w-10 h-10 mx-auto rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center border border-border/40`}>
                  <s.icon className="w-5 h-5" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">{s.value}</div>
                <div className="text-xs text-foreground font-semibold">{s.label}</div>
                <div className="text-[11px] text-muted-foreground">{s.detail}</div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ─── 3. GERÇEK YAZARLAR VE ÜYELER VİTRİNİ ───────────────── */}
        {yazarlar && yazarlar.length > 0 && (
          <motion.section variants={itemVariants} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <span className="text-xs font-bold tracking-widest text-brand-primary uppercase flex items-center gap-1.5 mb-1">
                  <Award className="w-4 h-4 text-amber-500" />
                  Platform Kadrosu
                </span>
                <h2 className="text-2xl font-extrabold text-foreground">Öne Çıkan Yazarlarımız & Öğrenciler</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ideora veritabanında aktif olarak yer alan ve içerik üreten yazarlarımız.
                </p>
              </div>
              <Link
                href="/yazarlar"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline shrink-0 bg-brand-primary/10 border border-brand-primary/20 px-3.5 py-2 rounded-xl transition-all"
              >
                <span>Tüm Yazarları Gör ({stats.totalWriters || yazarlar.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {yazarlar.map((yazar) => {
                const displayName = yazar.display_name || yazar.username;
                const roleBadge = yazar.role === 'admin' ? 'Kurucu / Yönetici' : yazar.role === 'editor' ? 'Editör' : 'Yazar';
                const roleBadgeColor = yazar.role === 'admin' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : yazar.role === 'editor' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20';

                return (
                  <Link
                    key={yazar.id}
                    href={`/${yazar.username}`}
                    className="p-4 rounded-2xl border border-border bg-card/40 hover:bg-card/80 hover:border-brand-primary/40 transition-all space-y-3 group flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-full overflow-hidden border border-border shrink-0 bg-secondary flex items-center justify-center">
                          {yazar.avatar_url ? (
                            <Image
                              src={yazar.avatar_url}
                              alt={displayName}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-sm text-foreground truncate group-hover:text-brand-primary transition-colors">
                            {displayName}
                          </h3>
                          <p className="text-[11px] text-muted-foreground truncate">@{yazar.username}</p>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${roleBadgeColor}`}>
                            {roleBadge}
                          </span>
                        </div>
                      </div>

                      {yazar.faculty && (
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                          <GraduationCap className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                          <span className="truncate">{yazar.faculty}</span>
                        </div>
                      )}

                      {yazar.bio && (
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed italic">
                          "{yazar.bio}"
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <FileText className="w-3 h-3 text-rose-500" />
                        <strong>{yazar.makale_sayisi}</strong> makale
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-brand-primary group-hover:translate-x-0.5 transition-transform">
                        Profil <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* ─── 4. İDEORA HARMANLANAN KÜLTÜR ──────────────────────── */}
        <motion.section variants={itemVariants} className="p-8 rounded-3xl border border-border bg-card/40 space-y-6">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-bold tracking-widest text-brand-primary uppercase">Kültür ve Vizyon</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">4 Büyük Kültürün Harmanı</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Dağınık WhatsApp/Telegram grupları ve yetersiz sosyal medya mecraları yerine kampüse özel tek alan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
              <div className="font-bold text-sm text-foreground flex items-center gap-2">
                <Share2 className="w-4 h-4 text-rose-500" />
                Sosyal Akış
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Instagram benzeri dinamik anasayfa akışı ve görsel paylaşımlar.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
              <div className="font-bold text-sm text-foreground flex items-center gap-2">
                <User className="w-4 h-4 text-blue-500" />
                Öğrenci Profili
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                LinkedIn gibi projeleri ve kulüp rollerini sergileyen profil vitrini.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
              <div className="font-bold text-sm text-foreground flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-500" />
                Özgün Makaleler
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                DergiPark kalitesinde ama hakem onayı beklemeden anında yayın imkanı.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
              <div className="font-bold text-sm text-foreground flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-500" />
                Kampüs Sözlüğü
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ekşi Sözlük tarzı özgür, dürüst ve isterseniz anonim forum girdileri.
              </p>
            </div>
          </div>
        </motion.section>

        {/* ─── 5. PLATFORMUN 5 TEMEL SÜTUNU ───────────────────────── */}
        <motion.section variants={itemVariants} className="space-y-8">
          <div className="text-center space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              ideora&apos;nın 5 Temel Alanı
            </h2>
            <p className="text-muted-foreground text-sm max-w-xl mx-auto leading-relaxed">
              Öğrencilerin akademik, sosyal ve projeye dayalı ihtiyaçları için tasarlanmış modüller.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {corePillars.map((feat, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl border border-border bg-card/40 hover:bg-card/75 transition-all duration-300 space-y-3 group flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${feat.iconBg}`}>
                    <feat.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-foreground group-hover:text-brand-primary transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
                <Link
                  href={feat.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline pt-2"
                >
                  <span>Sayfayı İncele</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ─── 6. GERÇEK İLETİŞİM BİLGİLERİ VE BAĞIMSIZLIK ─────────── */}
        <motion.section variants={itemVariants} className="p-8 rounded-2xl border border-rose-500/20 bg-rose-500/5 relative overflow-hidden space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                Bağımsız Öğrenci Girişimi Bildirisi
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                ideora, üniversite öğrencilerinin kendi emeğiyle geliştirdiği <strong>tamamen bağımsız ve %100 ücretsiz bir öğrenci projesidir</strong>. Üniversite Rektörlüğü, dekanlıklar veya herhangi bir resmi idari birim ile <strong>organik, resmi veya hukuki hiçbir bağı bulunmamaktadır</strong>.
              </p>
              <div className="pt-2 text-xs text-muted-foreground flex flex-wrap gap-4 border-t border-rose-500/10">
                <span>📧 E-Posta: <strong className="text-foreground">ideorasocial@gmail.com</strong></span>
                <span>📞 Tel / WhatsApp: <strong className="text-foreground">0542 262 88 30</strong></span>
                <span>👨‍💻 Kurucu / Geliştirici: <strong className="text-foreground">Ahmet Can Üzüm</strong></span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ─── 7. SSS HIZLI ERİŞİM VE CTA ──────────────────────────── */}
        <motion.section variants={itemVariants} className="text-center space-y-6 border-t border-border pt-12">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20">
            <Globe className="w-7 h-7" />
          </div>

          <div className="space-y-3 max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              Aklınızdaki Soruların Cevapları SSS Sayfamızda!
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Kayıt işlemleri, makale yayınlama, anonim forum gönderileri ve gizlilik koşulları hakkındaki tüm soruları derledik.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/sss"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-md text-sm text-center flex items-center justify-center gap-2"
            >
              <HelpCircle className="w-4 h-4" />
              Sıkça Sorulan Sorular (SSS) Sayfası
            </Link>
            <Link
              href="/ideora-nedir"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 transition-all border border-border text-sm text-center"
            >
              ideora Nedir? Rehberi
            </Link>
          </div>
        </motion.section>
      </motion.div>
    </div>
  );
}

function LightbulbIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </svg>
  );
}
