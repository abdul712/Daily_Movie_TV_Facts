// Durable Object for rate limiting Facebook API calls
export class RateLimiter {
  private state: DurableObjectState;
  private env: any;

  constructor(state: DurableObjectState, env: any) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const action = url.pathname.split('/')[1];

    switch (action) {
      case 'check':
        return this.checkRateLimit();
      case 'increment':
        return this.incrementCounter();
      case 'reset':
        return this.resetCounters();
      case 'status':
        return this.getStatus();
      default:
        return new Response('Not Found', { status: 404 });
    }
  }

  private async checkRateLimit(): Promise<Response> {
    try {
      const now = Date.now();
      const hour = Math.floor(now / (1000 * 60 * 60));
      const day = Math.floor(now / (1000 * 60 * 60 * 24));

      // Facebook API limits (conservative approach)
      const HOURLY_LIMIT = 200; // Posts per hour
      const DAILY_LIMIT = 2000; // Posts per day

      const hourlyKey = `posts:${hour}`;
      const dailyKey = `posts:${day}`;

      const hourlyCount = (await this.state.storage.get(hourlyKey)) || 0;
      const dailyCount = (await this.state.storage.get(dailyKey)) || 0;

      const canPost = hourlyCount < HOURLY_LIMIT && dailyCount < DAILY_LIMIT;

      return Response.json({
        can_post: canPost,
        hourly: {
          count: hourlyCount,
          limit: HOURLY_LIMIT,
          remaining: HOURLY_LIMIT - hourlyCount
        },
        daily: {
          count: dailyCount,
          limit: DAILY_LIMIT,
          remaining: DAILY_LIMIT - dailyCount
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return Response.json({
        error: 'Failed to check rate limit',
        details: error.message
      }, { status: 500 });
    }
  }

  private async incrementCounter(): Promise<Response> {
    try {
      const now = Date.now();
      const hour = Math.floor(now / (1000 * 60 * 60));
      const day = Math.floor(now / (1000 * 60 * 60 * 24));

      const hourlyKey = `posts:${hour}`;
      const dailyKey = `posts:${day}`;

      const hourlyCount = ((await this.state.storage.get(hourlyKey)) || 0) + 1;
      const dailyCount = ((await this.state.storage.get(dailyKey)) || 0) + 1;

      // Set expiration for keys
      const hourlyExpiration = (hour + 1) * (1000 * 60 * 60);
      const dailyExpiration = (day + 1) * (1000 * 60 * 60 * 24);

      await this.state.storage.put(hourlyKey, hourlyCount);
      await this.state.storage.put(dailyKey, dailyCount);

      // Store last post timestamp
      await this.state.storage.put('last_post', now);

      return Response.json({
        success: true,
        hourly_count: hourlyCount,
        daily_count: dailyCount,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return Response.json({
        error: 'Failed to increment counter',
        details: error.message
      }, { status: 500 });
    }
  }

  private async resetCounters(): Promise<Response> {
    try {
      await this.state.storage.deleteAll();
      
      return Response.json({
        success: true,
        message: 'All rate limit counters reset',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return Response.json({
        error: 'Failed to reset counters',
        details: error.message
      }, { status: 500 });
    }
  }

  private async getStatus(): Promise<Response> {
    try {
      const now = Date.now();
      const hour = Math.floor(now / (1000 * 60 * 60));
      const day = Math.floor(now / (1000 * 60 * 60 * 24));

      const hourlyKey = `posts:${hour}`;
      const dailyKey = `posts:${day}`;

      const hourlyCount = (await this.state.storage.get(hourlyKey)) || 0;
      const dailyCount = (await this.state.storage.get(dailyKey)) || 0;
      const lastPost = await this.state.storage.get('last_post');

      return Response.json({
        current: {
          hourly_count: hourlyCount,
          daily_count: dailyCount,
          last_post: lastPost ? new Date(lastPost).toISOString() : null
        },
        limits: {
          hourly: 200,
          daily: 2000
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return Response.json({
        error: 'Failed to get status',
        details: error.message
      }, { status: 500 });
    }
  }
}