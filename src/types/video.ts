export interface VideoAuthor {
  id: string;
  name: string;
  username: string;
  avatar_url?: string;
  university?: string;
  department?: string;
  is_verified_edu?: boolean;
}

export interface RelatedProject {
  id: string;
  title: string;
  slug: string;
}

export interface KampüsSpotVideo {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  video_url: string; // HLS .m3u8 or MP4 on Cloudflare R2
  thumbnail_url?: string;
  duration_seconds: number;
  category: 'kampus_yasami' | 'proje_sunumu' | 'notlar_dersler' | 'etkinlik' | 'diger';
  video_type?: string;
  project_id?: string;
  related_project?: RelatedProject;
  author: VideoAuthor;
  likes_count: number;
  comments_count: number;
  views_count: number;
  is_liked_by_user?: boolean;
  ai_moderated_at?: string;
  created_at: string;
}

export interface NSFWClassification {
  className: 'Drawing' | 'Hentai' | 'Neutral' | 'Porn' | 'Sexy';
  probability: number;
}

export interface NSFWCheckResult {
  isSafe: boolean;
  unsafeReason?: string;
  highestProbability: number;
  flaggedCategory?: string;
  scannedFramesCount: number;
}
