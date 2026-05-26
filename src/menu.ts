import { Devvit } from '@devvit/public-api';
import { scoreUser, getRiskLabel } from './risk.js';

/**
 * Register context menu actions for AUTOTRAIN
 * These appear when mods right-click on posts/comments
 */
export function registerMenuActions(): void {

  // ═══════════════════════════════════════════════════════════
  // MENU ACTION: Issue Strike
  // ═══════════════════════════════════════════════════════════
  Devvit.addMenuItem({
    label: '⚠️ Issue Strike (AUTOTRAIN)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, settings, ui } = context;

      try {
        // Get target username
        let targetUsername: string | undefined;
        
        if ('postId' in event && event.postId) {
          const post = await reddit.getPostById(event.postId);
          targetUsername = post.authorName;
        } else if ('commentId' in event && event.commentId) {
          const comment = await reddit.getCommentById(event.commentId);
          targetUsername = comment.authorName;
        }

        if (!targetUsername || targetUsername === '[deleted]') {
          ui.showToast('❌ Could not find user');
          return;
        }

        // Show form to select rule violated
        ui.showForm({
          title: `Issue Strike to u/${targetUsername}`,
          fields: [
            {
              name: 'rule',
              label: 'Rule violated',
              type: 'string',
              required: true,
              helpText: 'Brief description of the rule violated',
            },
            {
              name: 'note',
              label: 'Internal mod note (optional)',
              type: 'paragraph',
              required: false,
              helpText: 'This note is only visible to moderators',
            },
          ],
          acceptLabel: 'Issue Strike',
          cancelLabel: 'Cancel',
        }, async (formData) => {
          const rule = formData.rule as string;
          const note = (formData.note as string) ?? '';

          // Get current strike count
          const strikeKey = `autotrain:strikes:${targetUsername}`;
          const currentStrikesRaw = await redis.get(strikeKey);
          const currentStrikes = currentStrikesRaw ? parseInt(currentStrikesRaw) : 0;
          const newStrikeCount = currentStrikes + 1;

          // Save new strike count
          await redis.set(strikeKey, String(newStrikeCount));

          // Log strike details
          const logKey = `autotrain:strikelog:${targetUsername}`;
          const logRaw = await redis.get(logKey);
          const log: any[] = logRaw ? JSON.parse(logRaw) : [];
          
          log.unshift({
            strike: newStrikeCount,
            rule,
            note,
            issuedAt: Date.now(),
            issuedBy: context.userId,
            subreddit: context.subredditName,
          });
          
          await redis.set(logKey, JSON.stringify(log));

          // Invalidate cached risk profile
          await redis.del(`autotrain:profile:${targetUsername}`);

          // Get appropriate message template
          let messageTemplate: string;
          if (newStrikeCount === 1) {
            messageTemplate = (await settings.get('strike_1_message')) as string;
          } else if (newStrikeCount === 2) {
            messageTemplate = (await settings.get('strike_2_message')) as string;
          } else {
            messageTemplate = (await settings.get('strike_3_message')) as string;
          }

          // Replace placeholders
          const message = messageTemplate
            .replace(/\{\{subreddit\}\}/g, context.subredditName ?? '')
            .replace(/\{\{rule\}\}/g, rule)
            .replace(/\{\{strike\}\}/g, String(newStrikeCount));

          // Send modmail to user
          try {
            await reddit.sendPrivateMessage({
              to: targetUsername,
              subject: `[r/${context.subredditName}] Community Guidelines Notice - Strike ${newStrikeCount}`,
              text: message,
            });
          } catch (error) {
            console.error(`AUTOTRAIN: Error sending modmail to ${targetUsername}:`, error);
          }

          // Check if auto-ban should trigger
          const autoBan = (await settings.get('auto_ban_on_strike_3')) as boolean ?? true;
          
          if (newStrikeCount >= 3 && autoBan) {
            const banDuration = (await settings.get('ban_duration_days')) as number ?? 0;
            
            try {
              await reddit.banUser({
                subredditName: context.subredditName!,
                username: targetUsername,
                reason: `AUTOTRAIN: 3 strikes - accumulated rule violations`,
                duration: banDuration,
                note: `Strike 3: ${rule}`,
              });
              
              // Track ban in Redis
              await redis.set(`autotrain:banned:${targetUsername}`, JSON.stringify({
                subreddit: context.subredditName,
                bannedAt: Date.now(),
                bannedBy: context.userId,
                reason: 'auto_ban_strike_3',
                strikes: 3,
              }));
              
              ui.showToast(`⛔ u/${targetUsername} auto-banned after Strike 3`);
            } catch (error) {
              console.error(`AUTOTRAIN: Error banning ${targetUsername}:`, error);
              ui.showToast(`⚠️ Strike ${newStrikeCount} issued, but ban failed`);
            }
          } else {
            ui.showToast(`⚠️ Strike ${newStrikeCount} issued to u/${targetUsername}`);
          }
        });
      } catch (error) {
        console.error('AUTOTRAIN: Error in Issue Strike action:', error);
        ui.showToast('❌ Error issuing strike');
      }
    },
  });

  // ═══════════════════════════════════════════════════════════
  // MENU ACTION: Toggle Watchlist
  // ═══════════════════════════════════════════════════════════
  Devvit.addMenuItem({
    label: '👁️ Watchlist (AUTOTRAIN)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, ui } = context;

      try {
        // Get target username
        let targetUsername: string | undefined;
        
        if ('postId' in event && event.postId) {
          const post = await reddit.getPostById(event.postId);
          targetUsername = post.authorName;
        } else if ('commentId' in event && event.commentId) {
          const comment = await reddit.getCommentById(event.commentId);
          targetUsername = comment.authorName;
        }

        if (!targetUsername || targetUsername === '[deleted]') {
          ui.showToast('❌ Could not find user');
          return;
        }

        // Toggle watchlist status
        const watchlistKey = `autotrain:watchlist:${targetUsername}`;
        const existing = await redis.get(watchlistKey);
        
        if (existing) {
          // Remove from watchlist
          await redis.del(watchlistKey);
          ui.showToast(`👁️ u/${targetUsername} removed from watchlist`);
        } else {
          // Add to watchlist
          await redis.set(watchlistKey, JSON.stringify({
            addedAt: Date.now(),
            addedBy: context.userId,
            subreddit: context.subredditName,
          }));
          ui.showToast(`👁️ u/${targetUsername} added to watchlist`);
        }

        // Invalidate cached profile
        await redis.del(`autotrain:profile:${targetUsername}`);
      } catch (error) {
        console.error('AUTOTRAIN: Error in Watchlist action:', error);
        ui.showToast('❌ Error updating watchlist');
      }
    },
  });

  // ═══════════════════════════════════════════════════════════
  // MENU ACTION: View Risk Profile
  // ═══════════════════════════════════════════════════════════
  Devvit.addMenuItem({
    label: '🔍 Risk Profile (AUTOTRAIN)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, ui } = context;

      try {
        // Get target username
        let targetUsername: string | undefined;
        
        if ('postId' in event && event.postId) {
          const post = await reddit.getPostById(event.postId);
          targetUsername = post.authorName;
        } else if ('commentId' in event && event.commentId) {
          const comment = await reddit.getCommentById(event.commentId);
          targetUsername = comment.authorName;
        }

        if (!targetUsername || targetUsername === '[deleted]') {
          ui.showToast('❌ Could not find user');
          return;
        }

        // Try to get cached profile first
        const profileKey = `autotrain:profile:${targetUsername}`;
        const cachedProfile = await redis.get(profileKey);
        
        if (!cachedProfile) {
          // No profile yet - score the user now
          const profile = await scoreUser(targetUsername, reddit, redis);
          const label = getRiskLabel(profile.riskScore);
          
          ui.showToast({
            text: `u/${targetUsername}\n${label} (${profile.riskScore}/100)\nStrikes: ${profile.strikes} | Age: ${profile.accountAgeDays}d\nFlags: ${profile.flags.join(', ') || 'none'}`,
            appearance: 'neutral',
          });
        } else {
          const profile = JSON.parse(cachedProfile);
          const label = getRiskLabel(profile.riskScore);
          
          ui.showToast({
            text: `u/${targetUsername}\n${label} (${profile.riskScore}/100)\nStrikes: ${profile.strikes} | Age: ${profile.accountAgeDays}d\nFlags: ${profile.flags.join(', ') || 'none'}`,
            appearance: 'neutral',
          });
        }
      } catch (error) {
        console.error('AUTOTRAIN: Error in Risk Profile action:', error);
        ui.showToast('❌ Error loading risk profile');
      }
    },
  });

  // ═══════════════════════════════════════════════════════════
  // MENU ACTION: Clear Strikes (mod utility)
  // ═══════════════════════════════════════════════════════════
  Devvit.addMenuItem({
    label: '🔄 Clear Strikes (AUTOTRAIN)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, ui } = context;

      try {
        // Get target username
        let targetUsername: string | undefined;
        
        if ('postId' in event && event.postId) {
          const post = await reddit.getPostById(event.postId);
          targetUsername = post.authorName;
        } else if ('commentId' in event && event.commentId) {
          const comment = await reddit.getCommentById(event.commentId);
          targetUsername = comment.authorName;
        }

        if (!targetUsername || targetUsername === '[deleted]') {
          ui.showToast('❌ Could not find user');
          return;
        }

        // Clear strikes
        await redis.del(`autotrain:strikes:${targetUsername}`);
        await redis.del(`autotrain:strikelog:${targetUsername}`);
        await redis.del(`autotrain:profile:${targetUsername}`);
        
        ui.showToast(`🔄 All strikes cleared for u/${targetUsername}`);
      } catch (error) {
        console.error('AUTOTRAIN: Error in Clear Strikes action:', error);
        ui.showToast('❌ Error clearing strikes');
      }
    },
  });
}
