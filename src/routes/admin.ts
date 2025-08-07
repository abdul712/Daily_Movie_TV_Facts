import { Hono } from 'hono';
import { Env } from '../types/env';

const admin = new Hono<{ Bindings: Env }>();

// Admin authentication middleware
admin.use('*', async (c, next) => {
  const authHeader = c.req.header('Authorization');
  const apiKey = c.req.header('X-Admin-Key');
  
  // Basic authentication check - in production, implement proper JWT/OAuth
  if (!authHeader && !apiKey) {
    return c.json({
      success: false,
      error: 'Authentication required'
    }, 401);
  }
  
  await next();
});

// Dashboard overview
admin.get('/dashboard', async (c) => {
  try {
    const recentPosts = await c.env.DB
      .prepare('SELECT * FROM posts ORDER BY created_at DESC LIMIT 5')
      .all();

    const pendingPosts = await c.env.DB
      .prepare('SELECT COUNT(*) as count FROM posts WHERE status = ?')
      .bind('pending')
      .first();

    const totalPosts = await c.env.DB
      .prepare('SELECT COUNT(*) as count FROM posts')
      .first();

    const lastPostTime = await c.env.DB
      .prepare('SELECT MAX(created_at) as last_post FROM posts WHERE status = ?')
      .bind('published')
      .first();

    return c.json({
      success: true,
      data: {
        recent_posts: recentPosts.results || [],
        pending_count: pendingPosts?.count || 0,
        total_posts: totalPosts?.count || 0,
        last_post_time: lastPostTime?.last_post || null
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch dashboard data'
    }, 500);
  }
});

// Force content generation
admin.post('/generate', async (c) => {
  try {
    const body = await c.req.json();
    const { content_type, theme, immediate_post = false } = body;

    // Store generation request in KV for scheduled worker pickup
    const generationId = `gen_${Date.now()}`;
    const request = {
      id: generationId,
      content_type,
      theme,
      immediate_post,
      requested_at: new Date().toISOString(),
      status: 'pending'
    };

    await c.env.CACHE_KV.put(
      `generation:${generationId}`,
      JSON.stringify(request),
      { expirationTtl: 3600 } // 1 hour expiration
    );

    return c.json({
      success: true,
      data: {
        generation_id: generationId,
        status: 'queued',
        message: 'Content generation request queued'
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to queue content generation'
    }, 500);
  }
});

// Update post status
admin.patch('/posts/:id/status', async (c) => {
  const postId = c.req.param('id');
  const body = await c.req.json();
  const { status } = body;

  const validStatuses = ['draft', 'pending', 'published', 'failed', 'archived'];
  
  if (!validStatuses.includes(status)) {
    return c.json({
      success: false,
      error: 'Invalid status'
    }, 400);
  }

  try {
    const result = await c.env.DB
      .prepare('UPDATE posts SET status = ?, updated_at = ? WHERE id = ?')
      .bind(status, new Date().toISOString(), postId)
      .run();

    if (result.changes === 0) {
      return c.json({
        success: false,
        error: 'Post not found'
      }, 404);
    }

    return c.json({
      success: true,
      message: 'Post status updated successfully'
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to update post status'
    }, 500);
  }
});

// Delete post
admin.delete('/posts/:id', async (c) => {
  const postId = c.req.param('id');

  try {
    const result = await c.env.DB
      .prepare('DELETE FROM posts WHERE id = ?')
      .bind(postId)
      .run();

    if (result.changes === 0) {
      return c.json({
        success: false,
        error: 'Post not found'
      }, 404);
    }

    return c.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to delete post'
    }, 500);
  }
});

// Get system configuration
admin.get('/config', async (c) => {
  try {
    const config = await c.env.CONFIG_KV.get('system_config');
    
    if (!config) {
      return c.json({
        success: false,
        error: 'Configuration not found'
      }, 404);
    }

    return c.json({
      success: true,
      data: JSON.parse(config)
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch configuration'
    }, 500);
  }
});

// Update system configuration
admin.put('/config', async (c) => {
  try {
    const body = await c.req.json();
    
    await c.env.CONFIG_KV.put(
      'system_config',
      JSON.stringify({
        ...body,
        updated_at: new Date().toISOString()
      })
    );

    return c.json({
      success: true,
      message: 'Configuration updated successfully'
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to update configuration'
    }, 500);
  }
});

// Get rate limiter status
admin.get('/rate-limiter/status', async (c) => {
  try {
    // Get rate limiter info from KV cache
    const status = await c.env.CACHE_KV.get('rate_limiter_status');
    
    return c.json({
      success: true,
      data: status ? JSON.parse(status) : { status: 'unknown' }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch rate limiter status'
    }, 500);
  }
});

// Reset rate limiter
admin.post('/rate-limiter/reset', async (c) => {
  try {
    // Clear rate limiter cache
    await c.env.CACHE_KV.delete('rate_limiter_status');
    await c.env.CACHE_KV.delete('facebook_post_count');
    
    return c.json({
      success: true,
      message: 'Rate limiter reset successfully'
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to reset rate limiter'
    }, 500);
  }
});

// Get posting queue status
admin.get('/queue/status', async (c) => {
  try {
    const queueStatus = await c.env.CACHE_KV.get('posting_queue');
    
    return c.json({
      success: true,
      data: queueStatus ? JSON.parse(queueStatus) : { queue: [], processing: false }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to fetch queue status'
    }, 500);
  }
});

export { admin as adminRoutes };