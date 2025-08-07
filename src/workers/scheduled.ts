import { Env } from '../types/env';

export async function handleScheduledEvent(
  event: ScheduledEvent, 
  env: Env, 
  ctx: ExecutionContext
): Promise<void> {
  try {
    console.log(`Scheduled event triggered at: ${new Date().toISOString()}`);
    console.log(`Cron pattern: ${event.cron}`);

    // Check if we should generate content based on the cron schedule
    const shouldGenerate = await shouldGenerateContent(event.cron, env);
    
    if (!shouldGenerate) {
      console.log('Content generation skipped based on schedule');
      return;
    }

    // Check rate limits before proceeding
    const rateLimitCheck = await checkRateLimit(env);
    if (!rateLimitCheck.can_post) {
      console.log('Rate limit exceeded, skipping content generation');
      await logEvent(env, 'rate_limit_exceeded', { 
        hourly_count: rateLimitCheck.hourly.count,
        daily_count: rateLimitCheck.daily.count 
      });
      return;
    }

    // Generate and post content
    await generateAndPostContent(env, ctx);
    
  } catch (error) {
    console.error('Scheduled event error:', error);
    await logEvent(env, 'scheduled_error', { 
      error: error.message,
      stack: error.stack 
    });
  }
}

async function shouldGenerateContent(cron: string, env: Env): Promise<boolean> {
  try {
    // Get the last generation time from KV
    const lastGeneration = await env.CACHE_KV.get('last_generation_time');
    const now = new Date();
    
    if (!lastGeneration) {
      return true; // First time, generate content
    }

    const lastTime = new Date(lastGeneration);
    const timeDiff = now.getTime() - lastTime.getTime();
    const hoursDiff = timeDiff / (1000 * 60 * 60);

    // Minimum 30 minutes between generations to avoid spam
    if (hoursDiff < 0.5) {
      return false;
    }

    // Check if we're in an active posting window
    const hour = now.getHours();
    const activeHours = [8, 9, 10, 12, 14, 16, 18, 20, 22]; // Peak engagement hours
    
    return activeHours.includes(hour);
  } catch (error) {
    console.error('Error checking generation schedule:', error);
    return true; // Default to generating on error
  }
}

async function checkRateLimit(env: Env): Promise<any> {
  try {
    const rateLimiterUrl = 'https://rate-limiter.dummy/check';
    const rateLimiterRequest = new Request(rateLimiterUrl);
    const rateLimiter = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName('main'));
    
    const response = await rateLimiter.fetch(rateLimiterRequest);
    return await response.json();
  } catch (error) {
    console.error('Rate limit check error:', error);
    return { can_post: false }; // Fail safe
  }
}

async function generateAndPostContent(env: Env, ctx: ExecutionContext): Promise<void> {
  try {
    // Update last generation time
    await env.CACHE_KV.put('last_generation_time', new Date().toISOString());
    
    // Determine content type based on time and strategy
    const contentType = await selectContentType(env);
    const theme = await selectTheme(env, contentType);
    
    console.log(`Generating ${contentType} content with theme: ${theme}`);
    
    // Generate content (placeholder - will be implemented with actual content generation)
    const generatedContent = await generateContent(env, contentType, theme);
    
    if (!generatedContent) {
      throw new Error('Failed to generate content');
    }

    // Store content in database
    const postId = await storeContent(env, generatedContent);
    
    // Post to Facebook
    const posted = await postToFacebook(env, generatedContent, postId);
    
    if (posted) {
      // Increment rate limiter
      await incrementRateLimit(env);
      
      // Update post status
      await updatePostStatus(env, postId, 'published');
      
      console.log(`Content successfully posted: ${postId}`);
      
      await logEvent(env, 'content_posted', { 
        post_id: postId,
        content_type: contentType,
        theme 
      });
    } else {
      await updatePostStatus(env, postId, 'failed');
      throw new Error('Failed to post to Facebook');
    }
    
  } catch (error) {
    console.error('Content generation error:', error);
    await logEvent(env, 'generation_error', { 
      error: error.message 
    });
    throw error;
  }
}

