-- Daily Movie/TV Facts Database Schema
-- This schema supports the automated Facebook content generation system

-- Posts table: Main content storage
CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    content_type TEXT NOT NULL, -- did_you_know, anniversary, etc.
    theme TEXT NOT NULL,        -- blockbusters, classics, etc.
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    image_backup_urls TEXT,     -- JSON array of backup image URLs
    
    -- TMDb/OMDb data
    tmdb_id INTEGER,
    omdb_id TEXT,
    movie_title TEXT,
    tv_title TEXT,
    release_year INTEGER,
    genre_ids TEXT,             -- JSON array of genre IDs
    
    -- Facebook posting data
    facebook_post_id TEXT,
    engagement_score INTEGER DEFAULT 0,
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    shares_count INTEGER DEFAULT 0,
    
    -- Status and timing
    status TEXT DEFAULT 'draft', -- draft, pending, published, failed, archived
    scheduled_at TEXT,
    posted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT,
    
    -- Error handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    
    -- Content metadata
    viral_triggers TEXT,        -- JSON array of viral elements used
    template_id TEXT,
    source_api TEXT DEFAULT 'tmdb' -- tmdb, omdb, manual
);

-- Content templates table
CREATE TABLE IF NOT EXISTS content_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,    -- ContentType enum values
    template TEXT NOT NULL,    -- Template with placeholders
    image_style TEXT NOT NULL, -- poster, backdrop, custom, text_overlay
    viral_triggers TEXT,       -- JSON array
    engagement_score INTEGER DEFAULT 0,
    usage_count INTEGER DEFAULT 0,
    requires_images BOOLEAN DEFAULT true,
    active BOOLEAN DEFAULT true,
    created_at TEXT NOT NULL,
    updated_at TEXT
);

-- Genre themes table
CREATE TABLE IF NOT EXISTS genre_themes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    tmdb_genre_ids TEXT NOT NULL, -- JSON array of TMDb genre IDs
    content_types TEXT,           -- JSON array of supported content types
    templates TEXT,               -- JSON array of template IDs
    last_used TEXT,
    usage_frequency INTEGER DEFAULT 0,
    engagement_score REAL DEFAULT 0.0,
    active BOOLEAN DEFAULT true,
    created_at TEXT NOT NULL
);

-- Movie/TV show cache table (to avoid repeated API calls)
CREATE TABLE IF NOT EXISTS media_cache (
    tmdb_id INTEGER PRIMARY KEY,
    media_type TEXT NOT NULL,   -- movie or tv
    title TEXT NOT NULL,
    original_title TEXT,
    release_date TEXT,
    overview TEXT,
    poster_path TEXT,
    backdrop_path TEXT,
    genre_ids TEXT,             -- JSON array
    vote_average REAL,
    vote_count INTEGER,
    popularity REAL,
    
    -- Additional metadata
    runtime INTEGER,            -- for movies
    number_of_seasons INTEGER,  -- for TV shows
    status TEXT,               -- Released, In Production, etc.
    
    -- API data
    full_data TEXT,            -- Complete JSON response from TMDb
    omdb_data TEXT,            -- OMDb API response if available
    
    -- Cache management
    last_updated TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    api_version TEXT DEFAULT 'v3'
);

-- Content generation queue
CREATE TABLE IF NOT EXISTS generation_queue (
    id TEXT PRIMARY KEY,
    content_type TEXT NOT NULL,
    theme TEXT,
    priority INTEGER DEFAULT 1, -- 1=low, 2=medium, 3=high
    requested_by TEXT,          -- admin, scheduled, manual
    custom_prompt TEXT,
    scheduled_for TEXT,
    status TEXT DEFAULT 'pending', -- pending, processing, completed, failed
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    created_at TEXT NOT NULL,
    started_at TEXT,
    completed_at TEXT,
    error_message TEXT
);

-- Engagement tracking
CREATE TABLE IF NOT EXISTS engagement_tracking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id TEXT NOT NULL,
    metric_type TEXT NOT NULL,  -- likes, comments, shares, reach
    value INTEGER NOT NULL,
    recorded_at TEXT NOT NULL,
    
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- Performance analytics
CREATE TABLE IF NOT EXISTS performance_analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,         -- YYYY-MM-DD format
    content_type TEXT NOT NULL,
    theme TEXT,
    posts_created INTEGER DEFAULT 0,
    posts_published INTEGER DEFAULT 0,
    posts_failed INTEGER DEFAULT 0,
    total_engagement INTEGER DEFAULT 0,
    avg_engagement REAL DEFAULT 0.0,
    best_performing_post TEXT,  -- post_id of best performer
    created_at TEXT NOT NULL
);

-- System configuration and state
CREATE TABLE IF NOT EXISTS system_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TEXT NOT NULL
);

