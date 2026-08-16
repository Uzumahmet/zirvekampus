import Link from 'next/link';
import Image from 'next/image';
import { Github, Twitter, Instagram, Heart } from 'lucide-react';

const footerLinks = {
  platform: [
    { href: '/makale', label: 'Makaleler' },
    { href: '/kesfet', label: 'Keşfet' },
    { href: '/forum', label: 'Kampüs Forum' },
    { href: '/kulupler', label: 'Kulüpler' },
    { href: '/projeler', label: 'Projeler' },
    { href: '/basvuru', label: 'Yazar Ol' },
  ],
  topluluk: [
    { href: '/hakkimizda', label: 'Hakkımızda' },
    { href: '/sss', label: 'Sıkça Sorulan Sorular (SSS)' },
    { href: '/iletisim', label: 'İletişim' },
    { href: '/sozlesmeler/kullanici-sozlesmesi', label: 'Kullanıcı Sözleşmesi' },
    { href: '/sozlesmeler/kvkk', label: 'KVKK Aydınlatma Metni' },
    { href: '/sozlesmeler/gizlilik-politikasi', label: 'Gizlilik Politikası' },
  ],
};

export default function Footer() {
  return (
    <footer className="hidden md:block border-t border-border bg-card/50 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          {/* Marka */}
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <img
                src="/logo.png"
                alt="ideora"
                className="h-8 w-auto object-contain"
              />
              <span className="font-bold text-lg text-foreground">
                ideora
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed mb-4">
              ideora öğrenciler için bağımsız bir makale okuma, yazar keşfetme 
              ve kampüs tartışma platformudur. Bilgi üret, fikir paylaş.
            </p>
            <p className="text-[10px] text-muted-foreground/60 leading-normal max-w-xs border-l border-border/80 pl-3">
              ⚠️ Bu bağımsız bir öğrenci projesidir. Üniversite rektörlüğü veya idari birimleriyle resmi veya organik hiçbir bağı bulunmamaktadır.
            </p>
            <div className="flex items-center justify-between gap-4 mt-5 max-w-sm">
              <div className="flex items-center gap-3">
                <a href="#" className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" aria-label="Twitter">
                  <Twitter className="w-4 h-4" />
                </a>
                <a href="#" className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" aria-label="Instagram">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href="#" className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" aria-label="GitHub">
                  <Github className="w-4 h-4" />
                </a>
              </div>

              {/* Logo Görsellerimiz */}
              <div className="flex items-center gap-3 border-l border-border/80 pl-3">
                <Image
                  src="/logo.png"
                  alt="ideora"
                  width={28}
                  height={28}
                  className="h-7 w-auto object-contain opacity-70 hover:opacity-100 transition-opacity"
                />
                <Image
                  src="/logo2.png"
                  alt="ideora"
                  width={28}
                  height={28}
                  className="h-7 w-auto object-contain opacity-70 hover:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>

          {/* Platform Linkleri */}
          <div>
            <h3 className="font-semibold text-sm mb-4">Platform</h3>
            <ul className="flex flex-col gap-3">
              {footerLinks.platform.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground hover:text-brand-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Topluluk Linkleri */}
          <div>
            <h3 className="font-semibold text-sm mb-4">Topluluk</h3>
            <ul className="flex flex-col gap-3">
              {footerLinks.topluluk.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground hover:text-brand-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Alt Çizgi */}
        <div className="border-t border-border mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} ideora. Tüm hakları saklıdır.
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            ideora bağımsız bir öğrenci projesidir
            <Heart className="w-3 h-3 text-brand-primary fill-brand-primary ml-1" />
          </p>
        </div>
      </div>
    </footer>
  );
}
