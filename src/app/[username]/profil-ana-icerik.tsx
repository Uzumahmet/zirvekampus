'use client';

import { useState, useTransition, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, Users, BookOpen, Eye, UserPlus, UserMinus,
  Settings, Check, X, Calendar, TrendingUp, FolderHeart, Bookmark, MessageSquare, Plus, Share2, Globe, Lock, Loader2,
  Repeat, Trash2, Image as ImageIcon, Flag, Edit2, MoreVertical,
  Briefcase, GraduationCap, Award, Languages, Link2, ExternalLink, FileText
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import { useAuth } from '@/app/providers';
import type { Kullanici, MakaleWithAuthor } from '@/types';
import type { KampüsSpotVideo } from '@/types/video';
import { MainFeedVideoCard } from '@/components/video/main-feed-video-card';
import PostCreateForm from '@/components/shared/post-create-form';

import PostDescription from '@/components/shared/post-description';
import { useModals } from '@/context/modal-context';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-modal';
import PostOptionsMenu from '@/components/shared/post-options-menu';
import { FeedVideo } from '@/components/video/feed-video';


const ERU_FAKULTELERI = [
  'Mühendislik Fakültesi',
  'Tıp Fakültesi',
  'Eczacılık Fakültesi',
  'Diş Hekimliği Fakültesi',
  'Mimarlık Fakültesi',
  'Fen Fakültesi',
  'Edebiyat Fakültesi',
  'İktisadi ve İdari Bilimler Fakültesi',
  'İlahiyat Fakültesi',
  'İletişim Fakültesi',
  'Hukuk Fakültesi',
  'Eğitim Fakültesi',
  'Sağlık Bilimleri Fakültesi',
  'Spor Bilimleri Fakültesi',
  'Turizm Fakültesi',
  'Veteriner Fakültesi',
  'Ziraat Fakültesi',
  'Havacılık ve Uzay Bilimleri Fakültesi'
];

interface ProfilAnaIcerikProps {
  profil: Kullanici;
  makaleler: MakaleWithAuthor[];
  gonderiler?: unknown[];
  reposts?: unknown[];
  savedItems?: unknown[];
  konular?: unknown[];
  takipciSayisi: number;
  begeniSayisi: number;
  toplamOkuma: number;
  baslangicTakipDurumu: boolean;
  baslangicBegeniDurumu: boolean;
}

export default function ProfilAnaIcerik({
  profil,
  makaleler,
  gonderiler = [],
  reposts = [],
  savedItems = [],
  konular = [],
  takipciSayisi,
  begeniSayisi,
  toplamOkuma,
  baslangicTakipDurumu,
  baslangicBegeniDurumu,
}: ProfilAnaIcerikProps) {
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const { openPostDetail, showConfirm, showAlert, openReportModal, openRepostModal } = useModals();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [activeHeartPostId, setActiveHeartPostId] = useState<string | null>(null);
  const [activePostMenuId, setActivePostMenuId] = useState<string | null>(null);

  // Sync post updates and deletes from detail modal
  useEffect(() => {
    const handlePostUpdated = (e: Event) => {
      const { id, likes_count, comment_count, liked_by_me } = (e as CustomEvent).detail;
      setPostsList((prev) =>
        prev.map((post) => {
          if (post.id === id) {
            return {
              ...post,
              likes_count: likes_count !== undefined ? likes_count : post.likes_count,
              comment_count: comment_count !== undefined ? comment_count : post.comment_count,
              liked_by_me: liked_by_me !== undefined ? liked_by_me : post.liked_by_me,
            };
          }
          return post;
        })
      );
    };

    const handlePostDeleted = (e: Event) => {
      const { id } = (e as CustomEvent).detail;
      setPostsList((prev) => prev.filter((post) => post.id !== id));
    };

    window.addEventListener('post-updated', handlePostUpdated);
    window.addEventListener('post-deleted', handlePostDeleted);
    return () => {
      window.removeEventListener('post-updated', handlePostUpdated);
      window.removeEventListener('post-deleted', handlePostDeleted);
    };
  }, []);

  const [isFollowing, setIsFollowing] = useState(baslangicTakipDurumu);
  const [isLiked, setIsLiked] = useState(baslangicBegeniDurumu);
  const [localTakipci, setLocalTakipci] = useState(takipciSayisi);
  const [localBegeni, setLocalBegeni] = useState(begeniSayisi);
  
  // Tablar: gonderiler, makaleler, hakkinda, gecmis, kaydedilenler, koleksiyonlar
  const [activeTab, setActiveTab] = useState<string>('gonderiler');
  const [profilePostsFilter, setProfilePostsFilter] = useState<'all' | 'posts' | 'spots'>('all');
  const [profileSpotVideos, setProfileSpotVideos] = useState<KampüsSpotVideo[]>([]);

  useEffect(() => {
    if (profil?.id) {
      fetch(`/api/video?user_id=${profil.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.videos) setProfileSpotVideos(data.videos);
        })
        .catch((err) => console.error('User spot videos fetch error:', err));
    }
  }, [profil?.id]);

  // Düzenleme Eyaletleri kaldırıldı, Ayarlar sayfasına taşındı
  const [isEditing, setIsEditing] = useState(false);

  const [isPending, startTransition] = useTransition();

  // Connections (Takipçi / Takip Edilen) Modalı Eyaletleri
  const [showConnectionsModal, setShowConnectionsModal] = useState(false);
  const [connectionsType, setConnectionsType] = useState<'followers' | 'following'>('followers');
  const [connectionsData, setConnectionsData] = useState<{ followers: Record<string, any>[]; following: Record<string, any>[] }>({
    followers: [],
    following: [],
  });
  const [connectionsLoading, setConnectionsLoading] = useState(false);

  // Saved/Dinamik veri Eyaletleri (geçmiş mesajlar, kaydedilen makaleler/forumlar, koleksiyonlar)
  const [savedData, setSavedData] = useState<{
    isOwnProfile: boolean;
    entryler: Record<string, any>[];
    koleksiyonlar: Record<string, any>[];
    kaydedilenMakaleler: Record<string, any>[];
    kaydedilenForumlar: Record<string, any>[];
    kaydedilenGonderiler: Record<string, any>[];
    comments?: { gonderi: Record<string, any>[]; proje: Record<string, any>[]; guncelleme: Record<string, any>[] };
    likes?: { gonderi: Record<string, any>[]; proje: Record<string, any>[] };
  } | null>(null);
  const [savedLoading, setSavedLoading] = useState(true);
  const [activitySubTab, setActivitySubTab] = useState<'yorumlar' | 'begeniler' | 'forum_gecmisi'>('yorumlar');

  // Forum Entry Düzenleme Eyaletleri
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingEntryContent, setEditingEntryContent] = useState<string>('');
  const [isSavingEntry, setIsSavingEntry] = useState(false);

  const handleSaveEntry = async (entryId: string) => {
    if (!editingEntryContent.trim() || !firebaseUser) return;
    setIsSavingEntry(true);
    try {
      const res = await fetch('/api/forum/entry', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ entryId, content: editingEntryContent.trim() }),
      });
      if (res.ok) {
        setSavedData((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            entryler: (prev.entryler || []).map((e) => (e.id === entryId ? { ...e, content: editingEntryContent.trim() } : e)),
          };
        });
        setEditingEntryId(null);
        toast('Forum mesajınız güncellendi.', 'success');
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Güncelleme başarısız.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Hata', 'Sunucu hatası oluştu.');
    } finally {
      setIsSavingEntry(false);
    }
  };

  // Koleksiyon Oluşturma Formu
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colIsPublic, setColIsPublic] = useState(true);
  const [showColForm, setShowColForm] = useState(false);

  // Gönderi ve Yeniden Paylaşım (Repost) Eyaletleri
  const [postsList, setPostsList] = useState<Record<string, any>[]>(gonderiler as Record<string, any>[]);
  const [repostsList, setRepostsList] = useState<Record<string, any>[]>(reposts as Record<string, any>[]);

  const [repostStatusMap, setRepostStatusMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setPostsList(gonderiler as Record<string, any>[]);
  }, [gonderiler]);

  useEffect(() => {
    setRepostsList(reposts as Record<string, any>[]);
  }, [reposts]);

  // İlgi Alanları/Etiketler Eyaletleri
  const [userTopics, setUserTopics] = useState<Record<string, any>[]>(konular as Record<string, any>[]);
  const [newTopicName, setNewTopicName] = useState('');
  const [isAddingTopic, setIsAddingTopic] = useState(false);

  useEffect(() => {
    setUserTopics(konular as Record<string, any>[]);
  }, [konular]);

  const isOwnProfile = dbUser?.id === profil.id;
  const isYazar = ['yazar', 'editor', 'admin'].includes(profil.role);
  const displayName = profil.display_name ?? profil.username;

  // ─── LinkedIn Profil Bölümleri Eyaletleri ─────────────────────────────────
  const [experiencesList, setDeneyimlerList] = useState<Record<string, any>[]>(profil.experiences || []);
  const [showExpForm, setShowExpForm] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expSirket, setExpSirket] = useState('');
  const [expPozisyon, setExpPozisyon] = useState('');
  const [expIstihdamTuru, setExpIstihdamTuru] = useState('Tam Zamanlı');
  const [expBaslangic, setExpBaslangic] = useState('');
  const [expBitis, setExpBitis] = useState('');
  const [expDevamEdiyor, setExpDevamEdiyor] = useState(false);
  const [expAciklama, setExpAciklama] = useState('');
  const [expKonum, setExpKonum] = useState('');

  const [educationsList, setEgitimlerList] = useState<Record<string, any>[]>(profil.educations || []);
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

  const [certificationsList, setSertifikalarList] = useState<Record<string, any>[]>(profil.certifications || []);
  const [showCertForm, setShowCertForm] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certKurum, setCertKurum] = useState('');
  const [certAd, setCertAd] = useState('');
  const [certTarih, setCertTarih] = useState('');
  const [certSonGecerlilik, setCertSonGecerlilik] = useState('');
  const [certSureSiz, setCertSureSiz] = useState(true);
  const [certUrl, setCertUrl] = useState('');
  const [certKimlikNo, setCertKimlikNo] = useState('');

  const [languagesList, setDillerList] = useState<Record<string, any>[]>(profil.languages || []);
  const [showLangForm, setShowLangForm] = useState(false);
  const [langAd, setLangAd] = useState('');
  const [langSeviye, setLangSeviye] = useState<'Ana Dil' | 'C2' | 'C1' | 'B2' | 'B1' | 'A2' | 'A1'>('B2');

  const [skillsList, setBecerilerList] = useState<string[]>(profil.skills || []);
  const [newSkill, setNewSkill] = useState('');

  const [sosyalBaglantilar, setSosyalBaglantilar] = useState<Record<string, string | undefined>>((profil.social_links as Record<string, string | undefined>) || {});
  const [showSocialForm, setShowSocialForm] = useState(false);
  const [socLinkedin, setSocLinkedin] = useState(profil.social_links?.linkedin || '');
  const [socGithub, setSocGithub] = useState(profil.social_links?.github || '');
  const [socTwitter, setSocTwitter] = useState(profil.social_links?.twitter || '');
  const [socWebsite, setSocWebsite] = useState(profil.social_links?.website || '');
  const [socInstagram, setSocInstagram] = useState(profil.social_links?.instagram || '');
  const [socYoutube, setSocYoutube] = useState(profil.social_links?.youtube || '');

  useEffect(() => {
    setDeneyimlerList(profil.experiences || []);
    setEgitimlerList(profil.educations || []);
    setSertifikalarList(profil.certifications || []);
    setDillerList(profil.languages || []);
    setBecerilerList(profil.skills || []);
    setSosyalBaglantilar(profil.social_links || {});
    setSocLinkedin(profil.social_links?.linkedin || '');
    setSocGithub(profil.social_links?.github || '');
    setSocTwitter(profil.social_links?.twitter || '');
    setSocWebsite(profil.social_links?.website || '');
    setSocInstagram(profil.social_links?.instagram || '');
    setSocYoutube(profil.social_links?.youtube || '');
  }, [profil]);

  // Profil Verilerini API'ye Kaydetme Helper'ı
  const saveProfileData = async (payload: Record<string, unknown>) => {
    if (!firebaseUser) return false;
    try {
      const res = await fetch('/api/user/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        return true;
      } else {
        const errData = await res.json();
        toast(errData.error || 'Profil güncellenemedi.', 'error');
        return false;
      }
    } catch (e) {
      console.error(e);
      toast('İşlem sırasında bir hata oluştu.', 'error');
      return false;
    }
  };

  // 🏢 Deneyim Ekleme / Düzenleme
  const handleSaveExp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expSirket.trim() || !expPozisyon.trim() || !expBaslangic) return;

    const newExp = {
      id: editingExpId || Math.random().toString(36).substring(2, 9),
      sirket: expSirket.trim(),
      pozisyon: expPozisyon.trim(),
      istihdam_turu: expIstihdamTuru,
      baslangic: expBaslangic,
      bitis: expDevamEdiyor ? null : expBitis || null,
      aciklama: expAciklama.trim() || undefined,
      konum: expKonum.trim() || undefined
    };

    let updatedList;
    if (editingExpId) {
      updatedList = experiencesList.map(item => item.id === editingExpId ? newExp : item);
    } else {
      updatedList = [newExp, ...experiencesList];
    }

    const success = await saveProfileData({ experiences: updatedList });
    if (success) {
      setDeneyimlerList(updatedList);
      setShowExpForm(false);
      setEditingExpId(null);
      setExpSirket('');
      setExpPozisyon('');
      setExpBaslangic('');
      setExpBitis('');
      setExpDevamEdiyor(false);
      setExpAciklama('');
      setExpKonum('');
    }
  };

  const handleEditExp = (item: Record<string, any>) => {
    setEditingExpId(item.id);
    setExpSirket(item.sirket);
    setExpPozisyon(item.pozisyon);
    setExpIstihdamTuru(item.istihdam_turu || 'Tam Zamanlı');
    setExpBaslangic(item.baslangic);
    setExpBitis(item.bitis || '');
    setExpDevamEdiyor(!item.bitis);
    setExpAciklama(item.aciklama || '');
    setExpKonum(item.konum || '');
    setShowExpForm(true);
  };

  const handleDeleteExp = async (id: string) => {
    const confirmed = await confirm({
      title: 'Deneyimi Sil',
      message: 'Bu deneyimi silmek istediğinizden emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    const updatedList = experiencesList.filter(item => item.id !== id);
    const success = await saveProfileData({ experiences: updatedList });
    if (success) {
      setDeneyimlerList(updatedList);
    }
  };

  // 🎓 Eğitim Ekleme / Düzenleme
  const handleSaveEdu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduOkul.trim() || !eduBolum.trim() || !eduBaslangic) return;

    const newEdu = {
      id: editingEduId || Math.random().toString(36).substring(2, 9),
      okul: eduOkul.trim(),
      bolum: eduBolum.trim(),
      derece: eduDerece,
      baslangic: eduBaslangic,
      bitis: eduDevamEdiyor ? null : eduBitis || null,
      not: eduNot.trim() || undefined,
      aciklama: eduAciklama.trim() || undefined
    };

    let updatedList;
    if (editingEduId) {
      updatedList = educationsList.map(item => item.id === editingEduId ? newEdu : item);
    } else {
      updatedList = [newEdu, ...educationsList];
    }

    const success = await saveProfileData({ educations: updatedList });
    if (success) {
      setEgitimlerList(updatedList);
      setShowEduForm(false);
      setEditingEduId(null);
      setEduOkul('');
      setEduBolum('');
      setEduBaslangic('');
      setEduBitis('');
      setEduDevamEdiyor(false);
      setEduNot('');
      setEduAciklama('');
    }
  };

  const handleEditEdu = (item: Record<string, any>) => {
    setEditingEduId(item.id);
    setEduOkul(item.okul);
    setEduBolum(item.bolum);
    setEduDerece(item.derece || 'Lisans');
    setEduBaslangic(item.baslangic);
    setEduBitis(item.bitis || '');
    setEduDevamEdiyor(!item.bitis);
    setEduNot(item.not || '');
    setEduAciklama(item.aciklama || '');
    setShowEduForm(true);
  };

  const handleDeleteEdu = async (id: string) => {
    const confirmed = await confirm({
      title: 'Eğitim Bilgisini Sil',
      message: 'Bu eğitim bilgisini silmek istediğinizden emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    const updatedList = educationsList.filter(item => item.id !== id);
    const success = await saveProfileData({ educations: updatedList });
    if (success) {
      setEgitimlerList(updatedList);
    }
  };

  // 📜 Sertifika Ekleme / Düzenleme
  const handleSaveCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certKurum.trim() || !certAd.trim() || !certTarih) return;

    const newCert = {
      id: editingCertId || Math.random().toString(36).substring(2, 9),
      kurum: certKurum.trim(),
      ad: certAd.trim(),
      tarih: certTarih,
      son_gecerlilik: certSureSiz ? null : certSonGecerlilik || null,
      url: certUrl.trim() || undefined,
      kimlik_no: certKimlikNo.trim() || undefined
    };

    let updatedList;
    if (editingCertId) {
      updatedList = certificationsList.map(item => item.id === editingCertId ? newCert : item);
    } else {
      updatedList = [newCert, ...certificationsList];
    }

    const success = await saveProfileData({ certifications: updatedList });
    if (success) {
      setSertifikalarList(updatedList);
      setShowCertForm(false);
      setEditingCertId(null);
      setCertKurum('');
      setCertAd('');
      setCertTarih('');
      setCertSonGecerlilik('');
      setCertSureSiz(true);
      setCertUrl('');
      setCertKimlikNo('');
    }
  };

  const handleEditCert = (item: Record<string, any>) => {
    setEditingCertId(item.id);
    setCertKurum(item.kurum);
    setCertAd(item.ad);
    setCertTarih(item.tarih);
    setCertSonGecerlilik(item.son_gecerlilik || '');
    setCertSureSiz(!item.son_gecerlilik);
    setCertUrl(item.url || '');
    setCertKimlikNo(item.kimlik_no || '');
    setShowCertForm(true);
  };

  const handleDeleteCert = async (id: string) => {
    const confirmed = await confirm({
      title: 'Sertifikayı Sil',
      message: 'Bu sertifikayı silmek istediğinizden emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    const updatedList = certificationsList.filter(item => item.id !== id);
    const success = await saveProfileData({ certifications: updatedList });
    if (success) {
      setSertifikalarList(updatedList);
    }
  };

  // 🌐 Dil Ekleme
  const handleSaveLang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!langAd.trim()) return;

    const newLang = {
      id: Math.random().toString(36).substring(2, 9),
      ad: langAd.trim(),
      seviye: langSeviye
    };

    const updatedList = [newLang, ...languagesList];
    const success = await saveProfileData({ languages: updatedList });
    if (success) {
      setDillerList(updatedList);
      setShowLangForm(false);
      setLangAd('');
      setLangSeviye('B2');
    }
  };

  const handleDeleteLang = async (id: string) => {
    const confirmed = await confirm({
      title: 'Dili Sil',
      message: 'Bu dili silmek istediğinizden emin misiniz?',
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    const updatedList = languagesList.filter(item => item.id !== id);
    const success = await saveProfileData({ languages: updatedList });
    if (success) {
      setDillerList(updatedList);
    }
  };

  // 💡 Beceri Ekleme
  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;

    const cleanSkill = newSkill.trim();
    if (skillsList.includes(cleanSkill)) {
      toast('Bu beceri zaten listenizde var.', 'warning');
      return;
    }

    const updatedList = [...skillsList, cleanSkill];
    const success = await saveProfileData({ skills: updatedList });
    if (success) {
      setBecerilerList(updatedList);
      setNewSkill('');
    }
  };

  const handleDeleteSkill = async (skillToDelete: string) => {
    const confirmed = await confirm({
      title: 'Beceriyi Sil',
      message: `"${skillToDelete}" becerisini silmek istediğinizden emin misiniz?`,
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      variant: 'danger',
    });
    if (!confirmed) return;
    const updatedList = skillsList.filter(item => item !== skillToDelete);
    const success = await saveProfileData({ skills: updatedList });
    if (success) {
      setBecerilerList(updatedList);
    }
  };

  // 🔗 Sosyal Bağlantı Ekleme
  const handleSaveSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      linkedin: socLinkedin.trim() || undefined,
      github: socGithub.trim() || undefined,
      twitter: socTwitter.trim() || undefined,
      website: socWebsite.trim() || undefined,
      instagram: socInstagram.trim() || undefined,
      youtube: socYoutube.trim() || undefined
    };

    const success = await saveProfileData({ social_links: payload });
    if (success) {
      setSosyalBaglantilar(payload);
      setShowSocialForm(false);
    }
  };



  // Gönderi silme
  const handleDeletePost = async (postId: string) => {
    if (!firebaseUser) return;

    showConfirm(
      'Gönderiyi Sil',
      'Bu gönderiyi kalıcı olarak silmek istediğinizden emin misiniz?',
      async () => {
        try {
          const res = await fetch(`/api/projects?id=${postId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
          });

          if (res.ok) {
            setPostsList((prev) => prev.filter((p) => p.id !== postId));
            setRepostsList((prev) => prev.filter((r) => r.id !== postId));
          } else {
            showAlert('Hata', 'Gönderi silinemedi.');
          }
        } catch (e) {
          console.error(e);
          showAlert('Hata', 'Silme işlemi sırasında bir hata oluştu.');
        }
      }
    );
  };

  // Yeniden Paylaşma (Repost)
  const handleRepostItem = async (ogeId: string, ogeTipi: 'article' | 'forum' | 'project') => {
    if (!firebaseUser) {
      toast('Yeniden paylaşmak için giriş yapmalısınız.', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/user/repost', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({ ogeId, ogeTipi })
      });

      if (res.ok) {
        const data = await res.json();
        const key = `${ogeTipi}-${ogeId}`;
        setRepostStatusMap((prev) => ({
          ...prev,
          [key]: data.reposted
        }));
        
        toast(data.reposted ? 'Yeniden paylaşıldı!' : 'Yeniden paylaşım kaldırıldı.', 'success');
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Gönderi Beğenme
  const handleLikePost = async (postId: string) => {
    if (!firebaseUser) return;
    try {
      const res = await fetch('/api/projects/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({ projectId: postId })
      });

      if (res.ok) {
        const data = await res.json();
        setPostsList((prev) =>
          prev.map((p) => {
            if (p.id === postId) {
              return {
                ...p,
                likes_count: data.likes_count !== undefined ? data.likes_count : (data.liked ? (p.likes_count || 0) + 1 : Math.max(0, (p.likes_count || 0) - 1)),
                liked_by_me: data.liked
              };
            }
            return p;
          })
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  // İlgi alanı / etiket ekleme
  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim() || !firebaseUser) return;
    setIsAddingTopic(true);

    try {
      const res = await fetch('/api/user/topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({ name: newTopicName.trim() })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.topic) {
          setUserTopics((prev) => {
            if (prev.some((t) => t.id === data.topic.id)) return prev;
            return [...prev, data.topic];
          });
          setNewTopicName('');
        }
      } else {
        const data = await res.json();
        toast(data.error || 'Etiket eklenemedi.', 'error');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAddingTopic(false);
    }
  };

  // İlgi alanı / etiket silme
  const handleRemoveTopic = async (topicId: number) => {
    if (!firebaseUser) return;
    try {
      const res = await fetch(`/api/user/topics?topicId=${topicId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
      });

      if (res.ok) {
        setUserTopics((prev) => prev.filter((t) => t.id !== topicId));
      } else {
        toast('Etiket silinemedi.', 'error');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Dinamik verileri (kaydedilenler, geçmiş) getiren fonksiyon
  const fetchSavedData = async () => {
    try {
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        const idToken = firebaseUser.idToken;
        headers['Authorization'] = `Bearer ${idToken}`;
      }
      const res = await fetch(`/api/user/saved?username=${profil.username}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setSavedData(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavedLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedData();
  }, [profil.username, firebaseUser]);

  // Connections (Takipçi/Takip Edilen) Verisini Yükleyen Fonksiyon
  const handleOpenConnections = async (type: 'followers' | 'following') => {
    setConnectionsType(type);
    setShowConnectionsModal(true);
    setConnectionsLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        headers['Authorization'] = `Bearer ${firebaseUser.idToken}`;
      }
      const res = await fetch(`/api/user/connections?username=${profil.username}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setConnectionsData(data);
      }
    } catch (e) {
      console.error('[Connections Load Error]', e);
    } finally {
      setConnectionsLoading(false);
    }
  };

  // Modal İçi Takip Et / Takibi Bırak Butonu Handler'ı
  async function handleModalFollow(targetUserId: string) {
    if (!isAuthenticated || !firebaseUser) return;
    try {
      const idToken = firebaseUser.idToken;
      const res = await fetch('/api/author/follow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ yazarId: targetUserId }),
      });
      if (res.ok) {
        const json = await res.json();
        
        // Modal içi listeyi güncelle
        setConnectionsData((prev) => {
          const updateList = (list: Record<string, unknown>[]) =>
            list.map((u) => (u.id === targetUserId ? { ...u, isFollowing: json.followed } : u));
          return {
            followers: updateList(prev.followers),
            following: updateList(prev.following),
          };
        });

        // Eğer takip ettiğimiz kişi bu profilin sahibi ise ana profil takipçi sayısını da güncelle
        if (targetUserId === profil.id) {
          setIsFollowing(json.followed);
          setLocalTakipci((prev) => (json.followed ? prev + 1 : prev - 1));
        }
      }
    } catch (err) {
      console.error('[Modal Follow Error]', err);
    }
  }

  // Profil sahibinin diğer kişiyi takip edip etmediğini kontrol etmek için client-side check
  useEffect(() => {
    if (!isOwnProfile && isAuthenticated && firebaseUser && connectionsData.followers.length === 0) {
      // Başlangıç takip durumunu doğrulamak için sessizce sorgula
      const checkStatus = async () => {
        try {
          const headers: Record<string, string> = { Authorization: `Bearer ${firebaseUser.idToken}` };
          const res = await fetch(`/api/user/connections?username=${profil.username}`, { headers });
          if (res.ok) {
            const data = await res.json();
            // Followers içinde biz var mıyız?
            const amIFollower = data.followers.some((f: { id?: string }) => f.id === dbUser?.id);
            setIsFollowing(amIFollower);
          }
        } catch {}
      };
      checkStatus();
    }
  }, [profil.id, dbUser?.id, isAuthenticated, firebaseUser, isOwnProfile]);

  async function handleFollow() {
    if (!isAuthenticated || !firebaseUser || isOwnProfile) return;
    startTransition(async () => {
      try {
        const idToken = firebaseUser.idToken;
        const res = await fetch('/api/author/follow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ yazarId: profil.id }),
        });
        if (res.ok) {
          const json = await res.json();
          setIsFollowing(json.followed);
          setLocalTakipci(prev => json.followed ? prev + 1 : prev - 1);
        }
      } catch {}
    });
  }

  async function handleLike() {
    if (!isAuthenticated || !firebaseUser || isOwnProfile) return;
    startTransition(async () => {
      try {
        const idToken = firebaseUser.idToken;
        const res = await fetch('/api/author/like', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ yazarId: profil.id }),
        });
        if (res.ok) {
          const json = await res.json();
          setIsLiked(json.liked);
          setLocalBegeni(prev => json.likes_count !== undefined ? json.likes_count : (json.liked ? prev + 1 : Math.max(0, prev - 1)));
        }
      } catch {}
    });
  }

  // Profil kaydetme fonksiyonu Ayarlar sayfasına taşındı

  // Yeni Koleksiyon Ekleme
  async function handleCreateCollection(e: React.FormEvent) {
    e.preventDefault();
    if (!colName.trim()) return;

    startTransition(async () => {
      try {
        const idToken = firebaseUser!.idToken;
        const res = await fetch('/api/collection/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ name: colName, description: colDesc, isPublic: colIsPublic }),
        });
        if (res.ok) {
          setColName('');
          setColDesc('');
          setShowColForm(false);
          fetchSavedData(); // Listeyi yenile
        }
      } catch {}
    });
  }

  // Koleksiyon Paylaşma (Link kopyala)
  function handleShareCollection(colId: string) {
    const shareUrl = `${window.location.origin}/koleksiyon/${colId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast('Koleksiyon paylaşım linki panoya kopyalandı!', 'success');
    });
  }

  // Sekmeler tanımı
  const tabs = [
    { id: 'gonderiler', label: 'Gönderiler', count: gonderiler.length },
    ...(isYazar ? [{ id: 'makaleler', label: 'Makaleler', count: makaleler.length }] : []),
    { id: 'ozgecmis', label: 'Özgeçmiş' },
    { id: 'paylasilanlar', label: 'Yeniden Paylaşılanlar', count: reposts.length },
    { id: 'hakkinda', label: 'Hakkında' },
    ...(isOwnProfile ? [{ id: 'hareketlerim', label: '⚡ Hareketlerim' }] : [{ id: 'gecmis', label: 'Forum Geçmişi' }]),
    ...(isOwnProfile ? [{ id: 'kaydedilenler', label: 'Kaydedilenler', count: savedItems.length }] : []),
    { id: 'koleksiyonlar', label: 'Koleksiyonlar' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* ─── Profil Başlığı (Instagram Tarzı) ─────────────────────────────── */}
      <div className="relative bg-card border border-border rounded-2xl p-6 sm:p-8 mb-8 overflow-hidden">
        {/* Dekor gradient */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-primary via-pink-500 to-brand-accent" />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/4 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start relative z-10">
          
          {/* Sol Kolon: Avatar (Degrade Instagram Dairesel Story Çerçevesi) */}
          <div className="relative flex-shrink-0">
            <div className="relative p-[3px] rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 shadow-xl animate-gradient-xy">
              {profil.avatar_url ? (
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-card bg-card">
                  <Image
                    src={profil.avatar_url}
                    alt={displayName}
                    fill
                    sizes="(max-width: 640px) 112px, 128px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-secondary flex items-center justify-center border-4 border-card">
                  <span className="font-black text-3xl text-muted-foreground">
                    {displayName.slice(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Sağ Kolon: Detaylar */}
          <div className="flex-1 min-w-0 w-full text-center md:text-left flex flex-col gap-4">
            
            {/* 1. Satır: Kullanıcı Adı, Link ve Butonlar */}
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start">
              <div className="flex flex-col items-center md:items-start">
                <h1 className="text-xl font-bold text-foreground">@{profil.username}</h1>
                <a 
                  href={`/${profil.username}`}
                  className="text-xs text-muted-foreground hover:text-brand-primary transition-colors font-mono mt-0.5"
                >
                  ideora.com.tr/{profil.username}
                </a>
              </div>
              
              <div className="flex items-center gap-2">
                {dbUser?.role === 'admin' && (
                  <Link
                    href={`/cv/${profil.username}`}
                    target="_blank"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-brand-primary/30 bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary transition-all shadow-xs"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {isOwnProfile ? "CV'mi Görüntüle" : "CV'yi Görüntüle"}
                  </Link>
                )}
                {isOwnProfile ? (
                  <Link
                    href="/ayarlar"
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold border border-border bg-secondary/50 hover:bg-secondary text-foreground transition-all group"
                  >
                    <Settings className="w-3.5 h-3.5 transition-transform duration-500 group-hover:rotate-90" />
                    Ayarlar
                  </Link>
                ) : (
                  isAuthenticated && (
                    <>
                      <button
                        onClick={handleFollow}
                        disabled={isPending}
                        className={cn(
                          'flex items-center gap-1 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 disabled:opacity-50 shadow-sm',
                          isFollowing
                            ? 'bg-secondary text-foreground border border-border hover:bg-destructive/10 hover:text-destructive'
                            : 'bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all'
                        )}
                      >
                        {isFollowing ? <><UserMinus className="w-3.5 h-3.5" /> Takibi Bırak</> : <><UserPlus className="w-3.5 h-3.5" /> Takip Et</>}
                      </button>
                      <button
                        onClick={handleLike}
                        disabled={isPending}
                        className={cn(
                          'flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200 disabled:opacity-50 shadow-sm',
                          isLiked
                            ? 'bg-pink-500/10 text-pink-400 border-pink-500/30 hover:bg-pink-500 hover:text-white'
                            : 'border-border text-muted-foreground hover:bg-pink-500/10 hover:text-pink-400 hover:border-pink-500/30'
                        )}
                      >
                        <Heart className={cn('w-3.5 h-3.5', isLiked && 'fill-current')} />
                      </button>
                    </>
                  )
                )}
              </div>
            </div>

            {/* 2. Satır: İstatistikler */}
            <div className="flex items-center gap-6 justify-center md:justify-start border-y border-border/60 py-3 mt-1.5">
              <div className="text-sm">
                <span className="font-bold text-foreground">
                  {makaleler.length + (savedData?.entryler?.length ?? 0)}
                </span>{' '}
                <span className="text-muted-foreground text-xs">gönderi</span>
              </div>

              <button
                onClick={() => handleOpenConnections('followers')}
                className="text-sm hover:underline hover:text-foreground text-left"
              >
                <span className="font-bold text-foreground">{localTakipci}</span>{' '}
                <span className="text-muted-foreground text-xs">takipçi</span>
              </button>

              <button
                onClick={() => handleOpenConnections('following')}
                className="text-sm hover:underline hover:text-foreground text-left"
              >
                <span className="font-bold text-foreground">
                  {connectionsData.following.length > 0 ? connectionsData.following.length : (savedData?.koleksiyonlar?.length ? 3 : 0) /* fallback */}
                </span>{' '}
                <span className="text-muted-foreground text-xs">takip edilen</span>
              </button>

              {isYazar && (
                <div className="text-sm">
                  <span className="font-bold text-foreground">{localBegeni}</span>{' '}
                  <span className="text-muted-foreground text-xs">beğeni</span>
                </div>
              )}
            </div>

            {/* 3. Satır: İsim, Biyografi, Fakülte, Meta */}
            <div className="flex flex-col gap-1 text-left">
              <h2 className="text-sm font-semibold text-foreground leading-none">{displayName}</h2>
              
              {profil.bio ? (
                <p className="text-xs text-muted-foreground leading-relaxed mt-1 whitespace-pre-line max-w-lg">
                  {profil.bio}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground/60 italic mt-0.5">Henüz bir biyografi yazılmamış.</p>
              )}

              {/* Sosyal Medya İkonları (Üst Kısım) */}
              {(sosyalBaglantilar?.linkedin || sosyalBaglantilar?.github || sosyalBaglantilar?.twitter || sosyalBaglantilar?.website || sosyalBaglantilar?.instagram || sosyalBaglantilar?.youtube) && (
                <div className="flex gap-1.5 items-center mt-2 flex-wrap">
                  {sosyalBaglantilar.linkedin && (
                    <a href={sosyalBaglantilar.linkedin} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-[#0077b5] transition-all" title="LinkedIn">
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {sosyalBaglantilar.github && (
                    <a href={sosyalBaglantilar.github} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all" title="GitHub">
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {sosyalBaglantilar.twitter && (
                    <a href={sosyalBaglantilar.twitter} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-sky-500 transition-all" title="Twitter / X">
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {sosyalBaglantilar.website && (
                    <a href={sosyalBaglantilar.website} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-emerald-500 transition-all" title="Web Sitesi">
                      <Globe className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {sosyalBaglantilar.instagram && (
                    <a href={sosyalBaglantilar.instagram} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-pink-500 transition-all" title="Instagram">
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {sosyalBaglantilar.youtube && (
                    <a href={sosyalBaglantilar.youtube} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-red-600 transition-all" title="YouTube">
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Fakülte Bilgisi (Gizlilik Filtreli) */}
              {profil.faculty && (!profil.is_faculty_hidden || isOwnProfile) && (
                <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-foreground bg-secondary/50 px-2.5 py-1 rounded-lg border border-border w-fit">
                  <span>🏫 {profil.faculty}</span>
                  {profil.is_faculty_hidden && isOwnProfile && (
                    <span className="flex items-center gap-0.5 text-[9px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                      <Lock className="w-2.5 h-2.5" /> Profilinizde Gizli
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1.5 mt-2 text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                <Calendar className="w-3 h-3" />
                <span>Katılım: {formatDate(profil.created_at)}</span>
              </div>

              {/* İlgi Alanları / Etiketler */}
              <div className="mt-3 border-t border-border/40 pt-3 space-y-2">
                <span className="block text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground">İlgi Alanları / Etiketler</span>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {userTopics.map((topic) => (
                    <span
                      key={topic.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary/60 text-muted-foreground border border-border"
                    >
                      <Link href={`/kesfet?q=${encodeURIComponent('#' + topic.name)}`} className="hover:text-brand-primary hover:underline">
                        #{topic.name}
                      </Link>
                      {isOwnProfile && (
                        <button
                          onClick={() => handleRemoveTopic(topic.id)}
                          className="hover:text-destructive transition-colors ml-0.5"
                          title="Sil"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </span>
                  ))}

                  {isOwnProfile && (
                    <form onSubmit={handleAddTopic} className="inline-flex items-center gap-1">
                      <input
                        type="text"
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        placeholder="Yeni etiket..."
                        className="px-2.5 py-0.5 rounded-full text-[10px] bg-background text-foreground placeholder:text-muted-foreground border border-border focus:outline-none focus:border-brand-primary w-24 transition-all"
                        maxLength={25}
                        disabled={isAddingTopic}
                      />
                      <button
                        type="submit"
                        disabled={isAddingTopic || !newTopicName.trim()}
                        className="p-1 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-muted-foreground hover:text-foreground transition-all disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ─── Sekmeler ─────────────────────────────── */}
      <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto whitespace-nowrap">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'relative px-4 py-2.5 text-sm font-medium transition-colors duration-200',
              activeTab === tab.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div
                layoutId="profile-tab-underline"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary rounded-full"
              />
            )}
          </button>
        ))}
      </div>

      {/* ─── Sekme İçerikleri ─────────────────────────── */}
      <div className="space-y-4">
        {/* TAB: Gönderiler */}
        {activeTab === 'gonderiler' && (
          <div className="space-y-6">
            {postsList.length === 0 && profileSpotVideos.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">Henüz paylaşılmış bir gönderi yok</p>
              </div>
            ) : (
              <div className="space-y-4">
                {profileSpotVideos.map((video) => (
                  <MainFeedVideoCard key={video.id} video={video} />
                ))}
                {postsList.map((post) => {
                  const authorName = post.author?.username ?? post.author?.display_name ?? 'Öğrenci';
                  const initials = authorName.slice(0, 2).toUpperCase();
                  const isPostLiked = post.liked_by_me;

                  return (
                    <article
                      key={post.id}
                      className="bg-card border border-border rounded-2xl overflow-hidden hover:border-border/80 transition-all duration-300 shadow-sm p-5 space-y-4"
                    >
                      {/* Üst Yazar Bilgisi */}
                      <div className="flex items-center justify-between gap-3">
                        <Link href={`/${post.author?.username}`} className="flex items-center gap-3 group">
                          {post.author?.avatar_url ? (
                            <Image
                              src={post.author.avatar_url}
                              alt={authorName}
                              width={40}
                              height={40}
                              className="rounded-full border border-border object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-xs border border-border">
                              {initials}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors leading-tight">
                              {authorName}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              @{post.author?.username} • {formatDate(post.created_at)}
                            </p>
                          </div>
                        </Link>

                        <PostOptionsMenu
                          post={({ ...post, type: 'post' } as unknown) as Parameters<typeof PostOptionsMenu>[0]['post']}
                          onDelete={() => handleDeletePost(post.id)}
                        />
                      </div>

                      {/* Ekli Görseller */}
                      {post.image_urls && post.image_urls.length > 0 && (
                        <div className="w-full overflow-hidden">
                          {post.image_urls.length === 1 ? (
                            <div
                              onClick={() => openPostDetail(post.id)}
                              onDoubleClick={() => {
                                if (!isPostLiked) {
                                  handleLikePost(post.id);
                                }
                                setActiveHeartPostId(post.id);
                                setTimeout(() => {
                                  setActiveHeartPostId((current) => current === post.id ? null : current);
                                }, 800);
                              }}
                              className={cn(
                                "relative w-full overflow-hidden bg-secondary/30 rounded-2xl border border-border/50 mx-auto flex items-center justify-center cursor-pointer select-none",
                                post.aspect_ratio === '1:1' ? "aspect-square max-h-[500px]" :
                                post.aspect_ratio === '3:4' ? "aspect-[3/4] max-h-[550px]" :
                                post.aspect_ratio === '4:5' ? "aspect-[4/5] max-h-[550px]" :
                                post.aspect_ratio === '9:16' ? "aspect-[9/16] max-h-[600px]" :
                                post.aspect_ratio === '4:3' ? "aspect-[4/3] max-h-[500px]" :
                                post.aspect_ratio === '16:9' ? "aspect-[16/9] max-h-[450px]" :
                                post.aspect_ratio === 'original' ? "h-auto max-h-[600px]" :
                                "aspect-square max-h-[500px]"
                              )}
                            >
                              {(() => {
                                const url = post.image_urls[0];
                                const isVid = url && (url.includes('.mp4') || url.includes('.webm') || url.includes('.mov') || url.includes('videos_'));
                                return isVid ? (
                                  <FeedVideo
                                    src={url}
                                    className="w-full h-full object-cover rounded-2xl"
                                  />
                                ) : (
                                  <Image
                                    src={url}
                                    alt="Gönderi Resmi"
                                    onContextMenu={(e) => e.preventDefault()}
                                    width={1200}
                                    height={1200}
                                    unoptimized={url.startsWith('blob:')}
                                    className={cn(
                                      "w-full rounded-2xl hover:scale-[1.01] transition-transform duration-500",
                                      post.aspect_ratio === 'original' ? "h-auto max-h-[600px] object-contain" : "h-full absolute inset-0 object-cover"
                                    )}
                                  />
                                );
                              })()}
                              <AnimatePresence>
                                {activeHeartPostId === post.id && (
                                  <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0] }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.8, ease: 'easeOut' }}
                                    className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
                                  >
                                    <Heart className="w-20 h-20 text-white fill-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]" />
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          ) : (
                            <div 
                              onClick={() => openPostDetail(post.id)}
                              className="grid grid-cols-2 gap-0.5 rounded-2xl overflow-hidden border border-border/50 bg-black cursor-pointer select-none"
                            >
                              {post.image_urls.map((img: string, idx: number) => {
                                const isVid = img && (img.includes('.mp4') || img.includes('.webm') || img.includes('.mov') || img.includes('videos_'));
                                return (
                                  <div key={idx} className="relative bg-secondary/30 w-full overflow-hidden aspect-square">
                                    {isVid ? (
                                      <FeedVideo
                                        src={img}
                                        className="w-full h-full object-cover absolute inset-0"
                                      />
                                    ) : (
                                      <Image src={img} alt="Gönderi Resmi" fill sizes="(max-width: 768px) 100vw, 50vw" unoptimized={img.startsWith('blob:')} onContextMenu={(e) => e.preventDefault()} className="object-cover absolute inset-0" />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      <PostDescription description={post.description} />

                      {/* Alt Etkileşimler */}
                      <div className="flex items-center gap-6 text-xs text-muted-foreground border-t border-border/40 pt-3">
                        <button
                          onClick={() => handleLikePost(post.id)}
                          className={cn(
                            'flex items-center gap-1.5 font-bold transition-colors',
                            isPostLiked ? 'text-destructive' : 'hover:text-destructive'
                          )}
                        >
                          <Heart className={cn('w-4 h-4', isPostLiked && 'fill-current')} />
                          <span>{post.likes_count} Beğeni</span>
                        </button>

                        <button
                          onClick={() => openPostDetail(post.id)}
                          className="flex items-center gap-1.5 font-bold transition-colors hover:text-foreground"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>{post.comment_count || 0} Yorum</span>
                        </button>

                        <button
                          onClick={() => handleRepostItem(post.id, 'project')}
                          className={cn(
                            'flex items-center gap-1.5 font-bold transition-colors hover:text-brand-accent',
                            repostStatusMap[`project-${post.id}`] && 'text-brand-accent'
                          )}
                        >
                          <Repeat className="w-4 h-4" />
                          <span>Yeniden Paylaş</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: Yeniden Paylaşılanlar */}
        {activeTab === 'paylasilanlar' && (
          <div className="space-y-6">
            {repostsList.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Repeat className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">Henüz yeniden paylaşılan bir gönderi yok</p>
              </div>
            ) : (
              <div className="space-y-4">
                {repostsList.map((item) => {
                  const isArticle = item.oge_tipi === 'article';
                  const isForum = item.oge_tipi === 'forum';
                  const isProject = item.oge_tipi === 'project';
                  const isGonderi = item.oge_tipi === 'gonderi';
                  
                  let authorName = '';
                  let title = '';
                  let url = '';
                  let desc = '';
                  let avatarUrl = '';
                  
                  if (isArticle) {
                    authorName = item.author?.display_name ?? item.author?.username ?? 'Yazar';
                    avatarUrl = item.author?.avatar_url ?? '';
                    title = item.title;
                    url = `/makale/${item.slug}`;
                    desc = item.excerpt ?? '';
                  } else if (isForum) {
                    authorName = item.creator?.display_name ?? item.creator?.username ?? 'Yazar';
                    title = item.title;
                    url = `/forum/${item.slug}`;
                    desc = 'Forum Başlığı';
                  } else if (isProject) {
                    authorName = item.author?.display_name ?? item.author?.username ?? 'Yazar';
                    avatarUrl = item.author?.avatar_url ?? '';
                    title = item.title;
                    url = `/projeler/${item.id}`;
                    desc = item.description ?? '';
                  } else if (isGonderi) {
                    authorName = item.author?.display_name ?? item.author?.username ?? 'Yazar';
                    avatarUrl = item.author?.avatar_url ?? '';
                    title = 'Gönderi';
                    url = '#';
                    desc = item.description ?? '';
                  }

                  return (
                    <article
                      key={`${item.oge_tipi}-${item.id}`}
                      className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3 relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 right-0 h-0.5 bg-brand-accent" />
                      
                      {/* Repost Header */}
                      <div className="flex items-center gap-1.5 text-xs text-brand-accent font-semibold mb-1">
                        <Repeat className="w-3.5 h-3.5" />
                        <span>{displayName} Yeniden Paylaştı</span>
                      </div>

                      {/* Quote Text Display */}
                      {item.quote_text && (
                        <p className="text-xs font-semibold text-foreground/95 border-l-2 border-brand-accent pl-3 my-2 italic py-0.5">
                          "{item.quote_text}"
                        </p>
                      )}

                      {/* Item content card */}
                      <div className="p-4 rounded-xl bg-secondary/20 border border-border/40 hover:border-border transition-all">
                        <div className="flex items-center gap-2 mb-2">
                          {avatarUrl ? (
                            <Image src={avatarUrl} alt={authorName} width={24} height={24} className="rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-[10px]">
                              {authorName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="font-bold text-xs">@{authorName}</span>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-[10px] uppercase font-bold text-brand-primary">
                            {isArticle ? 'Makale' : isForum ? 'Forum Konusu' : isGonderi ? 'Gönderi' : 'Proje'}
                          </span>
                        </div>

                        {isGonderi ? (
                          <div onClick={() => openPostDetail(item.id)} className="cursor-pointer">
                            <h4 className="font-semibold text-sm hover:text-brand-accent transition-colors mb-1">
                              Gönderiyi İncele
                            </h4>
                          </div>
                        ) : (
                          <Link href={url}>
                            <h4 className="font-semibold text-sm hover:text-brand-primary transition-colors mb-1">
                              {title}
                            </h4>
                          </Link>
                        )}
                        
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {desc}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: Makaleler */}
        {activeTab === 'makaleler' && isYazar && (
          <div className="space-y-4">
            {makaleler.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">Henüz yayınlanmış makale yok</p>
              </div>
            ) : (
              makaleler.map((makale, i) => (
                <Link
                  key={makale.id}
                  href={`/makale/${makale.slug}`}
                  className="group flex gap-4 p-4 rounded-xl border border-border bg-card hover:border-brand-primary/30 hover:shadow-card-hover transition-all duration-300"
                >
                  <div className="flex-1 min-w-0">
                    {makale.konular?.[0] && (
                      <span className="text-xs font-semibold text-brand-primary">
                        {makale.konular?.[0].name}
                      </span>
                    )}
                    <h3 className="font-semibold text-foreground group-hover:text-brand-primary transition-colors mt-1 line-clamp-2 leading-snug">
                      {makale.title}
                    </h3>
                    {makale.excerpt && (
                      <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                        {makale.excerpt}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {makale.views_count.toLocaleString('tr-TR')}
                      </span>
                      <span>{formatDate(makale.created_at)}</span>
                    </div>
                  </div>
                  {makale.cover_image && (
                    <div className="relative w-20 h-16 rounded-lg overflow-hidden flex-shrink-0">
                      <Image src={makale.cover_image} alt={makale.title} fill sizes="80px" className="object-cover" />
                    </div>
                  )}
                </Link>
              ))
            )}
          </div>
        )}

        {/* TAB 2: Hakkında */}
        {activeTab === 'hakkinda' && (
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Kullanıcı Adı</p>
                <p className="font-medium">@{profil.username}</p>
              </div>
              {profil.bio && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Biyografi</p>
                  <p className="text-sm leading-relaxed">{profil.bio}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Üyelik Tarihi</p>
                <p className="text-sm">{formatDate(profil.created_at)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Rol</p>
                <span className={cn(
                  'inline-block px-2.5 py-1 rounded-full text-xs font-bold border',
                  profil.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' :
                  profil.role === 'editor' ? 'bg-brand-accent/10 text-brand-accent border-brand-accent/30' :
                  profil.role === 'author' ? 'bg-brand-primary/10 text-brand-primary border-brand-primary/30' :
                  'bg-secondary text-muted-foreground border-border'
                )}>
                  {profil.role.charAt(0).toUpperCase() + profil.role.slice(1)}
                </span>
              </div>
            </div>

            {!isYazar && isOwnProfile && (
              <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm mb-1">Yazar Olmak İster misiniz?</p>
                    <p className="text-xs text-muted-foreground mb-3">
                      Platform üzerinde makale yayınlamak için yazarlık başvurusu yapabilirsiniz.
                    </p>
                    <Link
                      href="/basvuru"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-semibold hover:bg-brand-primary-hover transition-colors"
                    >
                      Başvuru Yap
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: Hareketlerim (sadece kendi profili) */}
        {activeTab === 'hareketlerim' && isOwnProfile && (
          <div className="space-y-4">
            {/* Sub-tab switcher */}
            <div className="flex gap-1 bg-secondary/40 rounded-xl p-1 w-fit">
              {[
                { id: 'yorumlar', label: '💬 Yorumlarım' },
                { id: 'begeniler', label: '❤️ Beğendiklerim' },
                { id: 'forum_gecmisi', label: '📋 Forum Geçmişi' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setActivitySubTab(st.id as 'yorumlar' | 'begeniler' | 'forum_gecmisi')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200',
                    activitySubTab === st.id
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {savedLoading ? (
              <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
            ) : (
              <>
                {/* Yorumlarım */}
                {activitySubTab === 'yorumlar' && (
                  <div className="space-y-3">
                    {/* Gönderi Yorumları */}
                    {(savedData?.comments?.gonderi?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                          <MessageSquare className="w-3 h-3 text-brand-primary" /> Gönderi Yorumları ({savedData!.comments!.gonderi.length})
                        </h4>
                        {savedData!.comments!.gonderi.map((c: Record<string, any>) => (
                          <div key={c.id} className="p-4 bg-card border border-border rounded-xl space-y-1 hover:border-brand-primary/30 transition-all">
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <span className="font-semibold text-brand-primary">Gönderi Yorumu</span>
                              <span>{formatDate(c.created_at)}</span>
                            </div>
                            <p className="text-sm text-foreground leading-relaxed line-clamp-3">{c.content}</p>
                            <div className="text-[10px] text-muted-foreground">
                              → <span className="font-medium">{c.gonderiler?.kullanicilar?.display_name ?? c.gonderiler?.kullanicilar?.username ?? '?'}</span>'in gönderisine
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Proje Yorumları */}
                    {(savedData?.comments?.proje?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                          <MessageSquare className="w-3 h-3 text-blue-400" /> Proje Yorumları ({savedData!.comments!.proje.length})
                        </h4>
                        {savedData!.comments!.proje.map((c: Record<string, any>) => (
                          <div key={c.id} className="p-4 bg-card border border-border rounded-xl space-y-1 hover:border-blue-500/30 transition-all">
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <Link href={`/projeler/${c.project_id}`} className="font-semibold text-blue-400 hover:underline">
                                {c.projeler?.title ?? 'Proje'}
                              </Link>
                              <span>{formatDate(c.created_at)}</span>
                            </div>
                            <p className="text-sm text-foreground leading-relaxed line-clamp-3">{c.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Güncelleme Yorumları */}
                    {(savedData?.comments?.guncelleme?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                          <MessageSquare className="w-3 h-3 text-green-400" /> Güncelleme Yorumları ({savedData!.comments!.guncelleme.length})
                        </h4>
                        {savedData!.comments!.guncelleme.map((c: Record<string, any>) => (
                          <div key={c.id} className="p-4 bg-card border border-border rounded-xl space-y-1 hover:border-green-500/30 transition-all">
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <span className="font-semibold text-green-400">Proje Güncellemesi Yorumu</span>
                              <span>{formatDate(c.created_at)}</span>
                            </div>
                            <p className="text-sm text-foreground leading-relaxed line-clamp-3">{c.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Empty state */}
                    {(savedData?.comments?.gonderi?.length ?? 0) === 0 &&
                      (savedData?.comments?.proje?.length ?? 0) === 0 &&
                      (savedData?.comments?.guncelleme?.length ?? 0) === 0 && (
                      <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-xl">
                        <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">Henüz bir yorum yapılmamış.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Beğendiklerim */}
                {activitySubTab === 'begeniler' && (
                  <div className="space-y-3">
                    {/* Beğenilen Gönderiler */}
                    {(savedData?.likes?.gonderi?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                          <Heart className="w-3 h-3 text-destructive" /> Beğenilen Gönderiler ({savedData!.likes!.gonderi.length})
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {savedData!.likes!.gonderi.map((post: Record<string, any>) => (
                            <button
                              key={post.id}
                              onClick={() => openPostDetail(post.id)}
                              className="text-left p-4 bg-card border border-border rounded-xl hover:border-destructive/40 transition-all group"
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                {post.author?.avatar_url ? (
                                  <Image src={post.author.avatar_url} alt={post.author.display_name ?? ''} width={18} height={18} className="rounded-full" />
                                ) : (
                                  <div className="w-4.5 h-4.5 rounded-full bg-secondary flex items-center justify-center font-bold text-[9px] text-muted-foreground">
                                    {(post.author?.display_name ?? '?')[0].toUpperCase()}
                                  </div>
                                )}
                                <span className="text-[10px] font-bold text-muted-foreground">@{post.author?.username}</span>
                              </div>
                              <p className="text-xs text-foreground leading-relaxed line-clamp-2 group-hover:text-brand-primary transition-colors">{post.description}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Beğenilen Projeler */}
                    {(savedData?.likes?.proje?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                          <Heart className="w-3 h-3 text-pink-400" /> Beğenilen Projeler ({savedData!.likes!.proje.length})
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {savedData!.likes!.proje.map((proje: Record<string, any>) => (
                            <Link
                              key={proje.id}
                              href={`/projeler/${proje.id}`}
                              className="p-4 bg-card border border-border rounded-xl hover:border-pink-500/40 transition-all group"
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className="text-[10px] font-bold text-muted-foreground">@{proje.author?.username}</span>
                              </div>
                              <h4 className="text-xs font-bold text-foreground line-clamp-1 group-hover:text-pink-400 transition-colors">{proje.title}</h4>
                              <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{proje.description}</p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Empty state */}
                    {(savedData?.likes?.gonderi?.length ?? 0) === 0 &&
                      (savedData?.likes?.proje?.length ?? 0) === 0 && (
                      <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-xl">
                        <Heart className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">Henüz beğenilen içerik yok.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Forum Geçmişi */}
                {activitySubTab === 'forum_gecmisi' && (
                  <div className="space-y-3">
                    {(!savedData?.entryler || savedData.entryler.length === 0) ? (
                      <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-xl">
                        <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">Henüz yazılmış bir forum mesajı bulunmuyor.</p>
                      </div>
                    ) : (
                      savedData.entryler.map((entry) => (
                        <div key={entry.id} className="p-5 bg-card border border-border rounded-xl space-y-3 hover:border-brand-accent/40 transition-all shadow-sm">
                          <div className="flex justify-between items-start text-xs text-muted-foreground">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-foreground">📌 Forum Başlığı:</span>
                              <Link href={`/forum/${entry.topic?.slug}`} className="text-brand-accent font-bold hover:underline">
                                {entry.topic?.title || 'Forum Konusu'}
                              </Link>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-[11px]">{formatDate(entry.created_at)}</span>
                              {editingEntryId !== entry.id && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingEntryId(entry.id);
                                    setEditingEntryContent(entry.content);
                                  }}
                                  className="flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Düzenle
                                </button>
                              )}
                            </div>
                          </div>

                          {editingEntryId === entry.id ? (
                            <div className="space-y-2 pt-2">
                              <textarea
                                value={editingEntryContent}
                                onChange={(e) => setEditingEntryContent(e.target.value)}
                                rows={4}
                                className="w-full p-3 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
                                placeholder="Forum mesajınızı düzenleyin..."
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntryId(null)}
                                  className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-secondary"
                                >
                                  İptal
                                </button>
                                <button
                                  type="button"
                                  disabled={isSavingEntry}
                                  onClick={() => handleSaveEntry(entry.id)}
                                  className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover flex items-center gap-1.5"
                                >
                                  {isSavingEntry && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                  Kaydet
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap font-sans bg-secondary/20 p-3 rounded-lg border border-border/40">
                              {entry.content}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB: Forum Geçmişi (diğer profillerde ziyaretçi görünümü — Gizlidir) */}
        {activeTab === 'gecmis' && !isOwnProfile && (
          <div className="space-y-4">
            <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-xl">
              <Lock className="w-10 h-10 mx-auto mb-3 opacity-40 text-brand-primary" />
              <p className="font-bold text-foreground text-base">Forum Geçmişi Gizlidir</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                Gizlilik politikamız gereğince bu kullanıcının forum geçmişi ve paylaştığı mesajlar sadece hesap sahibi tarafından görüntülenebilir.
              </p>
            </div>
          </div>
        )}

        {/* TAB 4: Kaydedilenler */}
        {activeTab === 'kaydedilenler' && isOwnProfile && (
          <div className="space-y-6">
            {savedLoading ? (
              <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
            ) : (
              <>
                {/* Kaydedilen Makaleler */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <Bookmark className="w-4 h-4 text-brand-primary" />
                    Kaydedilen Makaleler ({savedData?.kaydedilenMakaleler?.length ?? 0})
                  </h3>
                  {(!savedData?.kaydedilenMakaleler || savedData.kaydedilenMakaleler.length === 0) ? (
                    <p className="text-xs text-muted-foreground">Kaydedilmiş makale bulunmuyor.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {savedData.kaydedilenMakaleler.map((makale) => (
                        <Link
                          key={makale.id}
                          href={`/makale/${makale.slug}`}
                          className="p-4 bg-card border border-border rounded-xl hover:border-brand-primary/30 transition-all"
                        >
                          <h4 className="font-semibold text-sm line-clamp-1 group-hover:text-brand-primary">{makale.title}</h4>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{makale.excerpt}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>


                {/* Kaydedilen Forumlar */}
                <div className="space-y-3 pt-4 border-t border-border">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <Bookmark className="w-4 h-4 text-brand-primary" />
                    Kaydedilen Forum Başlıkları ({savedData?.kaydedilenForumlar?.length ?? 0})
                  </h3>
                  {(!savedData?.kaydedilenForumlar || savedData.kaydedilenForumlar.length === 0) ? (
                    <p className="text-xs text-muted-foreground">Kaydedilmiş forum konusu bulunmuyor.</p>
                  ) : (
                    <div className="space-y-2">
                      {savedData.kaydedilenForumlar.map((forum) => (
                        <Link
                          key={forum.id}
                          href={`/forum/${forum.slug}`}
                          className="block p-4 bg-card border border-border rounded-xl hover:border-brand-primary/30 transition-all"
                        >
                          <h4 className="font-semibold text-sm line-clamp-1">{forum.title}</h4>
                          <span className="text-[10px] text-muted-foreground mt-1 block">
                            {formatDate(forum.created_at)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Kaydedilen Gönderiler */}
                <div className="space-y-3 pt-4 border-t border-border">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <Bookmark className="w-4 h-4 text-brand-primary" />
                    Kaydedilen Gönderiler ({savedData?.kaydedilenGonderiler?.length ?? 0})
                  </h3>
                  {(!savedData?.kaydedilenGonderiler || savedData.kaydedilenGonderiler.length === 0) ? (
                    <p className="text-xs text-muted-foreground">Kaydedilmiş gönderi bulunmuyor.</p>
                  ) : (
                    <div className="space-y-3">
                      {savedData.kaydedilenGonderiler.map((gonderi) => (
                        <button
                          key={gonderi.id}
                          type="button"
                          onClick={() => openPostDetail(gonderi.id)}
                          className="w-full text-left p-4 bg-card border border-border rounded-xl hover:border-brand-primary/30 transition-all"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            {gonderi.author?.avatar_url ? (
                              <div className="relative w-7 h-7 rounded-full overflow-hidden border border-border flex-shrink-0">
                                <Image src={gonderi.author.avatar_url} alt="" fill sizes="28px" className="object-cover" />
                              </div>
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold uppercase border border-border flex-shrink-0">
                                {(gonderi.author?.display_name ?? gonderi.author?.username ?? '?').slice(0, 2)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="text-xs font-semibold truncate block">{gonderi.author?.display_name ?? gonderi.author?.username}</span>
                              <span className="text-[10px] text-muted-foreground">{formatDate(gonderi.created_at)}</span>
                            </div>
                          </div>
                          {gonderi.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{gonderi.description}</p>
                          )}
                          {gonderi.image_urls && gonderi.image_urls.length > 0 && (
                            <div className="mt-2 flex gap-1.5">
                              {gonderi.image_urls.slice(0, 3).map((url: string, idx: number) => (
                                <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                                  <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                                </div>
                              ))}
                              {gonderi.image_urls.length > 3 && (
                                <div className="w-16 h-16 rounded-lg bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground flex-shrink-0">
                                  +{gonderi.image_urls.length - 3}
                                </div>
                              )}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 5: Koleksiyonlar */}
        {activeTab === 'koleksiyonlar' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <FolderHeart className="w-4 h-4 text-brand-primary" />
                Yayınlanan Koleksiyonlar ({savedData?.koleksiyonlar?.length ?? 0})
              </h3>

              {isOwnProfile && (
                <button
                  onClick={() => setShowColForm(!showColForm)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-semibold hover:bg-brand-primary-hover transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Yeni Koleksiyon
                </button>
              )}
            </div>

            {/* Yeni Koleksiyon Formu */}
            {showColForm && (
              <form onSubmit={handleCreateCollection} className="p-5 bg-card border border-border rounded-xl space-y-4">
                <h4 className="text-sm font-bold">Yeni Koleksiyon Oluştur</h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Koleksiyon Adı (örn: Osmanlı Tarihi Kitaplığı)"
                    value={colName}
                    onChange={(e) => setColName(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-brand-primary"
                  />
                  <textarea
                    placeholder="Koleksiyon açıklaması..."
                    value={colDesc}
                    onChange={(e) => setColDesc(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-brand-primary resize-none"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isPublic"
                      checked={colIsPublic}
                      onChange={(e) => setColIsPublic(e.target.checked)}
                      className="rounded text-brand-primary focus:ring-brand-primary"
                    />
                    <label htmlFor="isPublic" className="text-xs text-muted-foreground select-none">
                      Bu koleksiyonu herkese açık paylaş
                    </label>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover transition-colors"
                  >
                    Oluştur
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowColForm(false)}
                    className="px-4 py-1.5 rounded-full border border-border text-xs hover:bg-secondary transition-colors"
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}

            {savedLoading ? (
              <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
            ) : !savedData?.koleksiyonlar || savedData.koleksiyonlar.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">Gösterilebilecek koleksiyon bulunmuyor.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedData.koleksiyonlar.map((col) => (
                  <div key={col.id} className="p-5 bg-card border border-border rounded-xl flex flex-col justify-between shadow-sm relative overflow-hidden group">
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-base text-foreground leading-tight">{col.name}</h4>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {col.is_public ? <Globe className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                      {col.description && <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{col.description}</p>}

                      {/* Koleksiyon İçeriği */}
                      <div className="pt-2 space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest block">Koleksiyon Öğeleri ({col.ogeler?.length ?? 0}):</span>
                        {col.ogeler && col.ogeler.length > 0 ? (
                          <div className="space-y-1">
                            {col.ogeler.slice(0, 3).map((item: Record<string, any>) => (
                              <Link
                                key={item.oge_id}
                                href={item.oge_tipi === 'article' ? `/makale/${item.slug}` : `/forum/${item.slug}`}
                                className="flex items-center gap-1.5 text-xs text-brand-primary hover:underline line-clamp-1"
                              >
                                <span className="text-[9px] uppercase px-1 rounded bg-secondary text-muted-foreground">{item.oge_tipi === 'article' ? 'M' : 'F'}</span>
                                {item.title}
                              </Link>
                            ))}
                            {col.ogeler.length > 3 && (
                              <span className="text-[10px] text-muted-foreground">+{col.ogeler.length - 3} öge daha</span>
                            )}
                          </div>
                        ) : (
                          <p className="text-[10px] text-muted-foreground italic">Bu koleksiyon henüz boş.</p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-border/40">
                      {col.is_public && (
                        <button
                          onClick={() => handleShareCollection(col.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground text-[11px] font-semibold transition-colors"
                          title="Paylaşım linkini kopyala"
                        >
                          <Share2 className="w-3.5 h-3.5" /> Paylaş
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: Özgeçmiş */}
        {activeTab === 'ozgecmis' && (
          <div className="space-y-6">
            
            {/* 1. Deneyimler */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-brand-primary" /> Deneyim
                </h3>
                {isOwnProfile && (
                  <button
                    onClick={() => {
                      setEditingExpId(null);
                      setExpSirket('');
                      setExpPozisyon('');
                      setExpBaslangic('');
                      setExpBitis('');
                      setExpDevamEdiyor(false);
                      setExpAciklama('');
                      setExpKonum('');
                      setShowExpForm(!showExpForm);
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                  >
                    <Plus className="w-4 h-4" /> Ekle
                  </button>
                )}
              </div>

              {/* Deneyim Formu */}
              {isOwnProfile && showExpForm && (
                <form onSubmit={handleSaveExp} className="p-4 bg-secondary/10 border border-border rounded-lg space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Şirket / Kurum *</label>
                      <input
                        type="text"
                        value={expSirket}
                        onChange={(e) => setExpSirket(e.target.value)}
                        required
                        placeholder="Örn: Bilgisayar Kulübü veya ASELSAN"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Pozisyon / Rol *</label>
                      <input
                        type="text"
                        value={expPozisyon}
                        onChange={(e) => setExpPozisyon(e.target.value)}
                        required
                        placeholder="Örn: Frontend Geliştirici veya Üye"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">İstihdam Türü</label>
                      <select
                        value={expIstihdamTuru}
                        onChange={(e) => setExpIstihdamTuru(e.target.value)}
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      >
                        <option value="Tam Zamanlı">Tam Zamanlı</option>
                        <option value="Yarı Zamanlı">Yarı Zamanlı</option>
                        <option value="Staj">Staj</option>
                        <option value="Serbest">Serbest (Freelance)</option>
                        <option value="Gönüllü">Gönüllü</option>
                        <option value="Proje Bazlı">Proje Bazlı</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Başlangıç Tarihi *</label>
                      <input
                        type="month"
                        value={expBaslangic}
                        onChange={(e) => setExpBaslangic(e.target.value)}
                        required
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Bitiş Tarihi</label>
                      <input
                        type="month"
                        value={expBitis}
                        onChange={(e) => setExpBitis(e.target.value)}
                        disabled={expDevamEdiyor}
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="expDevamEdiyor"
                      checked={expDevamEdiyor}
                      onChange={(e) => setExpDevamEdiyor(e.target.checked)}
                      className="rounded text-brand-primary focus:ring-brand-primary"
                    />
                    <label htmlFor="expDevamEdiyor" className="text-xs text-muted-foreground select-none">
                      Şu anda bu rolde çalışıyorum / aktifim
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Konum</label>
                      <input
                        type="text"
                        value={expKonum}
                        onChange={(e) => setExpKonum(e.target.value)}
                        placeholder="Örn: Kayseri, Türkiye (veya Uzaktan)"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Açıklama</label>
                      <textarea
                        value={expAciklama}
                        onChange={(e) => setExpAciklama(e.target.value)}
                        placeholder="Rolünüz, projeleriniz ve sorumluluklarınız hakkında açıklama ekleyin..."
                        rows={3}
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary resize-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover transition-colors"
                    >
                      {editingExpId ? 'Güncelle' : 'Ekle'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowExpForm(false)}
                      className="px-4 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:bg-secondary transition-colors"
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              )}

              {/* Deneyim Listesi */}
              {experiencesList.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-2">Henüz deneyim bilgisi eklenmemiş.</p>
              ) : (
                <div className="space-y-4 divide-y divide-border/30">
                  {experiencesList.map((item, index) => (
                    <div key={item.id} className={cn("flex gap-4 items-start pt-4", index === 0 && "pt-0")}>
                      <div className="p-2.5 rounded-xl bg-secondary/50 border border-border text-muted-foreground flex-shrink-0 mt-1">
                        <Briefcase className="w-5 h-5 text-brand-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-foreground">{item.pozisyon}</h4>
                            <p className="text-xs text-muted-foreground font-medium">{item.sirket} • {item.istihdam_turu || 'Tam Zamanlı'}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {item.baslangic} – {item.bitis || 'Devam Ediyor'}
                              {item.konum && ` • 📍 ${item.konum}`}
                            </p>
                          </div>
                          {isOwnProfile && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleEditExp(item)}
                                className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteExp(item.id)}
                                className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        {item.aciklama && (
                          <p className="text-xs text-muted-foreground leading-relaxed mt-2 whitespace-pre-line bg-secondary/20 p-2.5 rounded-lg border border-border/30">
                            {item.aciklama}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Eğitim */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-brand-primary" /> Eğitim
                </h3>
                {isOwnProfile && (
                  <button
                    onClick={() => {
                      setEditingEduId(null);
                      setEduOkul('');
                      setEduBolum('');
                      setEduDerece('Lisans');
                      setEduBaslangic('');
                      setEduBitis('');
                      setEduDevamEdiyor(false);
                      setEduNot('');
                      setEduAciklama('');
                      setShowEduForm(!showEduForm);
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                  >
                    <Plus className="w-4 h-4" /> Ekle
                  </button>
                )}
              </div>

              {/* Eğitim Formu */}
              {isOwnProfile && showEduForm && (
                <form onSubmit={handleSaveEdu} className="p-4 bg-secondary/10 border border-border rounded-lg space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Okul / Üniversite *</label>
                      <input
                        type="text"
                        value={eduOkul}
                        onChange={(e) => setEduOkul(e.target.value)}
                        required
                        placeholder="Örn: Üniversite"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Bölüm / Program *</label>
                      <input
                        type="text"
                        value={eduBolum}
                        onChange={(e) => setEduBolum(e.target.value)}
                        required
                        placeholder="Örn: Bilgisayar Mühendisliği"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Derece</label>
                      <select
                        value={eduDerece}
                        onChange={(e) => setEduDerece(e.target.value)}
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      >
                        <option value="Lisans">Lisans</option>
                        <option value="Yüksek Lisans">Yüksek Lisans</option>
                        <option value="Doktora">Doktora</option>
                        <option value="Ön Lisans">Ön Lisans</option>
                        <option value="Lise">Lise</option>
                        <option value="Sertifika">Sertifika Programı</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Başlangıç Yılı (YYYY) *</label>
                      <input
                        type="number"
                        min="1980"
                        max="2100"
                        value={eduBaslangic}
                        onChange={(e) => setEduBaslangic(e.target.value)}
                        required
                        placeholder="Örn: 2022"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Mezuniyet Yılı</label>
                      <input
                        type="number"
                        min="1980"
                        max="2100"
                        value={eduBitis}
                        onChange={(e) => setEduBitis(e.target.value)}
                        disabled={eduDevamEdiyor}
                        placeholder="Örn: 2026"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Not / Ortalama</label>
                      <input
                        type="text"
                        value={eduNot}
                        onChange={(e) => setEduNot(e.target.value)}
                        placeholder="Örn: 3.45 / 4.00"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="eduDevamEdiyor"
                      checked={eduDevamEdiyor}
                      onChange={(e) => setEduDevamEdiyor(e.target.checked)}
                      className="rounded text-brand-primary focus:ring-brand-primary"
                    />
                    <label htmlFor="eduDevamEdiyor" className="text-xs text-muted-foreground select-none">
                      Hala öğrenim görmekteyim
                    </label>
                  </div>

                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">Açıklama / Aktiviteler</label>
                    <textarea
                      value={eduAciklama}
                      onChange={(e) => setEduAciklama(e.target.value)}
                      placeholder="Kulüp faaliyetleri, aldığınız önemli dersler veya projelerinizi ekleyebilirsiniz..."
                      rows={3}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary resize-none"
                    />
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover transition-colors"
                    >
                      {editingEduId ? 'Güncelle' : 'Ekle'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEduForm(false)}
                      className="px-4 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:bg-secondary transition-colors"
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              )}

              {/* Eğitim Listesi */}
              {educationsList.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-2">Henüz eğitim bilgisi eklenmemiş.</p>
              ) : (
                <div className="space-y-4 divide-y divide-border/30">
                  {educationsList.map((item, index) => (
                    <div key={item.id} className={cn("flex gap-4 items-start pt-4", index === 0 && "pt-0")}>
                      <div className="p-2.5 rounded-xl bg-secondary/50 border border-border text-muted-foreground flex-shrink-0 mt-1">
                        <GraduationCap className="w-5 h-5 text-brand-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-foreground">{item.okul}</h4>
                            <p className="text-xs text-muted-foreground font-medium">{item.derece || 'Lisans'} • {item.bolum}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {item.baslangic} – {item.bitis || 'Devam Ediyor'}
                              {item.not && ` • Ortalama: ${item.not}`}
                            </p>
                          </div>
                          {isOwnProfile && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleEditEdu(item)}
                                className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteEdu(item.id)}
                                className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        {item.aciklama && (
                          <p className="text-xs text-muted-foreground leading-relaxed mt-2 whitespace-pre-line bg-secondary/20 p-2.5 rounded-lg border border-border/30">
                            {item.aciklama}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Sertifikalar ve Kurslar */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Award className="w-5 h-5 text-brand-primary" /> Sertifikalar & Kurslar
                </h3>
                {isOwnProfile && (
                  <button
                    onClick={() => {
                      setEditingCertId(null);
                      setCertKurum('');
                      setCertAd('');
                      setCertTarih('');
                      setCertSonGecerlilik('');
                      setCertSureSiz(true);
                      setCertUrl('');
                      setCertKimlikNo('');
                      setShowCertForm(!showCertForm);
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                  >
                    <Plus className="w-4 h-4" /> Ekle
                  </button>
                )}
              </div>

              {/* Sertifika Formu */}
              {isOwnProfile && showCertForm && (
                <form onSubmit={handleSaveCert} className="p-4 bg-secondary/10 border border-border rounded-lg space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Sertifika / Kurs Adı *</label>
                      <input
                        type="text"
                        value={certAd}
                        onChange={(e) => setCertAd(e.target.value)}
                        required
                        placeholder="Örn: React Başlangıç Sertifikası"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Veren Kurum *</label>
                      <input
                        type="text"
                        value={certKurum}
                        onChange={(e) => setCertKurum(e.target.value)}
                        required
                        placeholder="Örn: Coursera, BTK Akademi, Udemy"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Veriliş Tarihi *</label>
                      <input
                        type="month"
                        value={certTarih}
                        onChange={(e) => setCertTarih(e.target.value)}
                        required
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Son Geçerlilik Tarihi</label>
                      <input
                        type="month"
                        value={certSonGecerlilik}
                        onChange={(e) => setCertSonGecerlilik(e.target.value)}
                        disabled={certSureSiz}
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary disabled:opacity-50"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="certSureSiz"
                          checked={certSureSiz}
                          onChange={(e) => setCertSureSiz(e.target.checked)}
                          className="rounded text-brand-primary focus:ring-brand-primary"
                        />
                        <label htmlFor="certSureSiz" className="text-xs text-muted-foreground select-none">
                          Bu sertifikanın süresi dolmuyor
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Sertifika URL'i (Varsa)</label>
                      <input
                        type="url"
                        value={certUrl}
                        onChange={(e) => setCertUrl(e.target.value)}
                        placeholder="Örn: https://coursera.org/verify/..."
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Sertifika Kimlik Numarası</label>
                      <input
                        type="text"
                        value={certKimlikNo}
                        onChange={(e) => setCertKimlikNo(e.target.value)}
                        placeholder="Örn: CERT-12345678"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover transition-colors"
                    >
                      {editingCertId ? 'Güncelle' : 'Ekle'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCertForm(false)}
                      className="px-4 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:bg-secondary transition-colors"
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              )}

              {/* Sertifika Listesi */}
              {certificationsList.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-2">Henüz sertifika/kurs bilgisi eklenmemiş.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {certificationsList.map((item) => (
                    <div key={item.id} className="p-4 bg-secondary/20 border border-border/40 rounded-xl relative group flex gap-3">
                      <div className="p-2 rounded-lg bg-secondary border border-border text-muted-foreground h-fit">
                        <Award className="w-5 h-5 text-brand-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs text-foreground leading-tight">{item.ad}</h4>
                        <p className="text-[10px] text-muted-foreground font-medium mt-0.5">{item.kurum}</p>
                        <p className="text-[9px] text-muted-foreground mt-0.5">
                          Alınan Tarih: {item.tarih} {item.son_gecerlilik ? `– Geçerlilik: ${item.son_gecerlilik}` : '• Süresiz'}
                        </p>
                        {item.kimlik_no && <p className="text-[9px] text-muted-foreground mt-0.5 font-mono">ID: {item.kimlik_no}</p>}
                        
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-primary hover:underline mt-2"
                          >
                            Sertifikayı Görüntüle <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>

                      {isOwnProfile && (
                        <div className="absolute top-2 right-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleEditCert(item)}
                            className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteCert(item.id)}
                            className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-all"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Diller & Beceriler Yan Yana */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Diller */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Languages className="w-5 h-5 text-brand-primary" /> Bilinen Diller
                  </h3>
                  {isOwnProfile && (
                    <button
                      onClick={() => {
                        setLangAd('');
                        setLangSeviye('B2');
                        setShowLangForm(!showLangForm);
                      }}
                      className="flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                    >
                      <Plus className="w-4 h-4" /> Ekle
                    </button>
                  )}
                </div>

                {/* Dil Formu */}
                {isOwnProfile && showLangForm && (
                  <form onSubmit={handleSaveLang} className="p-3 bg-secondary/10 border border-border rounded-lg space-y-3">
                    <div className="grid grid-cols-1 gap-2">
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Dil Adı *</label>
                        <input
                          type="text"
                          value={langAd}
                          onChange={(e) => setLangAd(e.target.value)}
                          required
                          placeholder="Örn: İngilizce, Almanca, Türkçe"
                          className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Seviye</label>
                        <select
                          value={langSeviye}
                          onChange={(e) => setLangSeviye(e.target.value as 'Ana Dil' | 'C2' | 'C1' | 'B2' | 'B1' | 'A2' | 'A1')}
                          className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                        >
                          <option value="Ana Dil">Ana Dil (Native)</option>
                          <option value="C2">C2 (İleri Seviye / Profesyonel)</option>
                          <option value="C1">C1 (İleri Seviye)</option>
                          <option value="B2">B2 (Orta Üst Seviye)</option>
                          <option value="B1">B1 (Orta Seviye)</option>
                          <option value="A2">A2 (Başlangıç Üst Seviye)</option>
                          <option value="A1">A1 (Başlangıç Seviye)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end">
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-[11px] font-bold hover:bg-red-700 transition-colors"
                      >
                        Kaydet
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLangForm(false)}
                        className="px-3 py-1 rounded-full border border-border text-[11px] text-muted-foreground hover:bg-secondary transition-colors"
                      >
                        İptal
                      </button>
                    </div>
                  </form>
                )}

                {/* Dil Listesi */}
                {languagesList.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-2">Henüz dil bilgisi eklenmemiş.</p>
                ) : (
                  <div className="space-y-2">
                    {languagesList.map((item) => (
                      <div key={item.id} className="flex justify-between items-center p-2.5 rounded-lg bg-secondary/30 border border-border/40 hover:border-border/60 transition-all">
                        <div>
                          <span className="font-bold text-xs text-foreground block">{item.ad}</span>
                          <span className="text-[10px] text-muted-foreground font-semibold">{item.seviye}</span>
                        </div>
                        {isOwnProfile && (
                          <button
                            onClick={() => handleDeleteLang(item.id)}
                            className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-secondary/50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Beceriler */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
                <div className="pb-2 border-b border-border/40">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Check className="w-5 h-5 text-brand-primary" /> Beceriler & Yetenekler
                  </h3>
                </div>

                {/* Beceri Formu */}
                {isOwnProfile && (
                  <form onSubmit={handleSaveSkill} className="flex gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Yeni beceri (Örn: Python, UI Tasarımı)..."
                      className="flex-1 px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      maxLength={40}
                    />
                    <button
                      type="submit"
                      disabled={!newSkill.trim()}
                      className="px-3.5 rounded-lg bg-secondary hover:bg-secondary-hover border border-border text-muted-foreground hover:text-foreground font-bold text-xs transition-colors disabled:opacity-50"
                    >
                      Ekle
                    </button>
                  </form>
                )}

                {/* Beceri Listesi */}
                {skillsList.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-2">Henüz beceri eklenmemiş.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skillsList.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/60 text-foreground border border-border"
                      >
                        {skill}
                        {isOwnProfile && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSkill(skill)}
                            className="text-muted-foreground hover:text-destructive transition-colors ml-1 font-bold"
                            title="Sil"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 5. Sosyal Medya Bağlantıları */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Link2 className="w-5 h-5 text-brand-primary" /> Sosyal Medya Bağlantıları
                </h3>
                {isOwnProfile && (
                  <button
                    onClick={() => {
                      setSocLinkedin(sosyalBaglantilar?.linkedin || '');
                      setSocGithub(sosyalBaglantilar?.github || '');
                      setSocTwitter(sosyalBaglantilar?.twitter || '');
                      setSocWebsite(sosyalBaglantilar?.website || '');
                      setSocInstagram(sosyalBaglantilar?.instagram || '');
                      setSocYoutube(sosyalBaglantilar?.youtube || '');
                      setShowSocialForm(!showSocialForm);
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                )}
              </div>

              {/* Sosyal Medya Formu */}
              {isOwnProfile && showSocialForm && (
                <form onSubmit={handleSaveSocial} className="p-4 bg-secondary/10 border border-border rounded-lg space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">LinkedIn URL</label>
                      <input
                        type="url"
                        value={socLinkedin}
                        onChange={(e) => setSocLinkedin(e.target.value)}
                        placeholder="https://linkedin.com/in/kullaniciadi"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">GitHub URL</label>
                      <input
                        type="url"
                        value={socGithub}
                        onChange={(e) => setSocGithub(e.target.value)}
                        placeholder="https://github.com/kullaniciadi"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Twitter / X URL</label>
                      <input
                        type="url"
                        value={socTwitter}
                        onChange={(e) => setSocTwitter(e.target.value)}
                        placeholder="https://x.com/kullaniciadi"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Kişisel Web Sitesi</label>
                      <input
                        type="url"
                        value={socWebsite}
                        onChange={(e) => setSocWebsite(e.target.value)}
                        placeholder="https://kisiselsite.com"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Instagram URL</label>
                      <input
                        type="url"
                        value={socInstagram}
                        onChange={(e) => setSocInstagram(e.target.value)}
                        placeholder="https://instagram.com/kullaniciadi"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">YouTube URL</label>
                      <input
                        type="url"
                        value={socYoutube}
                        onChange={(e) => setSocYoutube(e.target.value)}
                        placeholder="https://youtube.com/@kanaladi"
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover transition-colors"
                    >
                      Güncelle
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSocialForm(false)}
                      className="px-4 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:bg-secondary transition-colors"
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              )}

              {/* Sosyal Medya Bağlantı Listesi */}
              {!(sosyalBaglantilar?.linkedin || sosyalBaglantilar?.github || sosyalBaglantilar?.twitter || sosyalBaglantilar?.website || sosyalBaglantilar?.instagram || sosyalBaglantilar?.youtube) ? (
                <p className="text-xs text-muted-foreground italic py-2">Sosyal medya bağlantısı eklenmemiş.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {sosyalBaglantilar?.linkedin && (
                    <a
                      href={sosyalBaglantilar.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0077b5]/10 hover:bg-[#0077b5]/20 text-[#0077b5] border border-[#0077b5]/20 text-xs font-semibold transition-all"
                    >
                      LinkedIn
                    </a>
                  )}
                  {sosyalBaglantilar?.github && (
                    <a
                      href={sosyalBaglantilar.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground/10 hover:bg-foreground/20 text-foreground border border-border text-xs font-semibold transition-all"
                    >
                      GitHub
                    </a>
                  )}
                  {sosyalBaglantilar?.twitter && (
                    <a
                      href={sosyalBaglantilar.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-500 border border-sky-500/20 text-xs font-semibold transition-all"
                    >
                      Twitter / X
                    </a>
                  )}
                  {sosyalBaglantilar?.website && (
                    <a
                      href={sosyalBaglantilar.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 text-xs font-semibold transition-all"
                    >
                      Web Sitesi
                    </a>
                  )}
                  {sosyalBaglantilar?.instagram && (
                    <a
                      href={sosyalBaglantilar.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 text-pink-500 border border-pink-500/20 text-xs font-semibold transition-all"
                    >
                      Instagram
                    </a>
                  )}
                  {sosyalBaglantilar?.youtube && (
                    <a
                      href={sosyalBaglantilar.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/10 hover:bg-red-600/20 text-red-600 border border-red-600/20 text-xs font-semibold transition-all"
                    >
                      YouTube
                    </a>
                  )}
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* ─── Takipçi / Takip Edilen Modalı (Instagram Tarzı) ──────────────── */}
      <AnimatePresence>
        {showConnectionsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop Arka Plan fluluğu */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConnectionsModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Penceresi */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-sm bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-10"
            >
              {/* Üst Kısım */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="text-sm font-bold text-foreground">
                  {connectionsType === 'followers' ? 'Takipçiler' : 'Takip Edilenler'}
                </span>
                <button
                  onClick={() => setShowConnectionsModal(false)}
                  className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Kullanıcı Listesi */}
              <div className="max-h-[350px] overflow-y-auto p-3 space-y-3">
                {connectionsLoading ? (
                  <div className="py-8 flex justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-brand-primary" />
                  </div>
                ) : (connectionsType === 'followers' ? connectionsData.followers : connectionsData.following).length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-xs">Henüz kimse bulunmuyor.</p>
                  </div>
                ) : (
                  (connectionsType === 'followers' ? connectionsData.followers : connectionsData.following).map((u) => {
                    const isMe = u.id === dbUser?.id;
                    const uDisplayName = u.display_name ?? u.username;

                    return (
                      <div key={u.id} className="flex items-center justify-between gap-3 p-1.5 rounded-lg hover:bg-secondary/20 transition-all duration-200">
                        {/* Avatar + İsimler */}
                        <Link
                          href={`/${u.username}`}
                          onClick={() => setShowConnectionsModal(false)}
                          className="flex items-center gap-3 min-w-0 flex-1 hover:opacity-85 transition-opacity"
                        >
                          {u.avatar_url ? (
                            <div className="relative w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                              <Image
                                src={u.avatar_url}
                                alt={uDisplayName}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground flex-shrink-0">
                              {uDisplayName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground truncate">@{u.username}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{uDisplayName}</p>
                          </div>
                        </Link>

                        {/* Takip Et / Çıkar Butonu */}
                        {isAuthenticated && !isMe && (
                          <button
                            onClick={() => handleModalFollow(u.id)}
                            className={cn(
                              "px-3 py-1 rounded-md text-[10px] font-bold transition-all duration-150 flex-shrink-0",
                              u.isFollowing
                                ? "bg-secondary text-foreground border border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/20"
                                : "bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all"
                            )}
                          >
                            {u.isFollowing ? "Takibi Bırak" : "Takip Et"}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
