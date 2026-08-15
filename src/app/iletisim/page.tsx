'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mail, 
  Phone, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  ShieldAlert, 
  Copy, 
  Check, 
  Clock, 
  MessageCircle, 
  Sparkles,
  HelpCircle,
  ChevronDown
} from 'lucide-react';

export default function IletisimPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Genel Bilgi & Öneri');
  const [message, setMessage] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [copiedType, setCopiedType] = useState<'email' | 'phone' | null>(null);

  const handleCopy = (text: string, type: 'email' | 'phone') => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Lütfen zorunlu alanları (Ad Soyad, E-posta, Mesaj) doldurun.');
      return;
    }

    if (!email.includes('@') || !email.includes('.')) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    if (message.length < 15) {
      setError('Mesajınız en az 15 karakter olmalıdır.');
      return;
    }

    setIsLoading(true);
    setError('');

    // Form gönderim simülasyonu
    setTimeout(() => {
      setIsLoading(false);
      setSuccess(true);
      setName('');
      setEmail('');
      setPhone('');
      setCategory('Genel Bilgi & Öneri');
      setMessage('');
    }, 1200);
  };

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
      transition: { type: 'spring', stiffness: 95, damping: 14 },
    },
  };

  const faqs = [
    {
      q: 'Yazar başvurusu yapmak için ne yapmalıyım?',
      a: 'İletişim formundan "Yazar / İçerik Başvurusu" kategorisini seçerek yazı alanlarınızı ve örnek çalışmanızı bizimle paylaşabilir veya doğrudan Yazar Başvuru sayfamızı kullanabilirsiniz.',
    },
    {
      q: 'Kulübümüzü ideora platformuna nasıl ekleyebiliriz?',
      a: 'Kulüp yönetim kurulunuz adında ideorasocial@gmail.com adresine mail atabilir veya telefon numaramız üzerinden WhatsApp aracılığıyla kulüp bilgilerinizi iletebilirsiniz.',
    },
    {
      q: 'Resmi üniversite idaresi ile bir bağınız var mı?',
      a: 'Hayır, ideora tamamen bağımsız bir öğrenci girişimidir. Ders notları, sınav sistemleri (OBİSİS, ERUDEM vb.) ve resmi idari işlemler için lütfen üniversitenizin resmi kanallarını kullanın.',
    },
  ];

  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-16">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-12"
      >
        {/* ─── HERO BAŞLIK ────────────────────────────────────── */}
        <motion.section variants={itemVariants} className="text-center space-y-4 pt-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary border border-border text-xs font-semibold tracking-wide text-brand-primary">
            <Mail className="w-4 h-4 text-brand-primary" />
            <span>7/24 BİZE ULAŞIN</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground tracking-tight">
            İletişime Geçin
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Görüş, öneri, kulüp işbirlikleri, yazar başvuruları veya teknik sorularınız için ekibimize dilediğiniz an ulaşabilirsiniz.
          </p>
        </motion.section>

        {/* ─── KART DÜZENİ (İLETİŞİM BİLGİLERİ + FORM) ───────────── */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* İletişim Bilgileri (5 Sütun) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-6">
              <h2 className="font-bold text-lg text-foreground pb-4 border-b border-border flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Doğrudan İletişim Kanalları
              </h2>

              <div className="space-y-5">
                {/* E-POSTA ADRESİ */}
                <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2 group hover:border-brand-primary/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-rose-500" />
                      E-Posta Adresi
                    </span>
                    <button
                      onClick={() => handleCopy('ideorasocial@gmail.com', 'email')}
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 p-1 rounded-md hover:bg-secondary transition-colors"
                      title="E-postayı Kopyala"
                    >
                      {copiedType === 'email' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500 font-medium">Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href="mailto:ideorasocial@gmail.com"
                    className="text-base font-bold text-foreground hover:text-brand-primary transition-colors block break-all"
                  >
                    ideorasocial@gmail.com
                  </a>
                  <p className="text-[11px] text-muted-foreground">
                    Genel sorular, sponsorluk, basın ve resmi talepleriniz için.
                  </p>
                </div>

                {/* TELEFON & WHATSAPP */}
                <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2 group hover:border-emerald-500/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-emerald-500" />
                      Telefon & WhatsApp
                    </span>
                    <button
                      onClick={() => handleCopy('05422628830', 'phone')}
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 p-1 rounded-md hover:bg-secondary transition-colors"
                      title="Numarayı Kopyala"
                    >
                      {copiedType === 'phone' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500 font-medium">Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href="tel:05422628830"
                      className="text-base font-bold text-foreground hover:text-emerald-500 transition-colors"
                    >
                      0542 262 88 30
                    </a>
                    <a
                      href="https://wa.me/905422628830"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-medium hover:bg-emerald-500/20 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Sohbet
                    </a>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Hızlı mesajlaşma ve telefon aramaları için aktif iletişim hattı.
                  </p>
                </div>

                {/* ÇALIŞMA BİLGİSİ */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border/60 text-xs text-muted-foreground">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Dijital platformumuzda mesajlar en geç <strong>24 saat</strong> içerisinde yanıtlanır.</span>
                </div>
              </div>
            </div>

            {/* Bağımsızlık Bilgilendirme */}
            <div className="p-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 space-y-2">
              <h3 className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                Önemli Bağımsızlık Uyarısı
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                ideora bağımsız bir öğrenci projesidir. Üniversite rektörlükleri, ders notu sistemleri veya resmi öğrenci işleri ile ilgili konularda lütfen ilgili üniversite birimleri ile doğrudan temas kurun.
              </p>
            </div>
          </div>

          {/* İletişim Formu (7 Sütun) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Platform Hakkında (5651 sayılı Kanun Tanıtıcı Bilgisi) */}
            <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-2">
              <h2 className="font-bold text-base text-foreground">Platform Hakkında</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                ideora, Ahmet Can Üzüm tarafından geliştirilen ve işletilen bağımsız bir öğrenci platformudur. Tüm sorularınız ve yasal başvurularınız için: ideorasocial@gmail.com
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl border border-border bg-card/60 shadow-lg shadow-black/5 relative overflow-hidden">
              <AnimatePresence mode="wait">
                {!success ? (
                  <motion.form
                    key="contact-form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    <div className="space-y-1">
                      <h2 className="text-xl font-bold text-foreground">Bize Mesaj Gönderin</h2>
                      <p className="text-xs text-muted-foreground">
                        Formu doldurarak mesajınızı doğrudan yöneticilerimize iletebilirsiniz.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Ad Soyad */}
                      <div className="space-y-1.5">
                        <label htmlFor="name" className="text-xs font-medium text-foreground flex items-center justify-between">
                          <span>Ad Soyad</span>
                          <span className="text-rose-500 text-[10px]">*zorunlu</span>
                        </label>
                        <input
                          id="name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Ahmet Yılmaz"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                          required
                        />
                      </div>

                      {/* E-posta */}
                      <div className="space-y-1.5">
                        <label htmlFor="email" className="text-xs font-medium text-foreground flex items-center justify-between">
                          <span>E-posta Adresi</span>
                          <span className="text-rose-500 text-[10px]">*zorunlu</span>
                        </label>
                        <input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="ornek@domain.com"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Telefon (İsteğe Bağlı) */}
                      <div className="space-y-1.5">
                        <label htmlFor="phone" className="text-xs font-medium text-foreground">
                          Telefon Numarası <span className="text-muted-foreground text-[10px]">(opsiyonel)</span>
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="05XX XXX XX XX"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                        />
                      </div>

                      {/* Konu / Kategori */}
                      <div className="space-y-1.5">
                        <label htmlFor="category" className="text-xs font-medium text-foreground">
                          Konu Kategorisi
                        </label>
                        <select
                          id="category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                        >
                          <option value="Genel Bilgi & Öneri">Genel Bilgi & Öneri</option>
                          <option value="Yazar / İçerik Başvurusu">Yazar / İçerik Başvurusu</option>
                          <option value="Kulüp İşbirliği & Etkinlikler">Kulüp İşbirliği & Etkinlikler</option>
                          <option value="Teknik Destek & Hata Bildirimi">Teknik Destek & Hata Bildirimi</option>
                          <option value="Sponsorluk & Reklam">Sponsorluk & Reklam</option>
                        </select>
                      </div>
                    </div>

                    {/* Mesaj */}
                    <div className="space-y-1.5">
                      <label htmlFor="message" className="text-xs font-medium text-foreground flex items-center justify-between">
                        <span>Mesajınız</span>
                        <span className="text-rose-500 text-[10px]">*zorunlu (en az 15 karakter)</span>
                      </label>
                      <textarea
                        id="message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="İletmek istediğiniz mesajınızı detaylıca yazabilirsiniz..."
                        rows={4}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                        required
                      />
                    </div>

                    {/* Hata Mesajı */}
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-500 text-xs flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                      </motion.div>
                    )}

                    {/* Gönder Butonu */}
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/95 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/10 text-sm"
                    >
                      {isLoading ? (
                        <>
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                            className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full"
                          />
                          <span>Mesaj Gönderiliyor...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Mesajı Gönder</span>
                        </>
                      )}
                    </button>
                  </motion.form>
                ) : (
                  <motion.div
                    key="success-message"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-12 flex flex-col items-center text-center space-y-4"
                  >
                    <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shadow-md">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-extrabold text-2xl text-foreground">Mesajınız İletildi!</h3>
                      <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                        Bizimle iletişime geçtiğiniz için teşekkür ederiz. İlgili ekibimiz en kısa süre içerisinde e-posta adresiniz üzerinden geri dönüş sağlayacaktır.
                      </p>
                    </div>
                    <button
                      onClick={() => setSuccess(false)}
                      className="px-6 py-2.5 rounded-xl bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 border border-border transition-colors text-xs"
                    >
                      Yeni Bir Mesaj Gönder
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* ─── HIZLI SSS BÖLÜMÜ ─────────────────────────────────── */}
        <motion.section variants={itemVariants} className="border-t border-border pt-12 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-extrabold text-foreground flex items-center justify-center gap-2">
              <HelpCircle className="w-5 h-5 text-brand-primary" />
              Sıkça Sorulan Sorular
            </h2>
            <p className="text-xs text-muted-foreground">
              İletişime geçmeden önce hızlı yanıt almak isteyebileceğiniz sorular.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-card/40 overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left font-semibold text-sm text-foreground flex items-center justify-between gap-4 hover:bg-secondary/30 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="px-5 pb-4 text-xs text-muted-foreground leading-relaxed border-t border-border/40 pt-3">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.section>
      </motion.div>
    </div>
  );
}
