// Environment bindings
export interface Env {
  // KV Namespaces
  CACHE_KV: KVNamespace;
  POSTED_CONTENT_KV: KVNamespace;
  
  // D1 Database
  DB: D1Database;
  
  // R2 Bucket
  IMAGES_BUCKET: R2Bucket;
  
  // Environment Variables
  TMDB_API_KEY: string;
  OMDB_API_KEY?: string;
  FACEBOOK_PAGE_ACCESS_TOKEN: string;
  FACEBOOK_PAGE_ID: string;
  RAPIDAPI_KEY?: string;
  ENVIRONMENT: 'development' | 'production';
}

// Content Types
export interface MovieData {
  id: number;
  title: string;
  overview: string;
  poster_path?: string;
  backdrop_path?: string;
  release_date: string;
  vote_average: number;
  genre_ids: number[];
  cast?: CastMember[];
  crew?: CrewMember[];
}

export interface TVData {
  id: number;
  name: string;
  overview: string;
  poster_path?: string;
  backdrop_path?: string;
  first_air_date: string;
  vote_average: number;
  genre_ids: number[];
  status: string; // 'Returning Series', 'Ended', 'Cancelled', etc.
  cast?: CastMember[];
  crew?: CrewMember[];
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path?: string;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path?: string;
}

// Content Generation
export interface ContentPost {
  id: string;
  content_type: ContentType;
  genre_theme: string;
  title: string;
  description: string;
  image_url?: string;
  attribution: string;
  scheduled_time: Date;
  posted: boolean;
  facebook_post_id?: string;
  engagement_stats?: EngagementStats;
}

export interface EngagementStats {
  likes: number;
  shares: number;
  comments: number;
  reach: number;
  impressions: number;
}

export type ContentType = 
  | 'did_you_know'
  | 'anniversary'
  | 'then_vs_now'
  | 'box_office'
  | 'behind_scenes'
  | 'awards'
  | 'upcoming_release'
  | 'tv_renewal'
  | 'tv_cancellation'
  | 'streaming_update'
  | 'breaking_news';

// Theme System
export interface GenreTheme {
  id: string;
  name: string;
  description: string;
  genre_ids: number[];
  content_templates: ContentTemplate[];
  last_used?: Date;
  usage_frequency: number;
}

export interface ContentTemplate {
  type: ContentType;
  template: string;
  image_style: 'poster' | 'backdrop' | 'custom' | 'text_overlay';
  engagement_score: number;
}

// API Response Types
export interface TMDBResponse<T> {
  results: T[];
  page: number;
  total_pages: number;
  total_results: number;
}

export interface FacebookPostResponse {
  id: string;
  created_time: string;
  message: string;
  permalink_url: string;
}

// Database Schema Types
export interface DBPost {
  id: string;
  content_type: ContentType;
  genre_theme: string;
  title: string;
  description: string;
  image_url?: string;
  attribution: string;
  scheduled_time: string; // ISO string
  posted: number; // SQLite boolean (0/1)
  facebook_post_id?: string;
  created_at: string;
  updated_at: string;
}

export interface DBMovieCache {
  tmdb_id: number;
  title: string;
  data: string; // JSON stringified MovieData
  expires_at: string;
  created_at: string;
}

export interface DBTVCache {
  tmdb_id: number;
  name: string;
  data: string; // JSON stringified TVData
  expires_at: string;
  created_at: string;
}

export interface DBFact {
  id: string;
  movie_id?: number;
  tv_id?: number;
  fact_text: string;
  source: string;
  verified: number; // SQLite boolean (0/1)
  genre_theme: string;
  used_count: number;
  last_used?: string;
  created_at: string;
}