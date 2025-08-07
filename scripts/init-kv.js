#!/usr/bin/env node

/**
 * Initialize KV storage with default configurations
 * Run this script after deploying to set up initial data
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configDir = path.join(__dirname, '../config');

// Configuration data to upload to KV
const kvConfigurations = {
  // Content themes configuration
  'content_themes': {
    file: 'default-themes.json',
    description: 'Content themes for different types of posts'
  },
  
  // Content templates configuration
  'content_templates': {
    file: 'content-templates.json', 
    description: 'Templates for generating different types of content'
  },
  
  // Genre themes configuration
  'genre_themes': {
    file: 'genre-themes.json',
    description: 'Genre-based themes with TMDb mapping'
  },
  
  // System configuration
  'system_config': {
    data: {
      posting_frequency: 3,
      min_engagement_threshold: 10,
      max_retries: 3,
      cache_expiry_hours: 24,
      active_themes: ['blockbusters', 'sci_fi', 'superhero', 'tv_series'],
      peak_posting_hours: [8, 12, 16, 20],
      rate_limits: {
        facebook_posts_per_hour: 200,
        facebook_posts_per_day: 2000,
        tmdb_requests_per_second: 4,
        tmdb_requests_per_day: 40000
      },
      content_strategy: {
        viral_threshold: 75,
        engagement_boost_factors: ['quotes', 'trivia', 'behind_scenes'],
        optimal_post_length: 280,
        hashtag_limit: 8,
        image_required_types: ['did_you_know', 'upcoming_release', 'anniversary']
      },
      quality_controls: {
        min_content_length: 50,
        max_content_length: 500,
        required_elements: ['title', 'content', 'hashtags'],
        banned_words: ['clickbait', 'fake', 'rumor'],
        approval_required_types: ['breaking_news', 'controversial']
      },
      updated_at: new Date().toISOString()
    },
    description: 'Main system configuration'
  },

  // TMDb genre mapping
  'tmdb_genre_mapping': {
    data: {
      28: 'Action',
      12: 'Adventure', 
      16: 'Animation',
      35: 'Comedy',
      80: 'Crime',
      99: 'Documentary',
      18: 'Drama',
      10751: 'Family',
      14: 'Fantasy',
      36: 'History',
      27: 'Horror',
      10402: 'Music',
      9648: 'Mystery',
      10749: 'Romance',
      878: 'Science Fiction',
      10770: 'TV Movie',
      53: 'Thriller',
      10752: 'War',
      37: 'Western'
    },
    description: 'TMDb genre ID to name mapping'
  },

  // Content generation stats
  'generation_stats': {
    data: {
      total_generated: 0,
      total_posted: 0,
      total_failed: 0,
      last_reset: new Date().toISOString(),
      performance_by_type: {},
      engagement_averages: {},
      peak_performance_hours: [],
      best_performing_themes: [],
      updated_at: new Date().toISOString()
    },
    description: 'Content generation statistics tracking'
  },

  // Posting schedule
  'posting_schedule': {
    data: {
      timezone: 'UTC',
      schedule_type: 'smart', // smart, fixed, or custom
      daily_targets: {
        monday: 3,
        tuesday: 3,
        wednesday: 3,
        thursday: 3,
        friday: 4,
        saturday: 4,
        sunday: 3
      },
      preferred_hours: {
        weekday: [8, 12, 16, 20],
        weekend: [10, 14, 18, 22]
      },
      content_distribution: {
        'did_you_know': 25,
        'trivia': 20,
        'upcoming_release': 15,
        'behind_scenes': 15,
        'quotes': 10,
        'anniversary': 10,
        'other': 5
      },
      blackout_periods: [], // Array of date ranges when posting is disabled
      updated_at: new Date().toISOString()
    },
    description: 'Automated posting schedule configuration'
  }
};

/**
 * Read configuration from file or return provided data
 */
function getConfigData(config) {
  if (config.file) {
    const filePath = path.join(configDir, config.file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(content);
    } else {
      console.warn(`⚠️  Configuration file not found: ${config.file}`);
      return null;
    }
  }
  return config.data;
}

