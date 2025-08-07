# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Core Development
- `npm run dev` - Start Wrangler development server for local testing
- `npm run build` - Build the Cloudflare Worker
- `npm run deploy` - Deploy to Cloudflare Workers
- `npm run lint` - Lint TypeScript files with ESLint
- `npm run format` - Format code with Prettier
- `npm run type-check` - Run TypeScript type checking without compilation

### Testing
- `npm test` - Run unit tests with Vitest
- `npm run test:e2e` - Run end-to-end tests with Playwright

### Database and Infrastructure Setup
- `wrangler d1 execute movie-facts-db --file=schema.sql` - Initialize database schema
- `node scripts/init-kv.js` - Generate KV setup commands
- `chmod +x scripts/setup-kv.sh && ./scripts/setup-kv.sh` - Initialize KV storage with default configurations
- `wrangler secret put FACEBOOK_PAGE_ACCESS_TOKEN` - Set Facebook API token
- `wrangler secret put TMDB_API_KEY` - Set TMDb API key

## Architecture Overview

This is a **Cloudflare Workers-based** automated content generation and Facebook posting system for movie/TV facts. The architecture follows a **serverless, event-driven** design with multiple layers:

### Core Infrastructure Stack
- **Runtime**: Cloudflare Workers with Hono.js framework
- **Database**: D1 SQLite for persistent data (posts, templates, analytics)
- **Storage**: KV for configuration/caching, R2 for media files
- **Rate Limiting**: Durable Objects for Facebook/TMDb API rate management
- **Scheduling**: Cron triggers (3x per hour) for automated content generation

### Key Architectural Patterns

**1. Environment Binding System** (`src/types/env.ts`)
- All Cloudflare resources (DB, KV, R2, Durable Objects) are typed and accessed via `env` parameter
- Required secrets: `FACEBOOK_PAGE_ACCESS_TOKEN`, `FACEBOOK_PAGE_ID`, `TMDB_API_KEY`
- Optional: `OMDB_API_KEY`, `RAPIDAPI_KEY`

**2. Three-Tier Route Architecture** (`src/routes/`)
- `/api/*` - Public API for external consumption (latest content, search, stats)
- `/admin/*` - Administrative endpoints with authentication (dashboard, force generation, config)
- `/content/*` - Content management (templates, themes, performance tracking)
- `/diagnostics` - Health checks for all services

**3. Content Generation Pipeline**
- **Templates**: 13+ predefined content templates in `config/content-templates.json`
- **Themes**: 15+ genre-based themes mapped to TMDb genres in `config/genre-themes.json`
- **Content Types**: 14 different post types (did_you_know, trivia, anniversary, etc.)
- **Smart Scheduling**: Engagement-based posting optimization

**4. Data Flow Architecture**
```
Scheduled Worker → Content Selection → TMDb API → Template Processing → 
Rate Limit Check → Facebook Posting → Analytics Storage → Performance Tracking
```

### Database Schema Design
- **posts**: Main content table with Facebook engagement tracking
- **content_templates**: Template definitions with viral trigger analysis
- **media_cache**: TMDb API response caching (24hr expiry)
- **engagement_tracking**: Time-series engagement data
- **performance_analytics**: Daily aggregated performance metrics

### Configuration System
All configuration is stored in KV storage with these keys:
- `content_themes` - Active posting themes with schedules
- `content_templates` - Template definitions and engagement scores  
- `genre_themes` - TMDb genre mapping to content strategies
- `system_config` - Rate limits, posting frequency, quality controls
- `posting_schedule` - Smart scheduling configuration

### Rate Limiting Strategy
**Durable Object** (`src/services/rate-limiter.ts`) manages:
- Facebook: 200 posts/hour, 2000/day limits
- TMDb: 4 requests/second, 40,000/day limits
- Automatic backoff and retry logic

## Content Generation System

### Template Placeholder System
Templates use dynamic placeholders:
- `{fact}`, `{detailed_fact}` - Generated movie/TV facts
- `{movie_title}`, `{tv_title}` - Media titles from TMDb
- `{memorable_quote}` - Famous movie quotes
- `{hashtag1}`, `{hashtag2}` - Auto-generated hashtags
- `{release_date}`, `{year}` - Date information

### Content Type Strategy
Each content type has specific engagement patterns:
- `did_you_know` (25%) - High engagement, requires images
- `trivia` (20%) - Interactive, comment-driving content  
- `upcoming_release` (15%) - Timely, excitement-building posts
- `behind_scenes` (15%) - Viral potential with BTS facts
- Others include: quotes, anniversary, awards, streaming updates

### Smart Scheduling Logic
- **Peak Hours**: [8, 12, 16, 20] for weekdays, [10, 14, 18, 22] for weekends
- **Content Distribution**: Weighted by engagement history
- **Theme Rotation**: Prevents repetition, tracks usage frequency
- **Rate Limit Awareness**: Adjusts posting frequency dynamically

## Development Patterns

### Error Handling
- All API endpoints return consistent `{success: boolean, data?: any, error?: string}` format
- Database errors caught and logged with context
- Rate limit exceeded triggers graceful backoff
- Failed posts stored with retry counters

### Type Safety
- Complete TypeScript coverage with strict mode
- Environment bindings fully typed (`Env` interface)
- Content types strongly typed (`ContentType` union)
- Template and theme schemas enforced

### Testing Strategy
- Unit tests focus on content generation logic
- E2E tests validate API endpoints and database operations
- Health checks for all external dependencies
- Mock Facebook/TMDb APIs for development

## Infrastructure Dependencies

### Required Cloudflare Resources
Before deployment, create these via Wrangler CLI:
1. D1 Database: `movie-facts-db`
2. KV Namespaces: `movie-facts-cache`, `movie-facts-config` 
3. R2 Bucket: `movie-facts-media-storage`
4. Durable Object: `RateLimiter` class

### Secrets Management
Set these via `wrangler secret put`:
- `FACEBOOK_PAGE_ACCESS_TOKEN` - Facebook Graph API token with pages_manage_posts permission
- `FACEBOOK_PAGE_ID` - Target Facebook page ID
- `TMDB_API_KEY` - The Movie Database API key (v3)

### Deployment Sequence
1. Create Cloudflare resources and update `wrangler.toml` with IDs
2. Deploy worker: `npm run deploy`
3. Initialize database: `wrangler d1 execute movie-facts-db --file=schema.sql`
4. Set up KV storage: `node scripts/init-kv.js && ./scripts/setup-kv.sh`
5. Configure secrets: `wrangler secret put <SECRET_NAME>`

This system is designed to generate engaging, viral-optimized movie/TV content automatically while respecting API rate limits and maintaining high content quality through template-based generation and performance analytics.