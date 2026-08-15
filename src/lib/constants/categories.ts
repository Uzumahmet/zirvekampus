export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
}

export const FIXED_ARTICLE_CATEGORIES: ArticleCategory[] = [
  { id: 'yazilim-kodlama', name: 'Yazılım & Kodlama', slug: 'yazilim-kodlama' },
  { id: 'yapay-zeka-veri', name: 'Yapay Zekâ & Veri', slug: 'yapay-zeka-veri' },
  { id: 'muhendislik-teknoloji', name: 'Mühendislik & Teknoloji', slug: 'muhendislik-teknoloji' },
  { id: 'akademik-arastirma', name: 'Akademik & Araştırma', slug: 'akademik-arastirma' },
  { id: 'kampus-ogrenci-yasami', name: 'Kampüs & Öğrenci Yaşamı', slug: 'kampus-ogrenci-yasami' },
  { id: 'kariyer-staj-is', name: 'Kariyer, Staj & İş', slug: 'kariyer-staj-is' },
  { id: 'sanat-kultur-edebiyat', name: 'Sanat, Kültür & Edebiyat', slug: 'sanat-kultur-edebiyat' },
  { id: 'ekonomi-finans', name: 'Ekonomi & Finans', slug: 'ekonomi-finans' },
  { id: 'bilim-doga', name: 'Bilim & Doğa', slug: 'bilim-doga' },
  { id: 'genel', name: 'Genel', slug: 'genel' },
];
