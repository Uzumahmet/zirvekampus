/**
 * Veritabanı Tip Tanımları (English Schema)
 * -----------------------------------------
 * Bu dosya Supabase'deki yenilenen İngilizce tablo yapısını TypeScript tiplerine dönüştürür.
 */

export type UserRole = 'anonymous' | 'user' | 'author' | 'editor' | 'admin';
export type AccountStatus = 'active' | 'warned' | 'suspended' | 'banned';
export type ArticleStatus = 'draft' | 'published' | 'archived';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type ReportStatus = 'pending' | 'resolved' | 'dismissed';
export type CollectionItemType = 'article' | 'project' | 'post' | 'forum_topic';

// ─── Profil Bölümü Tipleri (LinkedIn tarzı) ─────────────────────────────────

export type Experience = {
  id: string;
  company?: string;
  position?: string;
  employment_type?: string;
  start_date?: string;
  end_date?: string | null;
  description?: string;
  location?: string;
  sirket?: string;
  pozisyon?: string;
  istihdam_turu?: string;
  baslangic?: string;
  bitis?: string | null;
  aciklama?: string;
  konum?: string;
};

export type Education = {
  id: string;
  school?: string;
  department?: string;
  degree?: string;
  start_year?: string;
  end_year?: string | null;
  grade?: string;
  description?: string;
  okul?: string;
  bolum?: string;
  derece?: string;
  baslangic?: string;
  bitis?: string | null;
  not?: string;
  aciklama?: string;
};

export type Certification = {
  id: string;
  issuer?: string;
  name?: string;
  issue_date?: string;
  expiry_date?: string | null;
  credential_url?: string;
  credential_id?: string;
  kurum?: string;
  ad?: string;
  tarih?: string;
  son_gecerlilik?: string | null;
  url?: string;
  kimlik_no?: string;
};

export type Language = {
  id: string;
  name?: string;
  proficiency?: string;
  ad?: string;
  seviye?: string;
};

