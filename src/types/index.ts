/**
 * Uygulama Genel Tip Tanımları
 * --------------------------------
 * Veritabanı tiplerine ek olarak UI, Auth ve yardımcı tipler burada tanımlanır.
 */

import type { Database, UserRole, AccountStatus, ArticleStatus, ApplicationStatus, Experience, Education, Certification, Language, SocialLinks } from './database.types';

// ─── Tablo Satır Tipleri (Kısayol) ─────────────────────────────────────────

export type User = Database['public']['Tables']['users']['Row'];
export type Kullanici = User; // Backward compatibility alias

export type Article = Database['public']['Tables']['articles']['Row'];
export type Makale = Article;

export type ForumThread = Database['public']['Tables']['forum_threads']['Row'];
export type ForumBaslik = ForumThread;

export type ForumEntry = Database['public']['Tables']['forum_entries']['Row'];

export type AuthorApplication = Database['public']['Tables']['author_applications']['Row'];
export type YazarBasvuru = AuthorApplication;

export type UserFollow = Database['public']['Tables']['user_follows']['Row'];
export type YazarTakip = UserFollow;

export type UserLike = Database['public']['Tables']['user_likes']['Row'];
export type YazarBegeni = UserLike;

export type SavedArticle = Database['public']['Tables']['saved_articles']['Row'];
export type KaydedilenMakale = SavedArticle;

export type Collection = Database['public']['Tables']['collections']['Row'];
export type Koleksiyon = Collection;

export type CollectionItem = Database['public']['Tables']['collection_items']['Row'];
export type KoleksiyonOgesi = CollectionItem;

export type SavedForumThread = Database['public']['Tables']['saved_forum_threads']['Row'];
export type KaydedilenForum = SavedForumThread;

export type SavedPost = Database['public']['Tables']['saved_posts']['Row'];
export type KaydedilenGonderi = SavedPost;

export type Report = Database['public']['Tables']['reports']['Row'];
export type Sikayet = Report;

export type Konu = { id: number; name: string; slug: string };
export type Etiket = Konu;

// ─── Birleşik (Join) Tipleri ─────────────────────────────────────────────────

export type MakaleWithAuthor = Makale & {
  author?: Pick<User, 'username' | 'display_name' | 'avatar_url' | 'faculty'> | null;
  konular?: Konu[];
  excerpt?: string | null;
  cover_image?: string | null;
  likes_count?: number;
};

export type YazarProfile = User & {
  fakulte?: string | null;
  gonderi_sayisi?: number;
  makale_sayisi?: number;
  forum_sayisi?: number;
  takipci_sayisi?: number;
  begeni_sayisi?: number;
  toplam_okuma?: number;
  son_makale?: Pick<Makale, 'title' | 'slug' | 'created_at'> | null;
};

export type ForumBaslikWithCount = ForumBaslik & {
  entry_count?: number;
  creator?: Pick<User, 'username' | 'display_name'> | null;
};

export type ForumEntryWithAuthor = ForumEntry & {
  author?: Pick<User, 'id' | 'username' | 'display_name' | 'avatar_url' | 'role'> | null;
  is_anonymous?: boolean;
  likes_count?: number;
  is_liked?: boolean;
};

// ─── Auth Tipleri ────────────────────────────────────────────────────────────

export type AuthUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  idToken: string;
};

export type AuthState = {
  firebaseUser: AuthUser | null;
  dbUser: (User & { topics?: number[]; is_mention_allowed?: boolean; onboarded?: boolean; fakulte?: string | null }) | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  clearAuthCache?: () => void;
  signOutUser?: () => Promise<void>;
  updateDbUser?: (updatedFields: Record<string, unknown>) => void;
};

// ─── Omni-Search Tipleri ─────────────────────────────────────────────────────

export type SearchResultType = 'article' | 'forum' | 'user' | 'collection';

export type SearchResult = {
  id: string;
  title: string;
  type: SearchResultType;
  slug: string;
  subtitle: string;
};

export type SearchResponse = {
  results: SearchResult[];
  query: string;
};

// ─── API Response Tipleri ────────────────────────────────────────────────────

export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  error: string;
  code?: string;
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── Rol Yetki Kontrolü ──────────────────────────────────────────────────────

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  anonymous: 0,
  user: 1,
  author: 2,
  editor: 3,
  admin: 4,
};

export function hasMinimumRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return (ROLE_HIERARCHY[userRole] ?? 0) >= (ROLE_HIERARCHY[requiredRole] ?? 0);
}

// ─── Proje Tipleri ────────────────────────────────────────────────────────────

export type ProjeStatus = 'planning' | 'in_progress' | 'completed' | 'archived';

export type ProjeDocument = {
  id: string;
  name: string;
  url: string;
  file_type: 'pdf' | 'word' | 'presentation' | 'other';
  size_bytes?: number;
  uploaded_at: string;
};

export type Proje = {
  id: string;
  title: string;
  description: string;
  image_urls: string[];
  cover_image_url?: string | null;
  banner_image_url?: string | null;
  author_id: string;
  faculty?: string | null;
  fakulte?: string | null;
  views_count: number;
  likes_count: number;
  github_url: string | null;
  figma_url: string | null;
  demo_url: string | null;
  presentation_url?: string | null;
  document_files?: ProjeDocument[];
  progress_percentage?: number;
  target_goals?: string[];
  status: ProjeStatus;
  tech_stack: string[];
  contributors?: string[];
  mentions?: string[];
  tags?: string[];
  created_at: string;
  updated_at: string;
};

export type ProjeWithAuthor = Proje & {
  author?: Pick<User, 'username' | 'display_name' | 'avatar_url' | 'faculty'> | null;
  liked_by_me?: boolean;
  comment_count?: number;
  updates_count?: number;
  fakulte?: string | null;
};

export type ProjeYorum = {
  id: string;
  project_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
};

export type ProjeYorumWithAuthor = ProjeYorum & {
  author?: Pick<User, 'username' | 'display_name' | 'avatar_url'> | null;
};

export type ProjeUpdate = {
  id: string;
  project_id: string;
  author_id: string | null;
  title: string;
  content: string;
  image_urls: string[];
  is_featured?: boolean;
  created_at: string;
  updated_at: string;
};

export type ProjeUpdateYorum = {
  id: string;
  update_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
};

export type ProjeUpdateYorumWithAuthor = ProjeUpdateYorum & {
  author?: Pick<User, 'username' | 'display_name' | 'avatar_url'> | null;
};

export type ProjeUpdateWithAuthor = ProjeUpdate & {
  author?: Pick<User, 'username' | 'display_name' | 'avatar_url'> | null;
  likes_count: number;
  liked_by_me: boolean;
  comments: ProjeUpdateYorumWithAuthor[];
};

// ─── Re-exports ──────────────────────────────────────────────────────────────

export type { UserRole, AccountStatus, ArticleStatus, ApplicationStatus, Experience, Education, Certification, Language, SocialLinks };
export type Deneyim = Experience;
export type Egitim = Education;
export type Sertifika = Certification;
export type Dil = Language;
export type SosyalBaglantilar = SocialLinks;
