// Environment bindings interface for Cloudflare Workers
export interface Env {
  // Core Storage Bindings
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  CACHE_KV: KVNamespace;
  CONFIG_KV: KVNamespace;
  
  // Durable Objects
  RATE_LIMITER: DurableObjectNamespace;
  
  // Core API Keys (Required)
  FACEBOOK_PAGE_ACCESS_TOKEN: string;
  FACEBOOK_PAGE_ID: string;
  TMDB_API_KEY: string;
  
  // Additional API Keys (Optional)
  OMDB_API_KEY?: string;
  RAPIDAPI_KEY?: string;
  
  // System Configuration
  NODE_ENV: 'development' | 'production';
  LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error';
}

// Content generation types
export interface ContentConfig {
  genres: GenreTheme[];
  templates: ContentTemplate[];
  themes: ThemeConfig[];
}

export interface GenreTheme {
  id: string;
  name: string;
  description: string;
  tmdb_genre_ids: number[];
  content_types: ContentType[];
  templates: string[];
  last_used?: string;
  usage_frequency: number;
  engagement_score: number;
}

export interface ContentTemplate {
  id: string;
  name: string;
  category: ContentType;
  template: string;
  image_style: 'poster' | 'backdrop' | 'custom' | 'text_overlay';
  viral_triggers: string[];
  engagement_score: number;
  requires_images: boolean;
}

export interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  active: boolean;
  schedule: ThemeSchedule;
}

export interface ThemeSchedule {
  days: number[]; // 0-6 (Sunday-Saturday)
  hours: number[]; // 0-23
  frequency: 'daily' | 'weekly' | 'monthly';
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
  | 'breaking_news'
  | 'trivia'
  | 'quotes'
  | 'cast_facts';