import { Hono } from 'hono';
import { Env } from '../types/env';

const api = new Hono<{ Bindings: Env }>();

// Public API endpoints for external consumption

// Get latest generated content
api.get('/latest', async (c) => {
  try {
    const content = await c.env.DB
      .prepare('SELECT * FROM posts ORDER BY created_at DESC LIMIT 10')
      .all();

    return c.json({
      success: true,
      data: content.results,
      total: content.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch latest content'
    }, 500);
  }
});

// Get content by category
api.get('/category/:type', async (c) => {
  const contentType = c.req.param('type');
  
  try {
    const content = await c.env.DB
      .prepare('SELECT * FROM posts WHERE content_type = ? ORDER BY created_at DESC LIMIT 20')
      .bind(contentType)
      .all();

    return c.json({
      success: true,
      data: content.results,
      category: contentType,
      total: content.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: `Failed to fetch ${contentType} content`
    }, 500);
  }
});

// Get trending content (high engagement)
api.get('/trending', async (c) => {
  try {
    const content = await c.env.DB
      .prepare(`
        SELECT * FROM posts 
        WHERE engagement_score > 0 
        ORDER BY engagement_score DESC, created_at DESC 
        LIMIT 15
      `)
      .all();

    return c.json({
      success: true,
      data: content.results,
      total: content.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch trending content'
    }, 500);
  }
});

// Search content
api.get('/search', async (c) => {
  const query = c.req.query('q');
  const limit = parseInt(c.req.query('limit') || '10');

  if (!query) {
    return c.json({
      success: false,
      error: 'Search query is required'
    }, 400);
  }

  try {
    const content = await c.env.DB
      .prepare(`
        SELECT * FROM posts 
        WHERE content LIKE ? OR title LIKE ?
        ORDER BY created_at DESC 
        LIMIT ?
      `)
      .bind(`%${query}%`, `%${query}%`, limit)
      .all();

    return c.json({
      success: true,
      data: content.results,
      query,
      total: content.results?.length || 0
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Search failed'
    }, 500);
  }
});

// Get content statistics
api.get('/stats', async (c) => {
  try {
    const totalPosts = await c.env.DB
      .prepare('SELECT COUNT(*) as count FROM posts')
      .first();

    const postsByType = await c.env.DB
      .prepare(`
        SELECT content_type, COUNT(*) as count 
        FROM posts 
        GROUP BY content_type 
        ORDER BY count DESC
      `)
      .all();

    const avgEngagement = await c.env.DB
      .prepare('SELECT AVG(engagement_score) as avg_score FROM posts WHERE engagement_score > 0')
      .first();

    return c.json({
      success: true,
      data: {
        total_posts: totalPosts?.count || 0,
        posts_by_type: postsByType.results || [],
        average_engagement: avgEngagement?.avg_score || 0
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch statistics'
    }, 500);
  }
});

// Health check for API
api.get('/health', async (c) => {
  try {
    const dbCheck = await c.env.DB.prepare('SELECT 1').first();
    
    return c.json({
      status: 'healthy',
      services: {
        database: dbCheck ? 'connected' : 'disconnected',
        cache: 'connected'
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return c.json({
      status: 'unhealthy',
      error: error.message
    }, 500);
  }
});

export { api as apiRoutes };