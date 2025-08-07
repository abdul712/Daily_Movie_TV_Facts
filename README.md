# Daily Movie/TV Facts Generator

An automated Facebook page posting system for daily movie and TV facts built on Cloudflare Workers with TypeScript.

## Features

- 🎬 **Automated Content Generation**: AI-powered movie/TV facts using TMDb API
- 📱 **Facebook Integration**: Auto-posting to Facebook pages via Graph API
- 🎯 **Smart Scheduling**: Intelligent posting schedule based on engagement data
- 📊 **Analytics & Performance Tracking**: Detailed engagement metrics and optimization
- 🚀 **Serverless Architecture**: Built on Cloudflare Workers for global performance
- 🎨 **Multiple Content Types**: Trivia, behind-the-scenes, quotes, anniversaries, etc.
- 🔄 **Rate Limiting**: Intelligent rate limiting with Durable Objects
- 💾 **Data Persistence**: D1 SQLite database with KV caching

## Architecture

- **Runtime**: Cloudflare Workers (Serverless)
- **Framework**: Hono.js for routing and middleware
- **Database**: D1 SQLite for persistent data
- **Storage**: R2 for media, KV for caching and configuration
- **APIs**: TMDb for movie data, Facebook Graph API for posting
- **Language**: TypeScript with full type safety

## Content Types

- `did_you_know` - Surprising movie/TV facts
- `trivia` - Interactive trivia challenges
- `anniversary` - Movie release anniversaries
- `behind_scenes` - Production secrets
- `quotes` - Memorable movie quotes
- `upcoming_release` - New releases and trailers
- `cast_facts` - Actor and crew spotlights
- `box_office` - Box office achievements
- `awards` - Award recognition posts
- `streaming_update` - Platform availability updates

## Setup

### Prerequisites

- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) installed and authenticated
- TMDb API account ([get API key](https://www.themoviedb.org/settings/api))
- Facebook Page with access token ([Facebook Developers](https://developers.facebook.com/))

### 1. Clone and Install

```bash
git clone <your-repo>
cd daily-movie-tv-facts
npm install
```

### 2. Configure Environment

```bash
# Copy and edit wrangler.toml with your database/bucket IDs
cp wrangler.toml.example wrangler.toml
```

### 3. Create Cloudflare Resources

```bash
# Create D1 database
wrangler d1 create movie-facts-db

# Create KV namespaces
wrangler kv namespace create "movie-facts-cache"
wrangler kv namespace create "movie-facts-config"

# Create R2 bucket
wrangler r2 bucket create movie-facts-media-storage
```

### 4. Initialize Database

```bash
# Run database schema
wrangler d1 execute movie-facts-db --file=schema.sql
```

### 5. Set up KV Storage

```bash
# Generate and run KV initialization
node scripts/init-kv.js
chmod +x scripts/setup-kv.sh
./scripts/setup-kv.sh
```

### 6. Configure Secrets

```bash
# Set required API keys
wrangler secret put FACEBOOK_PAGE_ACCESS_TOKEN
wrangler secret put FACEBOOK_PAGE_ID
wrangler secret put TMDB_API_KEY

# Optional: Additional API keys
wrangler secret put OMDB_API_KEY
wrangler secret put RAPIDAPI_KEY
```

### 7. Deploy

```bash
# Deploy to Cloudflare
wrangler deploy

# Test the deployment
curl https://your-worker.your-subdomain.workers.dev/
```

## Configuration

### Content Themes

Configure content themes in KV storage at key `content_themes`:

```json
{
  "id": "blockbusters",
  "name": "Blockbusters", 
  "active": true,
  "schedule": {
    "days": [1,2,3,4,5],
    "hours": [8,12,16,20],
    "frequency": "daily"
  }
}
```

### System Configuration

Main configuration in KV at key `system_config`:

```json
{
  "posting_frequency": 3,
  "peak_posting_hours": [8,12,16,20],
  "rate_limits": {
    "facebook_posts_per_hour": 200,
    "facebook_posts_per_day": 2000
  }
}
```

## API Endpoints

### Public API

- `GET /api/latest` - Get latest generated content
- `GET /api/category/:type` - Get content by category
- `GET /api/trending` - Get high-engagement content
- `GET /api/search?q=query` - Search content
- `GET /api/stats` - Content statistics

### Admin API (Authentication Required)

- `GET /admin/dashboard` - Dashboard overview
- `POST /admin/generate` - Force content generation
- `PATCH /admin/posts/:id/status` - Update post status
- `GET /admin/config` - Get system configuration
- `PUT /admin/config` - Update system configuration

### Content Management

- `GET /content/templates` - Get all content templates
- `GET /content/themes` - Get content themes
- `GET /content/performance` - Performance metrics
- `GET /content/viral` - Viral content (high engagement)

## Content Templates

Templates use placeholders for dynamic content:

```javascript
{
  "template": "🎬 DID YOU KNOW?\n\n{fact}\n\n{movie_title} {additional_info}\n\n#{hashtag1} #{hashtag2} #MovieFacts",
  "viral_triggers": ["mind-blowing", "incredible", "shocking"],
  "engagement_score": 85
}
```

Available placeholders:
- `{fact}`, `{detailed_fact}` - Generated facts
- `{movie_title}`, `{tv_title}` - Media titles
- `{year}`, `{release_date}` - Dates
- `{memorable_quote}` - Quotes
- `{hashtag1}`, `{hashtag2}` - Generated hashtags

## Scheduled Jobs

The system runs on 3 cron triggers for optimal posting:
- `0 * * * *` (hourly)
- `15 * * * *` (15 minutes past hour)
- `30 * * * *` (30 minutes past hour)

Smart scheduling considers:
- Engagement history
- Rate limits
- Peak audience hours
- Content distribution strategy

## Database Schema

Key tables:
- `posts` - Generated content and Facebook posts
- `content_templates` - Template definitions
- `media_cache` - TMDb API response caching
- `engagement_tracking` - Performance metrics
- `generation_queue` - Content generation requests

## Rate Limiting

Intelligent rate limiting using Durable Objects:
- Facebook: 200 posts/hour, 2000/day
- TMDb: 4 requests/second, 40,000/day
- Automatic backoff on rate limit hits
- Smart scheduling to stay under limits

## Development

```bash
# Start development server
npm run dev

# Run tests
npm test

# Lint code
npm run lint

# Type check
npm run type-check
```

## Monitoring

### Health Checks
- `GET /` - Service health
- `GET /diagnostics` - Detailed system status
- `GET /api/health` - API health check

### Performance Monitoring
- Engagement tracking per post
- Content type performance analysis
- Peak performance hour identification
- Rate limit monitoring

## Production Considerations

1. **Rate Limits**: Monitor Facebook and TMDb rate limits
2. **Content Quality**: Review generated content before posting
3. **Engagement**: Track performance and adjust strategies
4. **Backups**: Regular database exports
5. **Monitoring**: Set up alerts for failures
6. **Legal**: Ensure compliance with platform policies

## Troubleshooting

### Common Issues

**Rate Limits Exceeded**
```bash
# Check rate limiter status
curl https://your-worker.workers.dev/admin/rate-limiter/status

# Reset if needed
curl -X POST https://your-worker.workers.dev/admin/rate-limiter/reset
```

**Content Generation Failures**
```bash
# Check failed posts
curl https://your-worker.workers.dev/content/failed

# Force regeneration
curl -X POST https://your-worker.workers.dev/admin/generate \
  -H "Content-Type: application/json" \
  -d '{"content_type": "did_you_know", "theme": "blockbusters"}'
```

**Database Issues**
```bash
# Check database connectivity
curl https://your-worker.workers.dev/diagnostics

# Re-run schema if needed
wrangler d1 execute movie-facts-db --file=schema.sql
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Check the troubleshooting section
- Review Cloudflare Workers documentation
- Open an issue in the repository