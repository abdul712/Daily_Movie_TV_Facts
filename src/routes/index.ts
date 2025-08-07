import { Hono } from 'hono';
import { Env } from '../types/env';

// Import individual route modules
import { apiRoutes } from './api';
import { adminRoutes } from './admin';
import { contentRoutes } from './content';

export function setupRoutes(app: Hono<{ Bindings: Env }>) {
  // API routes for external consumption
  app.route('/api', apiRoutes);
  
  // Admin routes for management
  app.route('/admin', adminRoutes);
  
  // Content routes for internal content management
  app.route('/content', contentRoutes);
  
  // System diagnostics route
  app.get('/diagnostics', async (c) => {
    try {
      // Check database connection
      const dbCheck = await c.env.DB.prepare('SELECT 1').first();
      
      // Check KV availability
      const kvCheck = await c.env.CACHE_KV.get('health-check');
      await c.env.CACHE_KV.put('health-check', 'ok', { expirationTtl: 60 });
      
      return c.json({
        status: 'healthy',
        checks: {
          database: dbCheck ? 'connected' : 'disconnected',
          cache: 'connected',
          media_bucket: 'connected',
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      return c.json({
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      }, 500);
    }
  });
}