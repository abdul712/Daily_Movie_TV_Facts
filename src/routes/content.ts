import { Hono } from 'hono';
import { Env, ContentType } from '../types/env';

const content = new Hono<{ Bindings: Env }>();

// Get all content templates
content.get('/templates', async (c) => {
  try {
    const templates = await c.env.CONFIG_KV.get('content_templates');
    
    if (!templates) {
      return c.json({
        success: false,
        error: 'Templates not found'
      }, 404);
    }

    return c.json({
      success: true,
      data: JSON.parse(templates)
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch templates'
    }, 500);
  }
});

// Get templates by content type
content.get('/templates/:type', async (c) => {
  const contentType = c.req.param('type') as ContentType;
  
  try {
    const templates = await c.env.CONFIG_KV.get('content_templates');
    
    if (!templates) {
      return c.json({
        success: false,
        error: 'Templates not found'
      }, 404);
    }

    const allTemplates = JSON.parse(templates);
    const filteredTemplates = allTemplates.filter((t: any) => t.category === contentType);

    return c.json({
      success: true,
      data: filteredTemplates,
      content_type: contentType
    });
  } catch (error) {
    return c.json({
      success: false,
      error: `Failed to fetch ${contentType} templates`
    }, 500);
  }
});

// Get content themes
content.get('/themes', async (c) => {
  try {
    const themes = await c.env.CONFIG_KV.get('content_themes');
    
    if (!themes) {
      return c.json({
        success: false,
        error: 'Themes not found'
      }, 404);
    }

    return c.json({
      success: true,
      data: JSON.parse(themes)
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch themes'
    }, 500);
  }
});

// Get active themes only
content.get('/themes/active', async (c) => {
  try {
    const themes = await c.env.CONFIG_KV.get('content_themes');
    
    if (!themes) {
      return c.json({
        success: false,
        error: 'Themes not found'
      }, 404);
    }

    const allThemes = JSON.parse(themes);
    const activeThemes = allThemes.filter((theme: any) => theme.active);

    return c.json({
      success: true,
      data: activeThemes
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch active themes'
    }, 500);
  }
});

// Get genre configurations
content.get('/genres', async (c) => {
  try {
    const genres = await c.env.CONFIG_KV.get('genre_themes');
    
    if (!genres) {
      return c.json({
        success: false,
        error: 'Genres not found'
      }, 404);
    }

    return c.json({
      success: true,
      data: JSON.parse(genres)
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch genres'
    }, 500);
  }
});

// Get posts by status
content.get('/posts/status/:status', async (c) => {
  const status = c.req.param('status');
  const limit = parseInt(c.req.query('limit') || '20');
  
  try {
    const posts = await c.env.DB
      .prepare('SELECT * FROM posts WHERE status = ? ORDER BY created_at DESC LIMIT ?')
      .bind(status, limit)
      .all();

    return c.json({
      success: true,
      data: posts.results || [],
      status,
      total: posts.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: `Failed to fetch ${status} posts`
    }, 500);
  }
});

// Get scheduled posts
content.get('/posts/scheduled', async (c) => {
  try {
    const scheduledPosts = await c.env.DB
      .prepare(`
        SELECT * FROM posts 
        WHERE status = 'pending' AND scheduled_at > ? 
        ORDER BY scheduled_at ASC
      `)
      .bind(new Date().toISOString())
      .all();

    return c.json({
      success: true,
      data: scheduledPosts.results || [],
      total: scheduledPosts.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch scheduled posts'
    }, 500);
  }
});

// Get content performance metrics
content.get('/performance', async (c) => {
  const days = parseInt(c.req.query('days') || '7');
  const dateThreshold = new Date();
  dateThreshold.setDate(dateThreshold.getDate() - days);

  try {
    const performance = await c.env.DB
      .prepare(`
        SELECT 
          content_type,
          COUNT(*) as post_count,
          AVG(engagement_score) as avg_engagement,
          MAX(engagement_score) as max_engagement,
          SUM(CASE WHEN engagement_score > 50 THEN 1 ELSE 0 END) as high_engagement_count
        FROM posts 
        WHERE created_at >= ? AND status = 'published'
        GROUP BY content_type
        ORDER BY avg_engagement DESC
      `)
      .bind(dateThreshold.toISOString())
      .all();

    return c.json({
      success: true,
      data: performance.results || [],
      period_days: days
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch performance metrics'
    }, 500);
  }
});

// Get content generation history
content.get('/generation/history', async (c) => {
  const limit = parseInt(c.req.query('limit') || '50');

  try {
    const history = await c.env.DB
      .prepare(`
        SELECT 
          id,
          content_type,
          theme,
          status,
          created_at,
          scheduled_at,
          posted_at,
          engagement_score,
          error_message
        FROM posts 
        ORDER BY created_at DESC 
        LIMIT ?
      `)
      .bind(limit)
      .all();

    return c.json({
      success: true,
      data: history.results || [],
      total: history.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch generation history'
    }, 500);
  }
});

// Get content by movie/TV show
content.get('/by-title/:title', async (c) => {
  const title = decodeURIComponent(c.req.param('title'));
  
  try {
    const posts = await c.env.DB
      .prepare(`
        SELECT * FROM posts 
        WHERE movie_title LIKE ? OR tv_title LIKE ?
        ORDER BY created_at DESC
      `)
      .bind(`%${title}%`, `%${title}%`)
      .all();

    return c.json({
      success: true,
      data: posts.results || [],
      title,
      total: posts.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch content by title'
    }, 500);
  }
});

// Get viral content (high engagement posts)
content.get('/viral', async (c) => {
  const minScore = parseInt(c.req.query('min_score') || '75');
  const limit = parseInt(c.req.query('limit') || '20');

  try {
    const viralPosts = await c.env.DB
      .prepare(`
        SELECT * FROM posts 
        WHERE engagement_score >= ? AND status = 'published'
        ORDER BY engagement_score DESC, created_at DESC
        LIMIT ?
      `)
      .bind(minScore, limit)
      .all();

    return c.json({
      success: true,
      data: viralPosts.results || [],
      min_score: minScore,
      total: viralPosts.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch viral content'
    }, 500);
  }
});

// Get failed posts for debugging
content.get('/failed', async (c) => {
  const limit = parseInt(c.req.query('limit') || '20');

  try {
    const failedPosts = await c.env.DB
      .prepare(`
        SELECT * FROM posts 
        WHERE status = 'failed' 
        ORDER BY created_at DESC
        LIMIT ?
      `)
      .bind(limit)
      .all();

    return c.json({
      success: true,
      data: failedPosts.results || [],
      total: failedPosts.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch failed posts'
    }, 500);
  }
});

export { content as contentRoutes };