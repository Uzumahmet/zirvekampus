'use client';

import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/app/providers';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { useSearchParams, useRouter } from 'next/navigation';

import {
  FolderCode, Plus, Search, GraduationCap, Heart, MessageSquare, Eye, Calendar, Sparkles, Loader2, Link2, Video
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProjeWithAuthor } from '@/types';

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
  'Havacılık ve Uzay Bilimleri Fakültesi',
  'Güzel Sanatlar Fakültesi',
  'Diğer',
];

interface ProjeCardItem extends ProjeWithAuthor {
  presentation_url?: string;
}

function ProjelerPageContent() {
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const { t, language } = useTranslation();
  const searchParams = useSearchParams();

  // Akış Eyaletleri
  const [projects, setProjects] = useState<ProjeCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');

  const router = useRouter();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        headers['Authorization'] = `Bearer ${firebaseUser.idToken}`;
      }
      
      let url = '/api/projects?limit=30';
      if (selectedFaculty) url += `&fakulte=${encodeURIComponent(selectedFaculty)}`;
      if (query.trim()) url += `&q=${encodeURIComponent(query.trim())}`;

      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [firebaseUser, selectedFaculty, query]);

  useEffect(() => {
    const handlePostUpdated = (e: Event) => {
      const { id, likes_count, comment_count, liked_by_me } = (e as CustomEvent).detail;
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id === id) {
            return {
              ...proj,
              likes_count: likes_count !== undefined ? likes_count : proj.likes_count,
              comment_count: comment_count !== undefined ? comment_count : proj.comment_count,
              liked_by_me: liked_by_me !== undefined ? liked_by_me : proj.liked_by_me,
            };
          }
          return proj;
        })
      );
    };

    const handleProjectCreated = () => {
      fetchProjects();
    };

    window.addEventListener('post-updated', handlePostUpdated);
    window.addEventListener('project-created', handleProjectCreated);
    return () => {
      window.removeEventListener('post-updated', handlePostUpdated);
      window.removeEventListener('project-created', handleProjectCreated);
    };
  }, []);

  useEffect(() => {
    if ((searchParams.get('yeni') === 'true' || searchParams.get('yeni_proje') === 'true') && isAuthenticated) {
      window.dispatchEvent(new CustomEvent('open-project-modal'));
      router.replace('/projeler', { scroll: false });
    }
  }, [searchParams, isAuthenticated, router]);

  // Proje Beğenme (Akıştan)
  const handleLike = async (projectId: string, e: React.MouseEvent) => {
    e.preventDefault(); // Detay sayfasına gitmeyi engelle
    if (!isAuthenticated || !firebaseUser) {
      window.location.href = '/giris-yap';
      return;
    }

    try {
      const res = await fetch(`/api/projects/${projectId}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setProjects((prev) =>
          prev.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  liked_by_me: data.liked,
                  likes_count: data.likes_count,
                }
              : proj
          )
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Üst Başlık ve Aksiyon */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-border pb-8 mb-10 text-center sm:text-left">
        <div>
          <div className="flex items-center gap-3 justify-center sm:justify-start mb-2">
            <div className="p-2.5 rounded-xl bg-brand-primary/10 border border-brand-primary/20">
              <FolderCode className="w-6 h-6 text-brand-primary" />
            </div>
            <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
              {t('projects.title')}
            </h1>
          </div>
          <p className="text-muted-foreground text-sm max-w-xl leading-relaxed">
            {t('projects.subtitle')}
          </p>
        </div>

        {isAuthenticated && (
          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('open-project-modal'));
            }}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all transition-colors font-bold text-sm shadow-lg shadow-brand-primary/10"
          >
            <Plus className="w-4 h-4" />
            {t('projects.newProject')}
          </button>
        )}
      </div>

      {/* Arama & Fakülte Filtreleri */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-8 max-w-4xl mx-auto">
        <div className="relative flex-1 w-full">
          <Search className="absolute inset-y-0 left-3.5 my-auto w-4.5 h-4.5 text-muted-foreground" />
          <input
            type="text"
            placeholder={t('explore.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-card border border-border text-sm focus:outline-none focus:border-brand-primary transition-all"
          />
        </div>

        <div className="relative w-full md:w-72">
          <GraduationCap className="absolute inset-y-0 left-3.5 my-auto w-4.5 h-4.5 text-muted-foreground" />
          <select
            value={selectedFaculty}
            onChange={(e) => setSelectedFaculty(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-card border border-border text-sm focus:outline-none focus:border-brand-primary transition-all appearance-none cursor-pointer"
          >
            <option value="">{t('explore.allFaculties')}</option>
            {ERU_FAKULTELERI.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Akış Listesi */}
      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-3xl max-w-lg mx-auto">
          <FolderCode className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="font-semibold text-foreground">{t('home.noProjects')}</p>
          <p className="text-xs text-muted-foreground mt-1">Farklı bir fakülte seçmeyi veya arama yapmayı deneyin.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {projects.map((project, idx) => {
            const authorName = project.author?.display_name || project.author?.username || 'Öğrenci';
            const mainImage = project.cover_image_url ||
              (Array.isArray(project.image_urls) ? project.image_urls[0] : typeof project.image_urls === 'string' && (project.image_urls as string).startsWith('[') ? JSON.parse(project.image_urls as string)?.[0] : project.image_urls) ||
              '/assets/logo-dark.svg';

            return (
              <Link
                key={project.id}
                href={`/projeler/${project.id}`}
                className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                {/* Görsel Kapak (Instagram tarzı) */}
                <div className="relative aspect-[4/3] bg-secondary overflow-hidden">
                  <Image
                    src={mainImage}
                    alt={project.title}
                    fill
                    priority={idx < 3}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 bg-background/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-semibold text-foreground border border-border">
                    {project.faculty}
                  </div>
                  {project.presentation_url && (
                    <div className="absolute top-3 right-3 bg-blue-600/90 text-white backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-md">
                      <Video className="w-3 h-3" />
                      <span>Sunum Videosu</span>
                    </div>
                  )}
                </div>

                {/* İçerik */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-lg text-foreground line-clamp-1 group-hover:text-brand-primary transition-colors mb-1">
                      {project.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-3 mb-4 leading-normal">
                      {project.description}
                    </p>
                  </div>

                  {/* Yazar ve İstatistikler */}
                  <div className="border-t border-border pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {project.author?.avatar_url ? (
                        <div className="relative w-7 h-7 rounded-full overflow-hidden border border-border">
                          <Image src={project.author.avatar_url} alt={authorName} fill sizes="28px" className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold text-muted-foreground uppercase">
                          {authorName.slice(0, 2)}
                        </div>
                      )}
                      <span className="text-xs text-muted-foreground font-medium truncate max-w-[100px]">
                        {authorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-muted-foreground">
                      <button
                        onClick={(e) => handleLike(project.id, e)}
                        className={cn(
                          'flex items-center gap-1 text-xs hover:text-destructive transition-colors',
                          project.liked_by_me && 'text-destructive'
                        )}
                      >
                        <Heart className={cn('w-4 h-4', project.liked_by_me && 'fill-current')} />
                        <span>{project.likes_count}</span>
                      </button>
                      <div className="flex items-center gap-1 text-xs">
                        <MessageSquare className="w-4 h-4" />
                        <span>{project.comment_count}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default function ProjelerPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    }>
      <ProjelerPageContent />
    </Suspense>
  );
}