/**
 * Generate wrangler commands for KV initialization
 */
function generateWranglerCommands() {
  const commands = [];
  
  console.log('🚀 Generating Wrangler KV initialization commands...\n');
  
  for (const [key, config] of Object.entries(kvConfigurations)) {
    const data = getConfigData(config);
    
    if (!data) {
      console.log(`⏭️  Skipping ${key} - no data available`);
      continue;
    }
    
    const jsonData = JSON.stringify(data);
    const command = `wrangler kv key put "${key}" '${jsonData}' --binding CONFIG_KV`;
    
    commands.push({
      key,
      command,
      description: config.description,
      dataSize: jsonData.length
    });
  }
  
  return commands;
}

/**
 * Generate a script file for easy execution
 */
function generateInitScript(commands) {
  const scriptPath = path.join(__dirname, 'setup-kv.sh');
  
  let script = '#!/bin/bash\n\n';
  script += '# KV Storage Initialization Script\n';
  script += '# Generated automatically - sets up default configurations\n\n';
  
  script += 'echo "🚀 Initializing KV storage with default configurations..."\n\n';
  
  for (const cmd of commands) {
    script += `# ${cmd.description} (${cmd.dataSize} bytes)\n`;
    script += `echo "📝 Setting up ${cmd.key}..."\n`;
    script += `${cmd.command}\n`;
    script += 'echo ""\n\n';
  }
  
  script += 'echo "✅ KV storage initialization complete!"\n';
  script += 'echo ""\n';
  script += 'echo "📊 Summary:"\n';
  script += `echo "   - ${commands.length} configuration keys uploaded"\n`;
  script += `echo "   - Total data size: ${commands.reduce((sum, cmd) => sum + cmd.dataSize, 0)} bytes"\n`;
  script += 'echo ""\n';
  script += 'echo "🎯 Next steps:"\n';
  script += 'echo "   1. Deploy your worker: wrangler deploy"\n';
  script += 'echo "   2. Set up secrets: wrangler secret put FACEBOOK_PAGE_ACCESS_TOKEN"\n';
  script += 'echo "   3. Set up secrets: wrangler secret put TMDB_API_KEY"\n';
  script += 'echo "   4. Initialize database: wrangler d1 execute movie-facts-db --file=schema.sql"\n';
  
  fs.writeFileSync(scriptPath, script, { mode: 0o755 });
  
  return scriptPath;
}

/**
 * Display manual commands
 */
function displayCommands(commands) {
  console.log('📋 Manual KV Setup Commands:');
  console.log('=' .repeat(50));
  
  for (const cmd of commands) {
    console.log(`\n# ${cmd.description}`);
    console.log(cmd.command);
  }
  
  console.log('\n' + '='.repeat(50));
  console.log(`📊 Total configurations: ${commands.length}`);
  console.log(`📦 Total data size: ${commands.reduce((sum, cmd) => sum + cmd.dataSize, 0)} bytes`);
}

/**
 * Main execution
 */
function main() {
  console.log('🎬 Daily Movie/TV Facts - KV Storage Initializer\n');
  
  try {
    const commands = generateWranglerCommands();
    
    if (commands.length === 0) {
      console.log('❌ No valid configurations found to upload');
      return;
    }
    
    // Generate shell script
    const scriptPath = generateInitScript(commands);
    console.log(`✅ Shell script generated: ${scriptPath}`);
    
    // Display manual commands
    console.log('\n');
    displayCommands(commands);
    
    console.log('\n🎯 Usage Options:');
    console.log('1. Run the generated script:');
    console.log(`   chmod +x ${scriptPath} && ${scriptPath}`);
    console.log('\n2. Or run commands manually (copy from above)');
    
    console.log('\n📝 Note: Make sure you have:');
    console.log('   - Wrangler CLI installed and authenticated');
    console.log('   - Created your KV namespaces in wrangler.toml');
    console.log('   - Deployed your worker first');
    
  } catch (error) {
    console.error('❌ Error generating KV initialization:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}