-- Rate limiting logs
CREATE TABLE IF NOT EXISTS rate_limit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,       -- facebook_post, tmdb_request, etc.
    timestamp TEXT NOT NULL,
    success BOOLEAN NOT NULL,
    response_time INTEGER,      -- milliseconds
    error_message TEXT
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at);
CREATE INDEX IF NOT EXISTS idx_posts_content_type ON posts(content_type);
CREATE INDEX IF NOT EXISTS idx_posts_theme ON posts(theme);
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_at ON posts(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_posts_engagement_score ON posts(engagement_score DESC);
CREATE INDEX IF NOT EXISTS idx_posts_tmdb_id ON posts(tmdb_id);

CREATE INDEX IF NOT EXISTS idx_media_cache_media_type ON media_cache(media_type);
CREATE INDEX IF NOT EXISTS idx_media_cache_expires_at ON media_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_media_cache_title ON media_cache(title);

CREATE INDEX IF NOT EXISTS idx_generation_queue_status ON generation_queue(status);
CREATE INDEX IF NOT EXISTS idx_generation_queue_scheduled_for ON generation_queue(scheduled_for);

CREATE INDEX IF NOT EXISTS idx_engagement_tracking_post_id ON engagement_tracking(post_id);
CREATE INDEX IF NOT EXISTS idx_engagement_tracking_recorded_at ON engagement_tracking(recorded_at);

CREATE INDEX IF NOT EXISTS idx_performance_analytics_date ON performance_analytics(date);
CREATE INDEX IF NOT EXISTS idx_performance_analytics_content_type ON performance_analytics(content_type);

CREATE INDEX IF NOT EXISTS idx_rate_limit_logs_timestamp ON rate_limit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_rate_limit_logs_action ON rate_limit_logs(action);

-- Insert default content templates
INSERT OR IGNORE INTO content_templates (
    id, name, category, template, image_style, viral_triggers, created_at
) VALUES 
(
    'tmpl_did_you_know_01',
    'Did You Know - Movie Facts',
    'did_you_know',
    '🎬 DID YOU KNOW?\n\n{fact}\n\n#{movie_title} #{genre} #MovieFacts #Entertainment',
    'poster',
    '["🎬", "mind-blowing", "incredible", "amazing"]',
    datetime('now')
),
(
    'tmpl_anniversary_01',
    'Movie Anniversary',
    'anniversary',
    '🎉 ON THIS DAY in {year}!\n\n{movie_title} was released, giving us {memorable_moment}!\n\nHow does this movie hold up today? 🎬\n\n#{movie_title} #Anniversary #Throwback',
    'backdrop',
    '["🎉", "throwback", "classic", "memories"]',
    datetime('now')
),
(
    'tmpl_upcoming_release_01',
    'Upcoming Release',
    'upcoming_release',
    '🚨 COMING SOON!\n\n{movie_title} hits {platform} on {release_date}!\n\n{teaser_info}\n\nWho else is excited? 🍿\n\n#{movie_title} #ComingSoon #NewRelease',
    'poster',
    '["🚨", "excitement", "can''t wait", "mark your calendars"]',
    datetime('now')
);

-- Insert default genre themes
INSERT OR IGNORE INTO genre_themes (
    id, name, description, tmdb_genre_ids, content_types, created_at
) VALUES 
(
    'theme_action_blockbusters',
    'Action Blockbusters',
    'High-octane action movies and explosive blockbusters',
    '[28, 12, 878]',
    '["did_you_know", "box_office", "behind_scenes", "trivia"]',
    datetime('now')
),
(
    'theme_horror_classics',
    'Horror Classics',
    'Spine-chilling horror movies from all eras',
    '[27]',
    '["did_you_know", "anniversary", "trivia", "behind_scenes"]',
    datetime('now')
),
(
    'theme_sci_fi_wonders',
    'Sci-Fi Wonders',
    'Mind-bending science fiction films and shows',
    '[878]',
    '["did_you_know", "upcoming_release", "trivia", "then_vs_now"]',
    datetime('now')
);

-- Insert system configuration defaults
INSERT OR IGNORE INTO system_config (key, value, description, updated_at) VALUES 
('posting_frequency', '3', 'Posts per day target', datetime('now')),
('min_engagement_threshold', '10', 'Minimum engagement score to consider viral', datetime('now')),
('max_retries', '3', 'Maximum retry attempts for failed posts', datetime('now')),
('cache_expiry_hours', '24', 'Hours to cache TMDb data', datetime('now')),
('active_themes', '["theme_action_blockbusters", "theme_sci_fi_wonders"]', 'Currently active content themes', datetime('now')),
('peak_posting_hours', '[8, 12, 16, 20]', 'Best hours for posting content', datetime('now'));