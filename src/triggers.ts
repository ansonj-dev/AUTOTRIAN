import { Devvit, TriggerContext } from '@devvit/public-api';
import { scoreUser } from './risk.js';

/**
 * Register event triggers for AUTOTRAIN
 * These fire automatically when events occur in the subreddit
 */
export function registerTriggers(): void {

  // ═══════════════════════════════════════════════════════════
  // TRIGGER: New Post Submitted
  // ═══════════════════════════════════════════════════════════
  Devvit.addTrigger({
    event: 'PostSubmit',
    onEvent: async (event, context) => {
      const { reddit, redis, settings } = context;
      
      // Skip AutoModerator and deleted users
      const username = event.author?.name;
      if (!username || username === '[deleted]' || username === 'AutoModerator') {
        return;
      }

      try {
        // Score the user
        const profile = await scoreUser(username, reddit, redis);
        const threshold = (await settings.get('risk_score_threshold')) as number ?? 65;
        const velocityThreshold = (await settings.get('velocity_threshold')) as number ?? 10;

        // Track posting velocity for anomaly detection
        const velocityKey = `autotrain:velocity:${username}`;
        const now = Date.now();
        
        const recentPostsRaw = await redis.get(velocityKey);
        const recentPosts: number[] = recentPostsRaw ? JSON.parse(recentPostsRaw) : [];
        
        recentPosts.push(now);
        
        // Keep only posts from last 24 hours
        const oneDayAgo = now - 86400000;
        const filtered = recentPosts.filter(t => t > oneDayAgo);
        
        await redis.set(velocityKey, JSON.stringify(filtered), {
          expiration: new Date(now + 86400000),
        });

        // Check for velocity spike (too many posts in 1 hour)
        const oneHourAgo = now - 3600000;
        const lastHourPosts = filtered.filter(t => t > oneHourAgo);
        
        if (lastHourPosts.length >= velocityThreshold) {
          await redis.set(`autotrain:velocity_alert:${username}`, '1', {
            expiration: new Date(now + 3600000),
          });
        }

        // If high risk, add to alerts queue
        if (profile.riskScore >= threshold) {
          const alertKey = `autotrain:alerts:${context.subredditName}`;
          const alertsRaw = await redis.get(alertKey);
          const alerts: any[] = alertsRaw ? JSON.parse(alertsRaw) : [];
          
          alerts.unshift({
            type: 'high_risk_post',
            username,
            postId: event.post?.id,
            postTitle: event.post?.title,
            score: profile.riskScore,
            flags: profile.flags,
            timestamp: now,
          });
          
          // Keep only last 50 alerts
          await redis.set(alertKey, JSON.stringify(alerts.slice(0, 50)));
        }
      } catch (error) {
        console.error(`AUTOTRAIN: Error processing PostSubmit for ${username}:`, error);
      }
    },
  });

  // ═══════════════════════════════════════════════════════════
  // TRIGGER: New Comment Submitted
  // ═══════════════════════════════════════════════════════════
  Devvit.addTrigger({
    event: 'CommentSubmit',
    onEvent: async (event, context) => {
      const { reddit, redis, settings } = context;
      
      const username = event.author?.name;
      if (!username || username === '[deleted]' || username === 'AutoModerator') {
        return;
      }

      try {
        // Score the user
        const profile = await scoreUser(username, reddit, redis);
        const threshold = (await settings.get('risk_score_threshold')) as number ?? 65;

        // If high risk, add to alerts queue
        if (profile.riskScore >= threshold) {
          const alertKey = `autotrain:alerts:${context.subredditName}`;
          const alertsRaw = await redis.get(alertKey);
          const alerts: any[] = alertsRaw ? JSON.parse(alertsRaw) : [];
          
          alerts.unshift({
            type: 'high_risk_comment',
            username,
            commentId: event.comment?.id,
            score: profile.riskScore,
            flags: profile.flags,
            timestamp: Date.now(),
          });
          
          // Keep only last 50 alerts
          await redis.set(alertKey, JSON.stringify(alerts.slice(0, 50)));
        }
      } catch (error) {
        console.error(`AUTOTRAIN: Error processing CommentSubmit for ${username}:`, error);
      }
    },
  });

  // ═══════════════════════════════════════════════════════════
  // TRIGGER: Moderator Action (track bans)
  // ═══════════════════════════════════════════════════════════
  Devvit.addTrigger({
    event: 'ModAction',
    onEvent: async (event, context) => {
      const { redis } = context;
      
      // Track when users are banned manually
      if (event.action === 'banuser' && event.targetUser) {
        const username = event.targetUser.name;
        
        try {
          await redis.set(`autotrain:banned:${username}`, JSON.stringify({
            subreddit: context.subredditName,
            bannedAt: Date.now(),
            bannedBy: event.moderator?.name,
            reason: 'manual_ban',
          }));
          
          // Invalidate cached profile
          await redis.del(`autotrain:profile:${username}`);
        } catch (error) {
          console.error(`AUTOTRAIN: Error tracking ban for ${username}:`, error);
        }
      }
    },
  });

  // ═══════════════════════════════════════════════════════════
  // TRIGGER: App Install (initialize scheduler)
  // ═══════════════════════════════════════════════════════════
  Devvit.addTrigger({
    event: 'AppInstall',
    onEvent: async (event, context) => {
      try {
        // Schedule anomaly detection job to run every 5 minutes
        await context.scheduler.runJob({
          name: 'anomaly_scan',
          cron: '*/5 * * * *', // Every 5 minutes
        });
        
        console.log('AUTOTRAIN: Anomaly detection scheduler initialized');
      } catch (error) {
        console.error('AUTOTRAIN: Error initializing scheduler:', error);
      }
    },
  });
}
