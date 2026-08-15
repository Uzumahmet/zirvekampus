'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/providers';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-modal';
import Link from 'next/link';
import {
  FileText, Briefcase, GraduationCap, Award, Languages, Sparkles,
  Plus, Trash2, Edit2, ExternalLink, Save, Loader2, Eye, Check, X, Tag
} from 'lucide-react';
import type { Deneyim, Egitim, Sertifika, Dil } from '@/types/database.types';
import type { Kullanici } from '@/types';
import { cn } from '@/lib/utils';

interface CvBilgileriFormProps {
  dbUser: Kullanici | null;
}

export default function CvBilgileriForm({ dbUser }: CvBilgileriFormProps) {
  const { firebaseUser } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [isSaving, setIsSaving] = useState(false);

  // States for lists
  const [experiences, setDeneyimler] = useState<Deneyim[]>(dbUser?.experiences || []);
  const [educations, setEgitimler] = useState<Egitim[]>(dbUser?.educations || []);
  const [certifications, setSertifikalar] = useState<Sertifika[]>(dbUser?.certifications || []);
  const [languages, setDiller] = useState<Dil[]>(dbUser?.languages || []);
  const [skills, setBeceriler] = useState<string[]>(dbUser?.skills || []);

  // Synchronize when dbUser changes
  useEffect(() => {
    if (dbUser) {
      setDeneyimler(dbUser.experiences || []);
      setEgitimler(dbUser.educations || []);
      setSertifikalar(dbUser.certifications || []);
      setDiller(dbUser.languages || []);
      setBeceriler(dbUser.skills || []);
    }
  }, [dbUser]);

  // Deneyim Form State
  const [showExpForm, setShowExpForm] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expSirket, setExpSirket] = useState('');
  const [expPozisyon, setExpPozisyon] = useState('');
  const [expIstihdam, setExpIstihdam] = useState('Tam Zamanlı');
  const [expBaslangic, setExpBaslangic] = useState('');
  const [expBitis, setExpBitis] = useState('');
  const [expDevamEdiyor, setExpDevamEdiyor] = useState(false);
  const [expKonum, setExpKonum] = useState('');
  const [expAciklama, setExpAciklama] = useState('');

  // Eğitim Form State
  const [showEduForm, setShowEduForm] = useState(false);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [eduOkul, setEduOkul] = useState('');
  const [eduBolum, setEduBolum] = useState('');
  const [eduDerece, setEduDerece] = useState('Lisans');
  const [eduBaslangic, setEduBaslangic] = useState('');
  const [eduBitis, setEduBitis] = useState('');
  const [eduDevamEdiyor, setEduDevamEdiyor] = useState(false);
  const [eduNot, setEduNot] = useState('');
  const [eduAciklama, setEduAciklama] = useState('');

  // Sertifika Form State
  const [showCertForm, setShowCertForm] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certKurum, setCertKurum] = useState('');
  const [certAd, setCertAd] = useState('');
  const [certTarih, setCertTarih] = useState('');
  const [certSonGecerlilik, setCertSonGecerlilik] = useState('');
  const [certSuresiz, setCertSuresiz] = useState(false);
  const [certUrl, setCertUrl] = useState('');
  const [certKimlikNo, setCertKimlikNo] = useState('');

  // Dil Form State
  const [showLangForm, setShowLangForm] = useState(false);
  const [editingLangId, setEditingLangId] = useState<string | null>(null);
  const [langAd, setLangAd] = useState('');
  const [langSeviye, setLangSeviye] = useState<Dil['seviye']>('C1');

  // Beceri Form State
  const [beceriInput, setBeceriInput] = useState('');

  // General Save Handler
  const handleSaveAll = async (overrideData?: {
    experiences?: Deneyim[];
    educations?: Egitim[];
    certifications?: Sertifika[];
    languages?: Dil[];
    skills?: string[];
  }) => {
    if (!firebaseUser) return;
    setIsSaving(true);

    const payload = {
      experiences: overrideData?.experiences ?? experiences,
      educations: overrideData?.educations ?? educations,
      certifications: overrideData?.certifications ?? certifications,
      languages: overrideData?.languages ?? languages,
      skills: overrideData?.skills ?? skills,
    };

    try {
      const res = await fetch('/api/user/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        try { sessionStorage.removeItem('zk_dbuser_cache'); } catch {}
        toast('CV bilgileriniz başarıyla kaydedildi!', 'success');
      } else {
        const json = await res.json();
        toast(json.error || 'Bilgiler kaydedilemedi.', 'error');
      }
    } catch (err) {
      console.error(err);
      toast('Bağlantı hatası oluştu.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // --- DENEYİM HANDLERS ---
  const handleOpenExpForm = (exp?: Deneyim) => {
    if (exp) {
      setEditingExpId(exp.id);
      setExpSirket(exp.company || exp.sirket || '');
      setExpPozisyon(exp.position || exp.pozisyon || '');
      setExpIstihdam(exp.istihdam_turu || 'Tam Zamanlı');
      setExpBaslangic(exp.baslangic || '');
      setExpBitis(exp.bitis || '');
      setExpDevamEdiyor(!exp.bitis);
      setExpKonum(exp.konum || '');
      setExpAciklama(exp.aciklama || '');
    } else {
      setEditingExpId(null);
      setExpSirket('');
      setExpPozisyon('');
      setExpIstihdam('Tam Zamanlı');
      setExpBaslangic('');
      setExpBitis('');
      setExpDevamEdiyor(false);
      setExpKonum('');
      setExpAciklama('');
    }
    setShowExpForm(true);
  };

  const handleSaveExp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expSirket.trim() || !expPozisyon.trim()) {
      toast('Şirket ve Pozisyon alanları zorunludur.', 'warning');
      return;
    }
    const newExp: Deneyim = {
      id: editingExpId || 'exp_' + Date.now(),
      sirket: expSirket.trim(),
      pozisyon: expPozisyon.trim(),
      istihdam_turu: expIstihdam,
      baslangic: expBaslangic,
      bitis: expDevamEdiyor ? null : expBitis || null,
      konum: expKonum.trim() || undefined,
      aciklama: expAciklama.trim() || undefined,
    };

    let updatedList: Deneyim[];
    if (editingExpId) {
      updatedList = experiences.map((item) => (item.id === editingExpId ? newExp : item));
    } else {
      updatedList = [newExp, ...experiences];
    }
    setDeneyimler(updatedList);
    setShowExpForm(false);
    handleSaveAll({ experiences: updatedList });
  };

  const handleDeleteExp = async (id: string) => {
    const ok = await confirm({
      title: 'Deneyimi Sil',
      message: 'Bu deneyim bilgisini silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!ok) return;
    const updatedList = experiences.filter((item) => item.id !== id);
    setDeneyimler(updatedList);
    handleSaveAll({ experiences: updatedList });
  };

  // --- EĞİTİM HANDLERS ---
  const handleOpenEduForm = (edu?: Egitim) => {
    if (edu) {
      setEditingEduId(edu.id);
      setEduOkul(edu.school || edu.okul || '');
      setEduBolum(edu.department || edu.bolum || '');
      setEduDerece(edu.derece || 'Lisans');
      setEduBaslangic(edu.baslangic || '');
      setEduBitis(edu.bitis || '');
      setEduDevamEdiyor(!edu.bitis);
      setEduNot(edu.not || '');
      setEduAciklama(edu.aciklama || '');
    } else {
      setEditingEduId(null);
      setEduOkul('');
      setEduBolum('');
      setEduDerece('Lisans');
      setEduBaslangic('');
      setEduBitis('');
      setEduDevamEdiyor(false);
      setEduNot('');
      setEduAciklama('');
    }
    setShowEduForm(true);
  };

  const handleSaveEdu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduOkul.trim() || !eduBolum.trim()) {
      toast('Okul ve Bölüm alanları zorunludur.', 'warning');
      return;
    }
    const newEdu: Egitim = {
      id: editingEduId || 'edu_' + Date.now(),
      okul: eduOkul.trim(),
      bolum: eduBolum.trim(),
      derece: eduDerece,
      baslangic: eduBaslangic,
      bitis: eduDevamEdiyor ? null : eduBitis || null,
      not: eduNot.trim() || undefined,
      aciklama: eduAciklama.trim() || undefined,
    };

    let updatedList: Egitim[];
    if (editingEduId) {
      updatedList = educations.map((item) => (item.id === editingEduId ? newEdu : item));
    } else {
      updatedList = [newEdu, ...educations];
    }
    setEgitimler(updatedList);
    setShowEduForm(false);
    handleSaveAll({ educations: updatedList });
  };

  const handleDeleteEdu = async (id: string) => {
    const ok = await confirm({
      title: 'Eğitimi Sil',
      message: 'Bu eğitim bilgisini silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!ok) return;
    const updatedList = educations.filter((item) => item.id !== id);
    setEgitimler(updatedList);
    handleSaveAll({ educations: updatedList });
  };

  // --- SERTİFİKA HANDLERS ---
  const handleOpenCertForm = (cert?: Sertifika) => {
    if (cert) {
      setEditingCertId(cert.id);
      setCertKurum(cert.issuer || cert.kurum || '');
      setCertAd(cert.name || cert.ad || '');
      setCertTarih(cert.tarih || '');
      setCertSonGecerlilik(cert.son_gecerlilik || '');
      setCertSuresiz(!cert.son_gecerlilik);
      setCertUrl(cert.url || '');
      setCertKimlikNo(cert.kimlik_no || '');
    } else {
      setEditingCertId(null);
      setCertKurum('');
      setCertAd('');
      setCertTarih('');
      setCertSonGecerlilik('');
      setCertSuresiz(false);
      setCertUrl('');
      setCertKimlikNo('');
    }
    setShowCertForm(true);
  };

  const handleSaveCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certKurum.trim() || !certAd.trim()) {
      toast('Kurum ve Sertifika Adı alanları zorunludur.', 'warning');
      return;
    }
    const newCert: Sertifika = {
      id: editingCertId || 'cert_' + Date.now(),
      kurum: certKurum.trim(),
      ad: certAd.trim(),
      tarih: certTarih,
      son_gecerlilik: certSuresiz ? null : certSonGecerlilik || null,
      url: certUrl.trim() || undefined,
      kimlik_no: certKimlikNo.trim() || undefined,
    };

    let updatedList: Sertifika[];
    if (editingCertId) {
      updatedList = certifications.map((item) => (item.id === editingCertId ? newCert : item));
    } else {
      updatedList = [newCert, ...certifications];
    }
    setSertifikalar(updatedList);
    setShowCertForm(false);
    handleSaveAll({ certifications: updatedList });
  };

  const handleDeleteCert = async (id: string) => {
    const ok = await confirm({
      title: 'Sertifikayı Sil',
      message: 'Bu sertifika bilgisini silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!ok) return;
    const updatedList = certifications.filter((item) => item.id !== id);
    setSertifikalar(updatedList);
    handleSaveAll({ certifications: updatedList });
  };

  // --- DİL HANDLERS ---
  const handleOpenLangForm = (lang?: Dil) => {
    if (lang) {
      setEditingLangId(lang.id);
      setLangAd(lang.name || lang.ad || '');
      setLangSeviye(lang.seviye);
    } else {
      setEditingLangId(null);
      setLangAd('');
      setLangSeviye('C1');
    }
    setShowLangForm(true);
  };

  const handleSaveLang = (e: React.FormEvent) => {
    e.preventDefault();
    if (!langAd.trim()) {
      toast('Dil adı boş olamaz.', 'warning');
      return;
    }
    const newLang: Dil = {
      id: editingLangId || 'lang_' + Date.now(),
      ad: langAd.trim(),
      seviye: langSeviye,
    };

    let updatedList: Dil[];
    if (editingLangId) {
      updatedList = languages.map((item) => (item.id === editingLangId ? newLang : item));
    } else {
      updatedList = [newLang, ...languages];
    }
    setDiller(updatedList);
    setShowLangForm(false);
    handleSaveAll({ languages: updatedList });
  };

  const handleDeleteLang = async (id: string) => {
    const ok = await confirm({
      title: 'Dili Sil',
      message: 'Bu dil bilgisini silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!ok) return;
    const updatedList = languages.filter((item) => item.id !== id);
    setDiller(updatedList);
    handleSaveAll({ languages: updatedList });
  };

  // --- BECERİ HANDLERS ---
  const handleAddBeceri = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const val = beceriInput.trim();
    if (!val) return;
    if (skills.includes(val)) {
      toast('Bu beceri zaten eklenmiş.', 'warning');
      setBeceriInput('');
      return;
    }
    const updated = [...skills, val];
    setBeceriler(updated);
    setBeceriInput('');
    handleSaveAll({ skills: updated });
  };

  const handleDeleteBeceri = (skillToRemove: string) => {
    const updated = skills.filter((s) => s !== skillToRemove);
    setBeceriler(updated);
    handleSaveAll({ skills: updated });
  };

  return (
    <div className="p-6 bg-card border border-border rounded-3xl space-y-8 shadow-sm">
      {/* Üst Bilgi ve CV Görüntüle Butonu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-primary" /> CV & Özgeçmiş Bilgileri
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Profili ve otomatik oluşturulacak CV sayfanızda görünecek deneyim, eğitim, sertifika ve beceri bilgilerinizi yönetin.
          </p>
        </div>

        {dbUser?.username && (
          <Link
            href={`/cv/${dbUser.username}`}
            target="_blank"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white text-xs font-bold shadow-glow-premium hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all"
          >
            <Eye className="w-4 h-4" />
            CV'mi Görüntüle / Paylaş
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </Link>
        )}
      </div>

      {/* 1. DENEYİMLER BÖLÜMÜ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-brand-primary" /> İş & Staj Deneyimleri
          </h3>
          <button
            type="button"
            onClick={() => handleOpenExpForm()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-semibold border border-border/60 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Yeni Deneyim Ekle
          </button>
        </div>

        {/* Deneyim Form Modal / Inline Form */}
        {showExpForm && (
          <form onSubmit={handleSaveExp} className="p-4 bg-secondary/20 border border-brand-primary/30 rounded-2xl space-y-4">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              {editingExpId ? 'Deneyimi Düzenle' : 'Yeni Deneyim Ekle'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Şirket / Kurum *</label>
                <input
                  type="text"
                  required
                  value={expSirket}
                  onChange={(e) => setExpSirket(e.target.value)}
                  placeholder="Örn: Trendyol, ASELSAN..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Pozisyon / Unvan *</label>
                <input
                  type="text"
                  required
                  value={expPozisyon}
                  onChange={(e) => setExpPozisyon(e.target.value)}
                  placeholder="Örn: Frontend Geliştirici, Stajyer..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">İstihdam Türü</label>
                <select
                  value={expIstihdam}
                  onChange={(e) => setExpIstihdam(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                >
                  <option value="Tam Zamanlı">Tam Zamanlı</option>
                  <option value="Yarı Zamanlı">Yarı Zamanlı</option>
                  <option value="Staj">Staj</option>
                  <option value="Serbest">Serbest (Freelance)</option>
                  <option value="Gönüllü">Gönüllü</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Konum</label>
                <input
                  type="text"
                  value={expKonum}
                  onChange={(e) => setExpKonum(e.target.value)}
                  placeholder="Örn: Kayseri, Hibrit..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Başlangıç Tarihi</label>
                <input
                  type="month"
                  value={expBaslangic}
                  onChange={(e) => setExpBaslangic(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Bitiş Tarihi</label>
                <input
                  type="month"
                  disabled={expDevamEdiyor}
                  value={expBitis}
                  onChange={(e) => setExpBitis(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary disabled:opacity-50"
                />
                <label className="flex items-center gap-2 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={expDevamEdiyor}
                    onChange={(e) => {
                      setExpDevamEdiyor(e.target.checked);
                      if (e.target.checked) setExpBitis('');
                    }}
                    className="rounded border-border text-brand-primary"
                  />
                  <span className="text-[11px] text-muted-foreground">Devam ediyor</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Açıklama / Sorumluluklar</label>
              <textarea
                rows={2}
                value={expAciklama}
                onChange={(e) => setExpAciklama(e.target.value)}
                placeholder="Yaptığınız projeler, kullandığınız teknolojiler..."
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExpForm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:bg-secondary transition-all"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all"
              >
                {editingExpId ? 'Güncelle' : 'Ekle'}
              </button>
            </div>
          </form>
        )}

        {/* Deneyim Listesi */}
        {experiences.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-3 px-4 bg-secondary/10 border border-border/40 rounded-xl">
            Henüz deneyim bilgisi eklenmedi.
          </p>
        ) : (
          <div className="space-y-2">
            {experiences.map((item) => (
              <div key={item.id} className="flex items-start justify-between p-3.5 bg-secondary/10 border border-border/60 rounded-2xl hover:border-border transition-all">
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.pozisyon}</h4>
                  <p className="text-[11px] text-muted-foreground font-medium">{item.sirket} • {item.istihdam_turu || 'Tam Zamanlı'}</p>
                  <p className="text-[10px] text-muted-foreground/80 mt-0.5">
                    {item.baslangic} – {item.bitis || 'Devam Ediyor'} {item.konum && `• 📍 ${item.konum}`}
                  </p>
                  {item.aciklama && <p className="text-[11px] text-foreground/80 mt-1.5">{item.aciklama}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenExpForm(item)}
                    className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="Düzenle"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteExp(item.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border/60 pt-6" />

      {/* 2. EĞİTİMLER BÖLÜMÜ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-brand-primary" /> Eğitim Bilgileri
          </h3>
          <button
            type="button"
            onClick={() => handleOpenEduForm()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-semibold border border-border/60 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Yeni Eğitim Ekle
          </button>
        </div>

        {/* Eğitim Form Modal / Inline Form */}
        {showEduForm && (
          <form onSubmit={handleSaveEdu} className="p-4 bg-secondary/20 border border-brand-primary/30 rounded-2xl space-y-4">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              {editingEduId ? 'Eğitimi Düzenle' : 'Yeni Eğitim Ekle'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Okul / Üniversite *</label>
                <input
                  type="text"
                  required
                  value={eduOkul}
                  onChange={(e) => setEduOkul(e.target.value)}
                  placeholder="Örn: Erciyes Üniversitesi..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Bölüm / Fakülte *</label>
                <input
                  type="text"
                  required
                  value={eduBolum}
                  onChange={(e) => setEduBolum(e.target.value)}
                  placeholder="Örn: Bilgisayar Mühendisliği..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Derece</label>
                <select
                  value={eduDerece}
                  onChange={(e) => setEduDerece(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                >
                  <option value="Lisans">Lisans</option>
                  <option value="Yüksek Lisans">Yüksek Lisans</option>
                  <option value="Doktora">Doktora</option>
                  <option value="Ön Lisans">Ön Lisans</option>
                  <option value="Lise">Lise</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Not Ortalaması / GPA</label>
                <input
                  type="text"
                  value={eduNot}
                  onChange={(e) => setEduNot(e.target.value)}
                  placeholder="Örn: 3.45 / 4.00"
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Başlangıç Yılı</label>
                <input
                  type="number"
                  placeholder="2020"
                  value={eduBaslangic}
                  onChange={(e) => setEduBaslangic(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Bitiş Yılı</label>
                <input
                  type="number"
                  placeholder="2024"
                  disabled={eduDevamEdiyor}
                  value={eduBitis}
                  onChange={(e) => setEduBitis(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary disabled:opacity-50"
                />
                <label className="flex items-center gap-2 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eduDevamEdiyor}
                    onChange={(e) => {
                      setEduDevamEdiyor(e.target.checked);
                      if (e.target.checked) setEduBitis('');
                    }}
                    className="rounded border-border text-brand-primary"
                  />
                  <span className="text-[11px] text-muted-foreground">Devam ediyor</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Açıklama</label>
              <textarea
                rows={2}
                value={eduAciklama}
                onChange={(e) => setEduAciklama(e.target.value)}
                placeholder="Kulüp faaliyetleri, başarılar..."
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEduForm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:bg-secondary transition-all"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all"
              >
                {editingEduId ? 'Güncelle' : 'Ekle'}
              </button>
            </div>
          </form>
        )}

        {/* Eğitim Listesi */}
        {educations.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-3 px-4 bg-secondary/10 border border-border/40 rounded-xl">
            Henüz eğitim bilgisi eklenmedi.
          </p>
        ) : (
          <div className="space-y-2">
            {educations.map((item) => (
              <div key={item.id} className="flex items-start justify-between p-3.5 bg-secondary/10 border border-border/60 rounded-2xl hover:border-border transition-all">
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.okul}</h4>
                  <p className="text-[11px] text-muted-foreground font-medium">{item.bolum} • {item.derece || 'Lisans'}</p>
                  <p className="text-[10px] text-muted-foreground/80 mt-0.5">
                    {item.baslangic} – {item.bitis || 'Devam Ediyor'} {item.not && `• Not: ${item.not}`}
                  </p>
                  {item.aciklama && <p className="text-[11px] text-foreground/80 mt-1.5">{item.aciklama}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEduForm(item)}
                    className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="Düzenle"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteEdu(item.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border/60 pt-6" />

      {/* 3. SERTİFİKALAR BÖLÜMÜ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-primary" /> Sertifikalar & Rozetler
          </h3>
          <button
            type="button"
            onClick={() => handleOpenCertForm()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-semibold border border-border/60 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Yeni Sertifika Ekle
          </button>
        </div>

        {/* Sertifika Form Modal / Inline Form */}
        {showCertForm && (
          <form onSubmit={handleSaveCert} className="p-4 bg-secondary/20 border border-brand-primary/30 rounded-2xl space-y-4">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              {editingCertId ? 'Sertifikayı Düzenle' : 'Yeni Sertifika Ekle'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Veren Kurum / Sağlayıcı *</label>
                <input
                  type="text"
                  required
                  value={certKurum}
                  onChange={(e) => setCertKurum(e.target.value)}
                  placeholder="Örn: Coursera, AWS, Udacity..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Sertifika Adı *</label>
                <input
                  type="text"
                  required
                  value={certAd}
                  onChange={(e) => setCertAd(e.target.value)}
                  placeholder="Örn: AWS Certified Solutions Architect..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Alınma Tarihi</label>
                <input
                  type="month"
                  value={certTarih}
                  onChange={(e) => setCertTarih(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Son Geçerlilik Tarihi</label>
                <input
                  type="month"
                  disabled={certSuresiz}
                  value={certSonGecerlilik}
                  onChange={(e) => setCertSonGecerlilik(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary disabled:opacity-50"
                />
                <label className="flex items-center gap-2 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={certSuresiz}
                    onChange={(e) => {
                      setCertSuresiz(e.target.checked);
                      if (e.target.checked) setCertSonGecerlilik('');
                    }}
                    className="rounded border-border text-brand-primary"
                  />
                  <span className="text-[11px] text-muted-foreground">Süresiz</span>
                </label>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Sertifika URL / Bağlantısı</label>
                <input
                  type="url"
                  value={certUrl}
                  onChange={(e) => setCertUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Sertifika Kimlik No (ID)</label>
                <input
                  type="text"
                  value={certKimlikNo}
                  onChange={(e) => setCertKimlikNo(e.target.value)}
                  placeholder="Örn: ABC-12345"
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCertForm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:bg-secondary transition-all"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all"
              >
                {editingCertId ? 'Güncelle' : 'Ekle'}
              </button>
            </div>
          </form>
        )}

        {/* Sertifika Listesi */}
        {certifications.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-3 px-4 bg-secondary/10 border border-border/40 rounded-xl">
            Henüz sertifika bilgisi eklenmedi.
          </p>
        ) : (
          <div className="space-y-2">
            {certifications.map((item) => (
              <div key={item.id} className="flex items-start justify-between p-3.5 bg-secondary/10 border border-border/60 rounded-2xl hover:border-border transition-all">
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.ad}</h4>
                  <p className="text-[11px] text-muted-foreground font-medium">{item.kurum}</p>
                  <p className="text-[10px] text-muted-foreground/80 mt-0.5">
                    Veriliş: {item.tarih || '-'} • Geçerlilik: {item.son_gecerlilik || 'Süresiz'} {item.kimlik_no && `• ID: ${item.kimlik_no}`}
                  </p>
                  {item.url && (
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-brand-primary hover:underline mt-1">
                      Sertifikayı Göster <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenCertForm(item)}
                    className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="Düzenle"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteCert(item.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border/60 pt-6" />

      {/* 4. DİLLER BÖLÜMÜ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Languages className="w-4 h-4 text-brand-primary" /> Yabancı Diller
          </h3>
          <button
            type="button"
            onClick={() => handleOpenLangForm()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-semibold border border-border/60 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Yeni Dil Ekle
          </button>
        </div>

        {/* Dil Form Modal / Inline Form */}
        {showLangForm && (
          <form onSubmit={handleSaveLang} className="p-4 bg-secondary/20 border border-brand-primary/30 rounded-2xl space-y-4">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              {editingLangId ? 'Dili Düzenle' : 'Yeni Dil Ekle'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Dil Adı *</label>
                <input
                  type="text"
                  required
                  value={langAd}
                  onChange={(e) => setLangAd(e.target.value)}
                  placeholder="Örn: İngilizce, Almanca..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Seviye *</label>
                <select
                  value={langSeviye}
                  onChange={(e) => setLangSeviye(e.target.value as Dil['seviye'])}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
                >
                  <option value="Ana Dil">Ana Dil</option>
                  <option value="C2">C2 - İleri Düzey / Yetkin</option>
                  <option value="C1">C1 - İleri Düzey</option>
                  <option value="B2">B2 - Orta-Üstü Düzey</option>
                  <option value="B1">B1 - Orta Düzey</option>
                  <option value="A2">A2 - Temel Düzey</option>
                  <option value="A1">A1 - Başlangıç Düzeyi</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLangForm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:bg-secondary transition-all"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all"
              >
                {editingLangId ? 'Güncelle' : 'Ekle'}
              </button>
            </div>
          </form>
        )}

        {/* Dil Listesi */}
        {languages.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-3 px-4 bg-secondary/10 border border-border/40 rounded-xl">
            Henüz dil bilgisi eklenmedi.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {languages.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-secondary/10 border border-border/60 rounded-2xl hover:border-border transition-all">
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.ad}</h4>
                  <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">{item.seviye}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenLangForm(item)}
                    className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="Düzenle"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteLang(item.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border/60 pt-6" />

      {/* 5. BECERİLER BÖLÜMÜ */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Tag className="w-4 h-4 text-brand-primary" /> Beceriler & Uzmanlıklar
        </h3>
        <p className="text-xs text-muted-foreground -mt-2">
          Teknik beceri veya yetkinliklerinizi yazıp Enter'a basarak ekleyin.
        </p>

        {/* Input Box */}
        <form onSubmit={handleAddBeceri} className="flex gap-2">
          <input
            type="text"
            value={beceriInput}
            onChange={(e) => setBeceriInput(e.target.value)}
            placeholder="Örn: React, Node.js, Python, Proje Yönetimi..."
            className="flex-1 px-3.5 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-brand-primary"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition-all flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Ekle
          </button>
        </form>

        {/* Skill Chips */}
        {skills.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-3 px-4 bg-secondary/10 border border-border/40 rounded-xl">
            Henüz beceri eklenmedi.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold group transition-all"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleDeleteBeceri(skill)}
                  className="hover:text-destructive transition-colors p-0.5 rounded"
                  title="Kaldır"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Kaydet Alt Çubuğu */}
      <div className="border-t border-border pt-6 flex justify-end">
        <button
          type="button"
          onClick={() => handleSaveAll()}
          disabled={isSaving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white text-xs font-bold shadow-glow-premium hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          CV Bilgilerini Kaydet
        </button>
      </div>
    </div>
  );
}
