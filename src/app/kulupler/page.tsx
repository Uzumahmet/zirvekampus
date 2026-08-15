'use client';

import { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useAuth } from '@/app/providers';
import { 
  Users, Search, PlusCircle, Compass, Shield, ArrowRight, Loader2,
  Check, AlertCircle, Camera, Trash2, Building2, Filter, Sparkles, Image as ImageIcon
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { uploadFileToServer } from '@/lib/upload-helper';

interface Club {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  university: string | null;
  category: string | null;
  vision: string | null;
  member_count: number;
  president: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

const PRESET_CATEGORIES = [
  'Tüm Kategoriler',
  'Yazılım & Teknoloji',
  'Girişimcilik & İnovasyon',
  'Mühendislik & Havacılık',
  'Kültür & Sanat',
  'Kariyer & İş Dünyası',
  'Spor & Doğa',
  'Sosyal Sorumluluk',
  'Bilim & Araştırma',
  'Genel'
];

const PRESET_UNIVERSITIES = [
  'Tüm Üniversiteler',
  'İstanbul Teknik Üniversitesi',
  'Orta Doğu Teknik Üniversitesi',
  'Boğaziçi Üniversitesi',
  'Yıldız Teknik Üniversitesi',
  'Bilkent Üniversitesi',
  'Sabancı Üniversitesi',
  'Koç Üniversitesi',
  'Hacettepe Üniversitesi',
  'Ege Üniversitesi',
  'Dokuz Eylül Üniversitesi',
  'Marmara Üniversitesi',
  'Ankara Üniversitesi',
  'İstanbul Üniversitesi',
  'Gebze Teknik Üniversitesi',
  'Diğer'
];

export default function KuluplerPage() {
  const { firebaseUser, isAuthenticated } = useAuth();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('Tüm Üniversiteler');
  const [selectedCategory, setSelectedCategory] = useState('Tüm Kategoriler');
  const [dbUniversities, setDbUniversities] = useState<string[]>([]);
  const [dbCategories, setDbCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Yeni Kulüp Modal Eyaletleri
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newClubName, setNewClubName] = useState('');
  const [newClubUniversity, setNewClubUniversity] = useState('İstanbul Teknik Üniversitesi');
  const [newClubCategory, setNewClubCategory] = useState('Yazılım & Teknoloji');
  const [newClubVision, setNewClubVision] = useState('');
  const [newClubDesc, setNewClubDesc] = useState('');
  const [newClubLogo, setNewClubLogo] = useState('');
  const [newClubBanner, setNewClubBanner] = useState('');
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  // Logo & Banner Yükleme Eyaletleri
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [uploadProgressLogo, setUploadProgressLogo] = useState<number | null>(null);

  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [uploadProgressBanner, setUploadProgressBanner] = useState<number | null>(null);

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    if (file.size > 3 * 1024 * 1024) { setModalError('Logo dosyası 3MB\'dan küçük olmalıdır.'); return; }
    if (!file.type.startsWith('image/')) { setModalError('Lütfen geçerli bir resim dosyası seçin.'); return; }

    setIsUploadingLogo(true);
    setUploadProgressLogo(10);
    setModalError('');

    try {
      const url = await uploadFileToServer(file, firebaseUser.idToken, 'clubs', (pct) => {
        setUploadProgressLogo(pct);
      });
      setNewClubLogo(url);
    } catch (err: any) {
      console.error('Logo yükleme hatası:', err);
      setModalError('Görsel yüklenemedi: ' + (err?.message || 'Bilinmeyen hata'));
    } finally {
      setIsUploadingLogo(false);
      setUploadProgressLogo(null);
    }
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    if (file.size > 5 * 1024 * 1024) { setModalError('Kapak resmi 5MB\'dan küçük olmalıdır.'); return; }
    if (!file.type.startsWith('image/')) { setModalError('Lütfen geçerli bir resim dosyası seçin.'); return; }

    setIsUploadingBanner(true);
    setUploadProgressBanner(10);
    setModalError('');

    try {
      const url = await uploadFileToServer(file, firebaseUser.idToken, 'clubs', (pct) => {
        setUploadProgressBanner(pct);
      });
      setNewClubBanner(url);
    } catch (err: any) {
      console.error('Kapak resmi yükleme hatası:', err);
      setModalError('Kapak resmi yüklenemedi: ' + (err?.message || 'Bilinmeyen hata'));
    } finally {
      setIsUploadingBanner(false);
      setUploadProgressBanner(null);
    }
  };

  useEffect(() => {
    fetchClubs();
  }, [searchQuery, selectedUniversity, selectedCategory]);

  const fetchClubs = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (selectedUniversity !== 'Tüm Üniversiteler') params.append('university', selectedUniversity);
      if (selectedCategory !== 'Tüm Kategoriler') params.append('category', selectedCategory);

      const res = await fetch(`/api/clubs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setClubs(data.clubs || []);
        if (data.universities?.length) setDbUniversities(data.universities);
        if (data.categories?.length) setDbCategories(data.categories);
      }
    } catch (e) {
      console.error('Kulüpler yüklenemedi:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');

    if (!newClubName.trim()) {
      setModalError('Kulüp ismi zorunludur.');
      return;
    }

    startTransition(async () => {
      try {
        const idToken = firebaseUser?.idToken;
        const res = await fetch('/api/clubs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            name: newClubName,
            university: newClubUniversity,
            category: newClubCategory,
            vision: newClubVision,
            description: newClubDesc,
            logoUrl: newClubLogo,
            bannerUrl: newClubBanner,
          }),
        });

        const data = await res.json();
        if (res.ok) {
          setModalSuccess('Kulübünüz başarıyla kuruldu! Yönlendiriliyorsunuz...');
          setTimeout(() => {
            window.location.href = `/kulup/${data.club.slug}`;
          }, 1200);
        } else {
          setModalError(data.error || 'Kulüp kurulamadı.');
        }
      } catch (err) {
        setModalError('Sunucu bağlantı hatası oluştu.');
      }
    });
  };

  // Üniversite ve Kategori Seçeneklerini Birleştirme
  const combinedUniversities = Array.from(new Set([...PRESET_UNIVERSITIES, ...dbUniversities]));
  const combinedCategories = Array.from(new Set([...PRESET_CATEGORIES, ...dbCategories]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24 space-y-8">
      {/* Üst Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border/60 pb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            Öğrenci Kulüpleri & Topluluklar
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 max-w-2xl">
            ideora'daki üniversite kulüplerini keşfedin, LinkedIn tarzı resmi şirket sayfalarını inceleyin, etkinliklere katılarak yeni projelere dahil olun.
          </p>
        </div>

        {isAuthenticated && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold shadow-lg shadow-brand-primary/10 shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Yeni Kulüp Kur
          </button>
        )}
      </div>

      {/* Arama ve Filtreleme Barı */}
      <div className="bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          {/* Arama Çubuğu */}
          <div className="relative md:col-span-6">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kulüp adı veya açıklama ile ara..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary transition-all"
            />
          </div>

          {/* Üniversite Filtresi */}
          <div className="relative md:col-span-3">
            <Building2 className="absolute left-3.5 top-3 w-4 h-4 text-muted-foreground pointer-events-none" />
            <select
              value={selectedUniversity}
              onChange={(e) => setSelectedUniversity(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary transition-all appearance-none cursor-pointer text-foreground"
            >
              {combinedUniversities.map((uni) => (
                <option key={uni} value={uni}>{uni}</option>
              ))}
            </select>
          </div>

          {/* Kategori Filtresi */}
          <div className="relative md:col-span-3">
            <Filter className="absolute left-3.5 top-3 w-4 h-4 text-muted-foreground pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary transition-all appearance-none cursor-pointer text-foreground"
            >
              {combinedCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Aktif Filtre Bilgisi */}
        {(selectedUniversity !== 'Tüm Üniversiteler' || selectedCategory !== 'Tüm Kategoriler' || searchQuery) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40 text-xs">
            <span className="text-muted-foreground font-medium">Aktif Filtreler:</span>
            {searchQuery && (
              <span className="px-2.5 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-semibold border border-brand-primary/20">
                "{searchQuery}"
              </span>
            )}
            {selectedUniversity !== 'Tüm Üniversiteler' && (
              <span className="px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 text-[11px] font-semibold border border-blue-500/20">
                🎓 {selectedUniversity}
              </span>
            )}
            {selectedCategory !== 'Tüm Kategoriler' && (
              <span className="px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-600 text-[11px] font-semibold border border-purple-500/20">
                🏷️ {selectedCategory}
              </span>
            )}
            <button
              onClick={() => { setSearchQuery(''); setSelectedUniversity('Tüm Üniversiteler'); setSelectedCategory('Tüm Kategoriler'); }}
              className="text-xs text-muted-foreground hover:text-foreground underline ml-auto"
            >
              Filtreleri Temizle
            </button>
          </div>
        )}
      </div>

      {/* Kulüpler Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
          <p className="text-xs text-muted-foreground font-medium">Kulüpler yükleniyor...</p>
        </div>
      ) : clubs.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-3xl space-y-3">
          <Compass className="w-10 h-10 text-muted-foreground mx-auto" />
          <p className="text-sm font-semibold text-foreground">Aradığınız kriterlere uygun bir kulüp bulunamadı.</p>
          <p className="text-xs text-muted-foreground">Filtreleri değiştirebilir veya kendi kulübünüzü kurabilirsiniz.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clubs.map((club) => {
            const hasLogo = !!club.logo_url;
            const hasBanner = !!club.banner_url;
            return (
              <Link
                key={club.id}
                href={`/kulup/${club.slug}`}
                className="group flex flex-col justify-between bg-card border border-border rounded-3xl hover:border-border/80 hover:shadow-lg transition-all duration-300 relative overflow-hidden"
              >
                {/* Banner / Kapak Alanı */}
                <div className="relative h-28 w-full bg-gradient-to-r from-blue-900/40 via-purple-900/40 to-slate-900/60 overflow-hidden border-b border-border/40">
                  {hasBanner ? (
                    <Image src={club.banner_url!} alt={club.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-tr from-brand-primary/20 via-purple-500/10 to-transparent" />
                  )}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-bold text-white border border-white/10">
                    <Users className="w-3 h-3 text-brand-primary" /> {club.member_count} Üye
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between -mt-10 relative z-10">
                  <div className="space-y-3">
                    {/* Logo & Başlık */}
                    <div className="flex items-end gap-3.5">
                      {hasLogo ? (
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-background shadow-lg bg-card shrink-0">
                          <Image src={club.logo_url!} alt={club.name} fill sizes="64px" className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-secondary border-2 border-background shadow-lg flex items-center justify-center text-lg font-black text-brand-primary shrink-0">
                          {club.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 pb-1">
                        <h3 className="font-black text-base text-foreground group-hover:text-brand-primary transition-colors line-clamp-1">
                          {club.name}
                        </h3>
                        {club.category && (
                          <span className="inline-block text-[10px] font-bold text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-full mt-0.5">
                            {club.category}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Üniversite Etiketi */}
                    {club.university && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-muted-foreground/70 shrink-0" />
                        <span className="truncate">{club.university}</span>
                      </p>
                    )}

                    {/* Kulüp Vizyonu */}
                    {club.vision && (
                      <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-relaxed bg-secondary/30 p-3 rounded-2xl border border-border/40 italic">
                        "{club.vision}"
                      </p>
                    )}

                    {/* Açıklama */}
                    {club.description && !club.vision && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {club.description}
                      </p>
                    )}
                  </div>

                  {/* Alt Kısım - Başkan ve İleri Butonu */}
                  <div className="flex items-center justify-between border-t border-border/40 pt-4 mt-4">
                    {club.president ? (
                      <div className="flex items-center gap-2 overflow-hidden">
                        {club.president.avatar_url ? (
                          <div className="relative w-6 h-6 rounded-full overflow-hidden border border-border shrink-0">
                            <Image src={club.president.avatar_url} alt="Başkan" fill sizes="24px" className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-[9px] font-bold text-muted-foreground border border-border shrink-0">
                            {club.president.username.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider leading-none">Kulüp Başkanı</p>
                          <p className="text-[10px] font-semibold text-foreground truncate mt-0.5">
                            @{club.president.username}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        <Shield className="w-3 h-3" /> Başkan Aranıyor
                      </div>
                    )}

                    <div className="flex items-center gap-1 text-[11px] font-bold text-brand-primary opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Kulübe Git</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* KULÜP KURMA MODALI */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-card border border-border rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 my-8 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <PlusCircle className="w-4.5 h-4.5 text-brand-primary" /> Yeni Kulüp Kurun
              </h2>
              <button
                onClick={() => { setShowCreateModal(false); setModalError(''); setModalSuccess(''); }}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {modalError}
              </div>
            )}

            {modalSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold rounded-xl flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" /> {modalSuccess}
              </div>
            )}

            <form onSubmit={handleCreateClub} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Kulüp İsmi *
                </label>
                <input
                  type="text"
                  required
                  value={newClubName}
                  onChange={(e) => setNewClubName(e.target.value)}
                  placeholder="Örn: Yapay Zeka ve Robotik Kulübü"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Üniversite
                  </label>
                  <select
                    value={newClubUniversity}
                    onChange={(e) => setNewClubUniversity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary text-foreground"
                  >
                    {PRESET_UNIVERSITIES.filter(u => u !== 'Tüm Üniversiteler').map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={newClubCategory}
                    onChange={(e) => setNewClubCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary text-foreground"
                  >
                    {PRESET_CATEGORIES.filter(c => c !== 'Tüm Kategoriler').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Kulüp Vizyonu (Slogan)
                </label>
                <input
                  type="text"
                  value={newClubVision}
                  onChange={(e) => setNewClubVision(e.target.value)}
                  placeholder="Örn: Geleceğin teknolojilerini kampüste inşa ediyoruz."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Kulüp Açıklaması
                </label>
                <textarea
                  value={newClubDesc}
                  onChange={(e) => setNewClubDesc(e.target.value)}
                  placeholder="Kulübün amaçları, vizyonu ve hedefleri..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/60 border border-border text-xs focus:outline-none focus:border-brand-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Logo */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Kulüp Logosu
                  </label>
                  {newClubLogo ? (
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-border group bg-secondary">
                      <Image src={newClubLogo} alt="Logo Önizleme" fill sizes="80px" className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewClubLogo('')}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white hover:text-red-500 transition-all font-bold text-xs gap-1"
                      >
                        <Trash2 className="w-4 h-4" /> Kaldır
                      </button>
                    </div>
                  ) : isUploadingLogo ? (
                    <div className="w-20 h-20 rounded-2xl border border-dashed border-border/80 bg-secondary/20 flex flex-col items-center justify-center gap-1.5">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
                      <span className="text-[9px] font-bold text-muted-foreground">
                        {uploadProgressLogo ? `${Math.round(uploadProgressLogo)}%` : 'Yükleniyor'}
                      </span>
                    </div>
                  ) : (
                    <label className="w-20 h-20 rounded-2xl border border-dashed border-border hover:border-brand-primary cursor-pointer flex flex-col items-center justify-center gap-1 hover:bg-secondary/35 transition-all">
                      <Camera className="w-4 h-4 text-muted-foreground" />
                      <span className="text-[10px] font-bold text-muted-foreground">Logo Yükle</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadLogo}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Banner / Kapak Görseli */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Kapak Resmi (Banner)
                  </label>
                  {newClubBanner ? (
                    <div className="relative h-20 rounded-2xl overflow-hidden border border-border group bg-secondary w-full">
                      <Image src={newClubBanner} alt="Banner Önizleme" fill sizes="200px" className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewClubBanner('')}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white hover:text-red-500 transition-all font-bold text-xs gap-1"
                      >
                        <Trash2 className="w-4 h-4" /> Kaldır
                      </button>
                    </div>
                  ) : isUploadingBanner ? (
                    <div className="h-20 rounded-2xl border border-dashed border-border/80 bg-secondary/20 flex flex-col items-center justify-center gap-1.5 w-full">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
                      <span className="text-[9px] font-bold text-muted-foreground">
                        {uploadProgressBanner ? `${Math.round(uploadProgressBanner)}%` : 'Yükleniyor'}
                      </span>
                    </div>
                  ) : (
                    <label className="h-20 rounded-2xl border border-dashed border-border hover:border-brand-primary cursor-pointer flex flex-col items-center justify-center gap-1 hover:bg-secondary/35 transition-all w-full">
                      <ImageIcon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-[10px] font-bold text-muted-foreground">Kapak Resmi</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBanner}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setModalError(''); setModalSuccess(''); }}
                  className="px-4 py-2.5 rounded-xl hover:bg-secondary text-xs font-bold transition-all"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold shadow-md shadow-brand-primary/10"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Kulübü Kur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