async function selectContentType(env: Env): Promise<string> {
  // Smart content type selection based on day, time, and engagement history
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay(); // 0 = Sunday, 6 = Saturday

  // Weekend strategy: More entertainment-focused content
  if (day === 0 || day === 6) {
    const weekendTypes = ['trivia', 'behind_scenes', 'quotes', 'did_you_know'];
    return weekendTypes[Math.floor(Math.random() * weekendTypes.length)];
  }

  // Weekday strategy: Mix of news and evergreen content
  const weekdayTypes = ['upcoming_release', 'box_office', 'anniversary', 'cast_facts'];
  return weekdayTypes[Math.floor(Math.random() * weekdayTypes.length)];
}

async function selectTheme(env: Env, contentType: string): Promise<string> {
  try {
    // Get active themes from config
    const themes = await env.CONFIG_KV.get('content_themes');
    if (themes) {
      const activeThemes = JSON.parse(themes).filter((t: any) => t.active);
      if (activeThemes.length > 0) {
        const randomTheme = activeThemes[Math.floor(Math.random() * activeThemes.length)];
        return randomTheme.name;
      }
    }
  } catch (error) {
    console.error('Error selecting theme:', error);
  }
  
  // Fallback themes
  const fallbackThemes = ['blockbusters', 'classics', 'sci-fi', 'horror', 'comedy', 'drama'];
  return fallbackThemes[Math.floor(Math.random() * fallbackThemes.length)];
}

async function generateContent(env: Env, contentType: string, theme: string): Promise<any> {
  // Placeholder for content generation
  // This will be implemented with TMDb API integration
  return {
    content_type: contentType,
    theme,
    title: `Sample ${contentType} post`,
    content: `This is a sample ${contentType} post about ${theme}. Real content will be generated using TMDb API.`,
    image_url: null,
    tmdb_id: null,
    created_at: new Date().toISOString()
  };
}

async function storeContent(env: Env, content: any): Promise<string> {
  try {
    const postId = `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const result = await env.DB
      .prepare(`
        INSERT INTO posts (
          id, content_type, theme, title, content, image_url, 
          tmdb_id, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        postId,
        content.content_type,
        content.theme,
        content.title,
        content.content,
        content.image_url,
        content.tmdb_id,
        'pending',
        content.created_at
      )
      .run();

    if (!result.success) {
      throw new Error('Failed to store content in database');
    }

    return postId;
  } catch (error) {
    console.error('Error storing content:', error);
    throw error;
  }
}

async function postToFacebook(env: Env, content: any, postId: string): Promise<boolean> {
  // Placeholder for Facebook posting
  // This will be implemented with Facebook Graph API
  try {
    console.log(`Posting to Facebook: ${content.title}`);
    
    // Simulate posting delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // For now, return true to simulate successful posting
    return true;
  } catch (error) {
    console.error('Facebook posting error:', error);
    return false;
  }
}

async function incrementRateLimit(env: Env): Promise<void> {
  try {
    const rateLimiterUrl = 'https://rate-limiter.dummy/increment';
    const rateLimiterRequest = new Request(rateLimiterUrl, { method: 'POST' });
    const rateLimiter = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName('main'));
    
    await rateLimiter.fetch(rateLimiterRequest);
  } catch (error) {
    console.error('Rate limit increment error:', error);
  }
}

async function updatePostStatus(env: Env, postId: string, status: string): Promise<void> {
  try {
    await env.DB
      .prepare('UPDATE posts SET status = ?, updated_at = ? WHERE id = ?')
      .bind(status, new Date().toISOString(), postId)
      .run();
  } catch (error) {
    console.error('Error updating post status:', error);
  }
}

async function logEvent(env: Env, event: string, data: any): Promise<void> {
  try {
    const logEntry = {
      event,
      data,
      timestamp: new Date().toISOString()
    };
    
    // Store in KV for debugging (with expiration)
    await env.CACHE_KV.put(
      `log:${Date.now()}:${event}`,
      JSON.stringify(logEntry),
      { expirationTtl: 86400 } // 24 hours
    );
  } catch (error) {
    console.error('Error logging event:', error);
  }
}