'use client';

import React from 'react';
import type { Deneyim, Egitim, Sertifika, Dil } from '@/types';
import type { Kullanici } from '@/types';
import { Mail, Globe, MapPin, Linkedin, Github, Twitter, Instagram, ExternalLink, Briefcase, GraduationCap, Award, Languages, Tag, CheckCircle2, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CVTemplate {
  id: string;
  name: string;
  description: string;
  is_premium: boolean;
}

export const CV_TEMPLATES: CVTemplate[] = [
  {
    id: 'klasik',
    name: 'Klasik (LinkedIn / Europass)',
    description: 'Temiz, profesyonel tek sütunlu kronolojik düzen',
    is_premium: false,
  },
  {
    id: 'modern',
    name: 'Modern (İki Sütunlu)',
    description: 'Sol taraf iletişim ve skills, sağ taraf deneyim ve eğitim düzeni',
    is_premium: false,
  },
];

/**
  * Premium Mimari Kontrolü:
  * İleride bir şablon `is_premium: true` yapıldığında kullanıcının premium paketini
  * kontrol etmek için bu yardımcı fonksiyon kullanılır. Şimdilik `hasPremium` kilit açma
  * kontrolü varsayılan olarak `true` döner (hiçbir kilit gösterilmez).
  */
export function canAccessTemplate(template: CVTemplate, user?: Record<string, unknown> | null): boolean {
  if (!template.is_premium) return true;
  const userHasPremium = Boolean(user?.has_premium ?? true); // Gelecekte gerçek premium durumuna bağlanabilir
  return userHasPremium;
}

interface CVTemplateProps {
  user: Kullanici;
  templateId: string;
}

export function CVTemplateRenderer({ user, templateId }: CVTemplateProps) {
  const template = CV_TEMPLATES.find((t) => t.id === templateId) || CV_TEMPLATES[0];

  if (!canAccessTemplate(template, user)) {
    return (
      <div className="p-12 text-center bg-card border border-border rounded-3xl space-y-4 my-8">
        <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-foreground">Bu CV Şablonu Premium Özelliktir</h3>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          Bu şablonu kullanmak için Premium üye olmanız gerekmektedir.
        </p>
      </div>
    );
  }

  if (template.id === 'modern') {
    return <ModernCVTemplate user={user} />;
  }

  return <KlasikCVTemplate user={user} />;
}

// ─── KLASİK ŞABLON (Tek / Kronolojik Sütun) ──────────────────────────────────
function KlasikCVTemplate({ user }: { user: Kullanici }) {
  const experiences: Deneyim[] = user.experiences || [];
  const educations: Egitim[] = user.educations || [];
  const certifications: Sertifika[] = user.certifications || [];
  const languages: Dil[] = user.languages || [];
  const skills: string[] = user.skills || [];
  const sosyal = user.social_links || {};

  return (
    <div className="bg-white text-slate-900 font-sans p-8 md:p-12 shadow-xl border border-slate-200 rounded-2xl max-w-4xl mx-auto space-y-8 text-left">
      {/* BAŞLIK VE İLETİŞİM */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            {user.display_name || user.username}
          </h1>
          {user.faculty && !user.is_faculty_hidden && (
            <p className="text-sm font-semibold text-blue-600 mt-1">
              {user.faculty}
            </p>
          )}
          {user.bio && (
            <p className="text-xs text-slate-600 mt-2 max-w-xl leading-relaxed">
              {user.bio}
            </p>
          )}
        </div>

        {/* İletişim Bilgileri (Telefon gizlilik kararı gereği hariç tutulmuştur) */}
        <div className="space-y-1.5 text-xs text-slate-600 flex-shrink-0">
          {user.email && (
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{user.email}</span>
            </div>
          )}
          {sosyal.website && (
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <a href={sosyal.website} target="_blank" rel="noreferrer" className="hover:underline text-blue-600">
                {sosyal.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
          {sosyal.linkedin && (
            <div className="flex items-center gap-2">
              <Linkedin className="w-3.5 h-3.5 text-slate-400" />
              <a href={sosyal.linkedin} target="_blank" rel="noreferrer" className="hover:underline text-blue-600">
                LinkedIn
              </a>
            </div>
          )}
          {sosyal.github && (
            <div className="flex items-center gap-2">
              <Github className="w-3.5 h-3.5 text-slate-400" />
              <a href={sosyal.github} target="_blank" rel="noreferrer" className="hover:underline text-blue-600">
                GitHub
              </a>
            </div>
          )}
        </div>
      </div>

      {/* İŞ VE STAJ DENEYİMLERİ */}
      {experiences.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1.5 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-600" /> Deneyim
          </h2>
          <div className="space-y-4">
            {experiences.map((exp) => (
              <div key={exp.id} className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <h3 className="text-sm font-bold text-slate-900">{exp.pozisyon}</h3>
                  <span className="text-xs text-slate-500 font-medium">
                    {exp.baslangic} – {exp.bitis || 'Devam Ediyor'}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  {exp.sirket} {exp.istihdam_turu && `• ${exp.istihdam_turu}`} {exp.konum && `• 📍 ${exp.konum}`}
                </p>
                {exp.aciklama && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                    {exp.aciklama}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* EĞİTİM BİLGİLERİ */}
      {educations.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1.5 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-blue-600" /> Eğitim
          </h2>
          <div className="space-y-4">
            {educations.map((edu) => (
              <div key={edu.id} className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <h3 className="text-sm font-bold text-slate-900">{edu.okul}</h3>
                  <span className="text-xs text-slate-500 font-medium">
                    {edu.baslangic} – {edu.bitis || 'Devam Ediyor'}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  {edu.bolum} {edu.derece && `• ${edu.derece}`} {edu.not && `• Not Ortalaması: ${edu.not}`}
                </p>
                {edu.aciklama && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {edu.aciklama}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SERTİFİKALAR */}
      {certifications.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1.5 flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-600" /> Sertifikalar
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {certifications.map((cert) => (
              <div key={cert.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-0.5">
                <h3 className="text-xs font-bold text-slate-900">{cert.ad}</h3>
                <p className="text-[11px] text-slate-600 font-medium">{cert.kurum}</p>
                <p className="text-[10px] text-slate-500">
                  {cert.tarih || 'Tarih belirtilmedi'} {cert.son_gecerlilik ? `(Geçerlilik: ${cert.son_gecerlilik})` : '(Süresiz)'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* YABANCI DİLLER & BECERİLER */}
      {(languages.length > 0 || skills.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
          {languages.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                <Languages className="w-4 h-4 text-blue-600" /> Diller
              </h2>
              <div className="space-y-1.5">
                {languages.map((lang) => (
                  <div key={lang.id} className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-800">{lang.ad}</span>
                    <span className="text-slate-500 font-medium text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {lang.seviye}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {skills.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                <Tag className="w-4 h-4 text-blue-600" /> Beceriler
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-semibold rounded-md"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// ─── MODERN ŞABLON (İki Sütunlu Sol Sidebar Düzeni) ──────────────────────────
function ModernCVTemplate({ user }: { user: Kullanici }) {
  const experiences: Deneyim[] = user.experiences || [];
  const educations: Egitim[] = user.educations || [];
  const certifications: Sertifika[] = user.certifications || [];
  const languages: Dil[] = user.languages || [];
  const skills: string[] = user.skills || [];
  const sosyal = user.social_links || {};

  return (
    <div className="bg-white text-slate-900 font-sans shadow-xl border border-slate-200 rounded-2xl max-w-4xl mx-auto overflow-hidden grid grid-cols-1 md:grid-cols-12 text-left">
      {/* SOL SÜTUN (Sidebar) */}
      <div className="md:col-span-4 bg-slate-900 text-slate-100 p-8 space-y-8">
        {/* Profil Resmi & Başlık */}
        <div className="space-y-3">
          {user.avatar_url && (
            <img
              src={user.avatar_url}
              alt={user.display_name || user.username}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-slate-700"
            />
          )}
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              {user.display_name || user.username}
            </h1>
            {user.faculty && !user.is_faculty_hidden && (
              <p className="text-xs text-blue-400 font-semibold mt-1">
                {user.faculty}
              </p>
            )}
          </div>
        </div>

        {/* İletişim Bilgileri */}
        <div className="space-y-2.5 text-xs text-slate-300 border-t border-slate-800 pt-6">
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">İletişim</h2>
          {user.email && (
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span className="truncate">{user.email}</span>
            </div>
          )}
          {sosyal.website && (
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <a href={sosyal.website} target="_blank" rel="noreferrer" className="hover:underline text-blue-400 truncate">
                {sosyal.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
          {sosyal.linkedin && (
            <div className="flex items-center gap-2">
              <Linkedin className="w-3.5 h-3.5 text-slate-500" />
              <a href={sosyal.linkedin} target="_blank" rel="noreferrer" className="hover:underline text-blue-400">
                LinkedIn
              </a>
            </div>
          )}
          {sosyal.github && (
            <div className="flex items-center gap-2">
              <Github className="w-3.5 h-3.5 text-slate-500" />
              <a href={sosyal.github} target="_blank" rel="noreferrer" className="hover:underline text-blue-400">
                GitHub
              </a>
            </div>
          )}
        </div>

        {/* Diller */}
        {languages.length > 0 && (
          <div className="space-y-3 border-t border-slate-800 pt-6">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Diller</h2>
            <div className="space-y-2">
              {languages.map((lang) => (
                <div key={lang.id} className="text-xs">
                  <div className="font-semibold text-slate-200">{lang.ad}</div>
                  <div className="text-[10px] text-slate-400">{lang.seviye}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Beceriler */}
        {skills.length > 0 && (
          <div className="space-y-3 border-t border-slate-800 pt-6">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Beceriler</h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="px-2 py-1 bg-slate-800 text-slate-200 text-[10px] font-medium rounded-md border border-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SAĞ SÜTUN (Ana Gövde) */}
      <div className="md:col-span-8 p-8 space-y-8">
        {/* Özet / Bio */}
        {user.bio && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1">
              Hakkımda
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {user.bio}
            </p>
          </section>
        )}

        {/* Deneyim */}
        {experiences.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-600" /> İş & Staj Deneyimi
            </h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex justify-between items-baseline">
                    <h3 className="text-xs font-bold text-slate-900">{exp.pozisyon}</h3>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      {exp.baslangic} – {exp.bitis || 'Devam Ediyor'}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-slate-700">
                    {exp.sirket} {exp.istihdam_turu && `• ${exp.istihdam_turu}`} {exp.konum && `• 📍 ${exp.konum}`}
                  </p>
                  {exp.aciklama && (
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                      {exp.aciklama}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Eğitim */}
        {educations.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-600" /> Eğitim
            </h2>
            <div className="space-y-4">
              {educations.map((edu) => (
                <div key={edu.id} className="space-y-1">
                  <div className="flex justify-between items-baseline">
                    <h3 className="text-xs font-bold text-slate-900">{edu.okul}</h3>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      {edu.baslangic} – {edu.bitis || 'Devam Ediyor'}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-slate-700">
                    {edu.bolum} {edu.derece && `• ${edu.derece}`} {edu.not && `• GPA: ${edu.not}`}
                  </p>
                  {edu.aciklama && (
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {edu.aciklama}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Sertifikalar */}
        {certifications.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-1 flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" /> Sertifikalar
            </h2>
            <div className="space-y-2">
              {certifications.map((cert) => (
                <div key={cert.id} className="text-xs">
                  <span className="font-bold text-slate-900">{cert.ad}</span>
                  <span className="text-slate-600 ml-1.5">— {cert.kurum}</span>
                  <span className="text-[10px] text-slate-400 ml-2">({cert.tarih || ''})</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