export type SocialLinks = {
  linkedin?: string;
  github?: string;
  twitter?: string;
  website?: string;
  instagram?: string;
  youtube?: string;
};

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          role: UserRole;
          status?: string;
          account_status?: AccountStatus;
          suspended_until?: string | null;
          banned_until?: string | null;
          ban_reason?: string | null;
          ban_description?: string | null;
          banned_by?: string | null;
          banned_at?: string | null;
          is_onboarded: boolean;
          faculty: string | null;
          is_faculty_hidden: boolean;
          base_email: string | null;
          school_email: string | null;
          phone_number: string | null;
          experiences: Experience[] | null;
          educations: Education[] | null;
          certifications: Certification[] | null;
          languages: Language[] | null;
          skills: string[] | null;
          social_links: SocialLinks | null;
          is_mention_allowed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['users']['Row']> & { id: string; email: string; username: string };
        Update: Partial<Database['public']['Tables']['users']['Row']>;
      };

      author_applications: {
        Row: {
          id: string;
          user_id: string;
          status: ApplicationStatus;
          reviewer_id: string | null;
          review_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['author_applications']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['author_applications']['Row']>;
      };

      reports: {
        Row: {
          id: string;
          reporter_id: string | null;
          content_type: string;
          content_id: string;
          description: string;
          status: ReportStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['reports']['Row']> & { content_type: string; content_id: string; description: string };
        Update: Partial<Database['public']['Tables']['reports']['Row']>;
      };

      articles: {
        Row: {
          id: string;
          author_id: string;
          title: string;
          slug: string;
          content: string;
          summary: string | null;
          cover_image_url: string | null;
          status: ArticleStatus;
          views_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['articles']['Row']> & { author_id: string; title: string; slug: string; content: string };
        Update: Partial<Database['public']['Tables']['articles']['Row']>;
      };

      projects: {
        Row: {
          id: string;
          author_id: string;
          title: string;
          description: string;
          faculty: string | null;
          github_url: string | null;
          figma_url: string | null;
          demo_url: string | null;
          tech_stack: string[] | null;
          contributors: string[] | null;
          image_urls: string[] | null;
          cover_image_url: string | null;
          banner_image_url: string | null;
          presentation_url: string | null;
          document_files: unknown[] | null;
          progress_percentage: number;
          target_goals: string[] | null;
          views_count: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['projects']['Row']> & { author_id: string; title: string; description: string };
        Update: Partial<Database['public']['Tables']['projects']['Row']>;
      };

      posts: {
        Row: {
          id: string;
          author_id: string;
          content: string;
          media_urls: string[] | null;
          media_type: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['posts']['Row']> & { author_id: string; content: string };
        Update: Partial<Database['public']['Tables']['posts']['Row']>;
      };

      project_comments: {
        Row: {
          id: string;
          project_id: string;
          author_id: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['project_comments']['Row']> & { project_id: string; author_id: string; content: string };
        Update: Partial<Database['public']['Tables']['project_comments']['Row']>;
      };

      post_comments: {
        Row: {
          id: string;
          post_id: string;
          author_id: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['post_comments']['Row']> & { post_id: string; author_id: string; content: string };
        Update: Partial<Database['public']['Tables']['post_comments']['Row']>;
      };

      project_updates: {
        Row: {
          id: string;
          project_id: string;
          author_id: string;
          title: string;
          content: string;
          is_featured: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['project_updates']['Row']> & { project_id: string; author_id: string; title: string; content: string };
        Update: Partial<Database['public']['Tables']['project_updates']['Row']>;
      };

      project_update_comments: {
        Row: {
          id: string;
          update_id: string;
          author_id: string;
          content: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['project_update_comments']['Row']> & { update_id: string; author_id: string; content: string };
        Update: Partial<Database['public']['Tables']['project_update_comments']['Row']>;
      };

      project_likes: {
        Row: { user_id: string; project_id: string; created_at: string };
        Insert: { user_id: string; project_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['project_likes']['Row']>;
      };

      post_likes: {
        Row: { user_id: string; post_id: string; created_at: string };
        Insert: { user_id: string; post_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['post_likes']['Row']>;
      };

      project_update_likes: {
        Row: { user_id: string; update_id: string; created_at: string };
        Insert: { user_id: string; update_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['project_update_likes']['Row']>;
      };

      article_likes: {
        Row: { user_id: string; article_id: string; created_at: string };
        Insert: { user_id: string; article_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['article_likes']['Row']>;
      };

      article_comments: {
        Row: {
          id: string;
          article_id: string;
          author_id: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['article_comments']['Row']> & {
          article_id: string;
          author_id: string;
          content: string;
        };
        Update: Partial<Database['public']['Tables']['article_comments']['Row']>;
      };

      user_likes: {
        Row: { user_id: string; author_id: string; created_at: string };
        Insert: { user_id: string; author_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['user_likes']['Row']>;
      };

      user_follows: {
        Row: { follower_id: string; author_id: string; created_at: string };
        Insert: { follower_id: string; author_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['user_follows']['Row']>;
      };

      saved_articles: {
        Row: { user_id: string; article_id: string; created_at: string };
        Insert: { user_id: string; article_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['saved_articles']['Row']>;
      };

      saved_posts: {
        Row: { user_id: string; post_id: string; created_at: string };
        Insert: { user_id: string; post_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['saved_posts']['Row']>;
      };

      collections: {
        Row: { id: string; user_id: string; title: string; description: string | null; is_public: boolean; created_at: string; updated_at: string };
        Insert: Partial<Database['public']['Tables']['collections']['Row']> & { user_id: string; title: string };
        Update: Partial<Database['public']['Tables']['collections']['Row']>;
      };

      collection_items: {
        Row: { id: string; collection_id: string; item_id: string; item_type: CollectionItemType; created_at: string };
        Insert: Partial<Database['public']['Tables']['collection_items']['Row']> & { collection_id: string; item_id: string; item_type: CollectionItemType };
        Update: Partial<Database['public']['Tables']['collection_items']['Row']>;
      };

      forum_threads: {
        Row: { id: string; author_id: string; title: string; slug: string; created_at: string; updated_at: string };
        Insert: Partial<Database['public']['Tables']['forum_threads']['Row']> & { author_id: string; title: string; slug: string };
        Update: Partial<Database['public']['Tables']['forum_threads']['Row']>;
      };

      forum_entries: {
        Row: { id: string; topic_id: string; author_id: string; content: string; created_at: string; updated_at: string };
        Insert: Partial<Database['public']['Tables']['forum_entries']['Row']> & { topic_id: string; author_id: string; content: string };
        Update: Partial<Database['public']['Tables']['forum_entries']['Row']>;
      };

      saved_forum_threads: {
        Row: { user_id: string; topic_id: string; created_at: string };
        Insert: { user_id: string; topic_id: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['saved_forum_threads']['Row']>;
      };

      notification_read_statuses: {
        Row: { user_id: string; last_read_at: string };
        Insert: { user_id: string; last_read_at?: string };
        Update: Partial<Database['public']['Tables']['notification_read_statuses']['Row']>;
      };
    };
  };
}

export type Deneyim = Experience;
export type Egitim = Education;
export type Sertifika = Certification;
export type Dil = Language;
