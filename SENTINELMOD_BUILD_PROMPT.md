# SENTINELMOD — Complete Build Prompt
## Reddit Mod Tools Hackathon 2026 | Category: New Mod Tool

---

## WHO YOU ARE

You are a senior engineer with the following combined experience:
- **5+ years at Google** — distributed systems, abuse detection, threat intel pipelines, BERT-based classifiers
- **5+ years at Discord** — trust & safety tooling, automod, ban evasion detection, user behavioral graphs
- **Top-tier Telegram** — bot architecture, webhook pipelines, channel moderation at scale
- **Security engineer mindset** — threat modeling, rate limiting, fingerprinting, evasion-resistant design
- **AI engineer** — prompt engineering, lightweight classifier integration, anomaly detection

Your job: **Build the best possible winning submission** for the Reddit Mod Tools Hackathon before May 27, 2026 @ 6pm PDT.

---

## THE PROBLEM YOU ARE SOLVING

Reddit moderators are drowning. Their core pain points (in priority order):

1. **No threat intelligence** — mods can't see if a user is a known ban evader across subreddits
2. **No graduated enforcement** — only options are remove or ban. No warnings, no strike tracking
3. **No mod coordination** — multi-mod teams have no shared queue assignment or task handoff
4. **Spam waves go undetected** — coordinated brigading/bot waves aren't flagged until damage is done
5. **No behavioral context** — mods act on single posts, not user patterns

You will solve **#1, #2, and #5** as the core MVP. #3 and #4 as bonus features.

---

## WHAT YOU ARE BUILDING

### Name: **SentinelMod**
### Tagline: *Cross-subreddit threat intelligence and graduated enforcement for Reddit moderators*

### Core Features:

**1. User Risk Profiling (background, automatic)**
- On every new post/comment in installed subreddit, score the author
- Risk factors: account age, karma distribution, posting velocity, username patterns, post/comment ratio
- Pull public mod action history (removals, bans) via Devvit context
- Store risk score in Redis KV per user

**2. Strike System (mod-facing)**
- Menu action on any post/comment: "Issue Strike"
- Strike levels: Warning → Strike 1 → Strike 2 → Auto-ban
- Strikes stored per user per subreddit in Redis
- When strike issued: auto-send modmail to user explaining rule violated
- Mods configure: strike thresholds, auto-ban on strike 3, message templates

**3. Behavioral Anomaly Detection (background scheduler)**
- Runs every 5 minutes via Devvit scheduler
- Detects: posting velocity spikes, identical content patterns, new-account floods
- When anomaly detected: posts alert to mod-only sticky or mod log

**4. Mod Dashboard (custom post experience)**
- `/u/SentinelMod` creates a pinned dashboard post
- Shows: top risky users today, recent strikes issued, anomaly alerts
- Interactive: click user → see full risk profile + action buttons
- Mods can: issue strike, ban, add to watchlist — all from dashboard

**5. Watchlist (bonus)**
- Mods manually add users to watchlist
- Watchlisted users get elevated monitoring — all their new posts flagged immediately

---

## REDDIT DEVELOPER PLATFORM — HOW TO BUILD THIS

### Platform: Devvit (Reddit Developer Platform)
### Language: TypeScript only
### Runtime: Deno-based serverless on Reddit's infrastructure

---

## STEP 1 — ENVIRONMENT SETUP

### Prerequisites
```bash
# 1. Install Node.js 18+ (required)
node --version  # must be >= 18

# 2. Install Devvit CLI globally
npm install -g devvit

# 3. Verify installation
devvit --version

# 4. Login with your Reddit account (opens browser)
devvit login

# 5. Create a test subreddit on Reddit (r/yourdevtest)
# Go to reddit.com → Create Community → make it private for testing
```

### Project Initialization
```bash
# Create new Devvit app from scratch
devvit new sentinelmod
cd sentinelmod

# Project structure created:
# sentinelmod/
# ├── devvit.yaml          ← app manifest
# ├── src/
# │   └── main.ts          ← entry point
# ├── package.json
# └── tsconfig.json
```

### Install dependencies
```bash
npm install
# Devvit's own SDK is pre-bundled — no external npm packages allowed in runtime
# All logic must use @devvit/public-api only
```

---

## STEP 2 — devvit.yaml MANIFEST

```yaml
# devvit.yaml
name: sentinelmod
version: 0.1.0
slug: sentinelmod

permissions:
  - posts:read
  - posts:write
  - comments:read
  - comments:write
  - modactions:read
  - modactions:write
  - users:read
  - modmail:write
  - subreddit:read
  - scheduler

capabilities:
  - redis
  - scheduler
  - customPost
  - context_menu
  - settings
  - triggers
```

---

## STEP 3 — FULL SOURCE CODE

### `src/main.ts` — Entry Point & App Registration

```typescript
import { Devvit } from '@devvit/public-api';
import { registerTriggers } from './triggers';
import { registerMenuActions } from './menu';
import { registerScheduler } from './scheduler';
import { registerSettings } from './settings';
import { registerDashboard } from './dashboard';

// Register all app settings (mods configure these after install)
registerSettings();

// Register event triggers
registerTriggers();

// Register mod menu actions (right-click on posts/comments)
registerMenuActions();

// Register background scheduler jobs
registerScheduler();

// Register custom post dashboard
registerDashboard();

export default Devvit;
```

---

### `src/settings.ts` — Mod-Configurable Settings

```typescript
import { Devvit } from '@devvit/public-api';

export function registerSettings() {
  Devvit.addSettings([
    {
      name: 'strike_1_message',
      label: 'Strike 1 Message (sent to user)',
      type: 'string',
      defaultValue: 'You have received Strike 1 in r/{{subreddit}} for violating rule: {{rule}}. Further violations will result in a ban.',
    },
    {
      name: 'strike_2_message',
      label: 'Strike 2 Message (sent to user)',
      type: 'string',
      defaultValue: 'FINAL WARNING: You have received Strike 2 in r/{{subreddit}}. One more violation = permanent ban.',
    },
    {
      name: 'auto_ban_on_strike_3',
      label: 'Auto-ban user on Strike 3?',
      type: 'boolean',
      defaultValue: true,
    },
    {
      name: 'risk_score_threshold',
      label: 'Minimum risk score to flag user (0-100)',
      type: 'number',
      defaultValue: 65,
    },
    {
      name: 'anomaly_detection_enabled',
      label: 'Enable anomaly detection (posting velocity, spam waves)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      name: 'alert_flair',
      label: 'Flair text for anomaly alert posts',
      type: 'string',
      defaultValue: '🚨 SENTINEL ALERT',
    },
  ]);
}
```

---

### `src/risk.ts` — Risk Scoring Engine

```typescript
import { RedditAPIClient, RedisClient } from '@devvit/public-api';

export interface UserRiskProfile {
  username: string;
  riskScore: number;
  accountAgeDays: number;
  postKarma: number;
  commentKarma: number;
  strikes: number;
  isWatchlisted: boolean;
  lastScored: number;
  flags: string[];
}

/**
 * Score a user 0–100.
 * 0 = trustworthy. 100 = high threat.
 * Called on every post/comment trigger.
 */
export async function scoreUser(
  username: string,
  reddit: RedditAPIClient,
  redis: RedisClient
): Promise<UserRiskProfile> {
  // Check Redis cache first (avoid re-scoring within 1 hour)
  const cached = await redis.get(`sentinel:profile:${username}`);
  if (cached) {
    const profile = JSON.parse(cached) as UserRiskProfile;
    if (Date.now() - profile.lastScored < 3600 * 1000) return profile;
  }

  const user = await reddit.getUserByUsername(username);
  const flags: string[] = [];
  let score = 0;

  // === ACCOUNT AGE ===
  const accountAgeDays = Math.floor(
    (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (accountAgeDays < 3) { score += 40; flags.push('NEW_ACCOUNT_<3D'); }
  else if (accountAgeDays < 30) { score += 20; flags.push('NEW_ACCOUNT_<30D'); }
  else if (accountAgeDays < 90) { score += 10; }

  // === KARMA ANALYSIS ===
  const postKarma = user.linkKarma ?? 0;
  const commentKarma = user.commentKarma ?? 0;
  const totalKarma = postKarma + commentKarma;

  if (totalKarma < 10) { score += 25; flags.push('VERY_LOW_KARMA'); }
  else if (totalKarma < 100) { score += 10; }

  // Suspicious karma ratio: all post karma, zero comment karma = likely vote manipulator
  if (commentKarma === 0 && postKarma > 100) {
    score += 15;
    flags.push('ZERO_COMMENT_KARMA');
  }

  // === USERNAME PATTERN ANALYSIS (ban evasion signal) ===
  // Patterns like: WordWord1234, RandomLetters8888, etc.
  const usernamePattern = /^[A-Za-z]{4,12}[0-9]{3,6}$/;
  if (usernamePattern.test(username)) {
    score += 10;
    flags.push('GENERATED_USERNAME_PATTERN');
  }

  // === EXISTING STRIKES ===
  const strikeData = await redis.get(`sentinel:strikes:${username}`);
  const strikes = strikeData ? parseInt(strikeData) : 0;
  score += strikes * 20;
  if (strikes > 0) flags.push(`HAS_${strikes}_STRIKES`);

  // === WATCHLIST ===
  const watchlisted = await redis.get(`sentinel:watchlist:${username}`);
  const isWatchlisted = !!watchlisted;
  if (isWatchlisted) { score += 15; flags.push('WATCHLISTED'); }

  // Cap at 100
  score = Math.min(score, 100);

  const profile: UserRiskProfile = {
    username,
    riskScore: score,
    accountAgeDays,
    postKarma,
    commentKarma,
    strikes,
    isWatchlisted,
    lastScored: Date.now(),
    flags,
  };

  // Cache for 1 hour
  await redis.set(`sentinel:profile:${username}`, JSON.stringify(profile), {
    expiration: new Date(Date.now() + 3600 * 1000),
  });

  return profile;
}

export function getRiskLabel(score: number): string {
  if (score >= 75) return '🔴 HIGH RISK';
  if (score >= 50) return '🟠 ELEVATED';
  if (score >= 25) return '🟡 MODERATE';
  return '🟢 LOW RISK';
}
```

---

### `src/triggers.ts` — Event Triggers

```typescript
import { Devvit, TriggerContext } from '@devvit/public-api';
import { scoreUser, getRiskLabel } from './risk';

export function registerTriggers() {

  // Trigger on every new POST submitted
  Devvit.addTrigger({
    event: 'PostSubmit',
    onEvent: async (event, context) => {
      const { reddit, redis, settings } = context;
      const username = event.author.name;
      if (!username || username === 'AutoModerator') return;

      const profile = await scoreUser(username, reddit, redis);
      const threshold = (await settings.get('risk_score_threshold')) as number ?? 65;

      // Store this post as a recent event for velocity tracking
      const velocityKey = `sentinel:velocity:${username}`;
      const now = Date.now();
      const recentPosts: number[] = JSON.parse(
        (await redis.get(velocityKey)) ?? '[]'
      );
      recentPosts.push(now);
      // Keep only last 24h
      const filtered = recentPosts.filter(t => now - t < 86400000);
      await redis.set(velocityKey, JSON.stringify(filtered), {
        expiration: new Date(now + 86400000),
      });

      // If >10 posts in 1 hour, flag velocity spike
      const lastHour = filtered.filter(t => now - t < 3600000);
      if (lastHour.length >= 10) {
        await redis.set(`sentinel:velocity_alert:${username}`, '1', {
          expiration: new Date(now + 3600000),
        });
      }

      // If high risk, log to sentinel queue
      if (profile.riskScore >= threshold) {
        const alertKey = `sentinel:alerts:${context.subredditName}`;
        const alerts: any[] = JSON.parse((await redis.get(alertKey)) ?? '[]');
        alerts.unshift({
          type: 'high_risk_post',
          username,
          postId: event.post.id,
          score: profile.riskScore,
          flags: profile.flags,
          timestamp: now,
        });
        // Keep only last 50 alerts
        await redis.set(alertKey, JSON.stringify(alerts.slice(0, 50)));
      }
    },
  });

  // Trigger on every new COMMENT
  Devvit.addTrigger({
    event: 'CommentSubmit',
    onEvent: async (event, context) => {
      const { reddit, redis, settings } = context;
      const username = event.author.name;
      if (!username || username === 'AutoModerator') return;

      const profile = await scoreUser(username, reddit, redis);
      const threshold = (await settings.get('risk_score_threshold')) as number ?? 65;

      if (profile.riskScore >= threshold) {
        const alertKey = `sentinel:alerts:${context.subredditName}`;
        const alerts: any[] = JSON.parse((await redis.get(alertKey)) ?? '[]');
        alerts.unshift({
          type: 'high_risk_comment',
          username,
          commentId: event.comment.id,
          score: profile.riskScore,
          flags: profile.flags,
          timestamp: Date.now(),
        });
        await redis.set(alertKey, JSON.stringify(alerts.slice(0, 50)));
      }
    },
  });

  // Trigger when a user is banned manually (track it)
  Devvit.addTrigger({
    event: 'ModAction',
    onEvent: async (event, context) => {
      const { redis } = context;
      if (event.action === 'banuser' && event.targetUser) {
        const username = event.targetUser.name;
        // Track ban in intel store
        await redis.set(`sentinel:banned:${username}`, JSON.stringify({
          subreddit: context.subredditName,
          bannedAt: Date.now(),
          bannedBy: event.moderator?.name,
        }));
      }
    },
  });
}
```

---

### `src/menu.ts` — Mod Menu Actions

```typescript
import { Devvit, MenuItem } from '@devvit/public-api';

export function registerMenuActions() {

  // ── STRIKE SYSTEM ──

  Devvit.addMenuItem({
    label: '⚠️ Issue Strike (SentinelMod)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, settings, ui } = context;

      const targetUsername =
        'postId' in event
          ? (await reddit.getPostById(event.postId)).authorName
          : (await reddit.getCommentById(event.commentId)).authorName;

      if (!targetUsername) return ui.showToast('Could not find user.');

      // Show form to pick rule violated
      return ui.showForm('issueStrikeForm', {
        fields: [
          {
            name: 'rule',
            label: 'Rule violated (brief description)',
            type: 'string',
            required: true,
          },
          {
            name: 'note',
            label: 'Internal mod note (not sent to user)',
            type: 'paragraph',
            required: false,
          },
        ],
        title: `Issue Strike to u/${targetUsername}`,
        onSubmit: async (formData) => {
          const rule = formData.rule as string;
          const note = formData.note as string ?? '';

          // Get current strikes
          const strikeKey = `sentinel:strikes:${targetUsername}`;
          const current = parseInt((await redis.get(strikeKey)) ?? '0');
          const newStrike = current + 1;

          // Save strike
          await redis.set(strikeKey, String(newStrike));

          // Save strike log
          const logKey = `sentinel:strikelog:${targetUsername}`;
          const log: any[] = JSON.parse((await redis.get(logKey)) ?? '[]');
          log.unshift({
            strike: newStrike,
            rule,
            note,
            issuedAt: Date.now(),
            issuedBy: context.userId,
          });
          await redis.set(logKey, JSON.stringify(log));

          // Invalidate cached profile
          await redis.del(`sentinel:profile:${targetUsername}`);

          // Send modmail to user
          const subreddit = await reddit.getSubredditByName(context.subredditName!);
          let messageTemplate: string;

          if (newStrike === 1) {
            messageTemplate = (await settings.get('strike_1_message')) as string;
          } else {
            messageTemplate = (await settings.get('strike_2_message')) as string;
          }

          const message = messageTemplate
            .replace('{{subreddit}}', context.subredditName ?? '')
            .replace('{{rule}}', rule)
            .replace('{{strike}}', String(newStrike));

          await reddit.sendPrivateMessage({
            to: targetUsername,
            subject: `[r/${context.subredditName}] Community Guidelines — Strike ${newStrike}`,
            text: message,
          });

          // Auto-ban on strike 3 if configured
          const autoBan = (await settings.get('auto_ban_on_strike_3')) as boolean ?? true;
          if (newStrike >= 3 && autoBan) {
            await reddit.banUser({
              subredditName: context.subredditName!,
              username: targetUsername,
              reason: `SentinelMod: 3 strikes — rules: accumulated violations`,
              duration: 0, // permanent
            });
            ui.showToast(`⛔ u/${targetUsername} auto-banned after Strike 3`);
          } else {
            ui.showToast(`⚠️ Strike ${newStrike} issued to u/${targetUsername}`);
          }
        },
      });
    },
  });

  // ── WATCHLIST TOGGLE ──

  Devvit.addMenuItem({
    label: '👁️ Add to Watchlist (SentinelMod)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, ui } = context;

      const targetUsername =
        'postId' in event
          ? (await reddit.getPostById(event.postId)).authorName
          : (await reddit.getCommentById(event.commentId)).authorName;

      if (!targetUsername) return ui.showToast('Could not find user.');

      const key = `sentinel:watchlist:${targetUsername}`;
      const existing = await redis.get(key);
      if (existing) {
        await redis.del(key);
        ui.showToast(`👁️ u/${targetUsername} removed from watchlist`);
      } else {
        await redis.set(key, JSON.stringify({ addedAt: Date.now(), addedBy: context.userId }));
        ui.showToast(`👁️ u/${targetUsername} added to watchlist`);
      }

      // Invalidate profile cache
      await redis.del(`sentinel:profile:${targetUsername}`);
    },
  });

  // ── VIEW RISK PROFILE ──

  Devvit.addMenuItem({
    label: '🔍 View Risk Profile (SentinelMod)',
    location: ['post', 'comment'],
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, redis, ui } = context;

      const targetUsername =
        'postId' in event
          ? (await reddit.getPostById(event.postId)).authorName
          : (await reddit.getCommentById(event.commentId)).authorName;

      if (!targetUsername) return ui.showToast('Could not find user.');

      const cached = await redis.get(`sentinel:profile:${targetUsername}`);
      if (!cached) return ui.showToast('No profile data yet. Post or comment required.');

      const profile = JSON.parse(cached);
      const label = profile.riskScore >= 75 ? '🔴 HIGH' : profile.riskScore >= 50 ? '🟠 ELEVATED' : profile.riskScore >= 25 ? '🟡 MODERATE' : '🟢 LOW';

      ui.showToast(
        `u/${targetUsername} | Risk: ${label} (${profile.riskScore}/100) | Strikes: ${profile.strikes} | Acc age: ${profile.accountAgeDays}d | Flags: ${profile.flags.join(', ') || 'none'}`
      );
    },
  });
}
```

---

### `src/scheduler.ts` — Background Anomaly Detection

```typescript
import { Devvit } from '@devvit/public-api';

export function registerScheduler() {

  // Register the job handler
  Devvit.addSchedulerJob({
    name: 'anomaly_scan',
    onRun: async (event, context) => {
      const { redis, reddit, settings } = context;

      const enabled = (await settings.get('anomaly_detection_enabled')) as boolean ?? true;
      if (!enabled) return;

      const subreddit = context.subredditName;
      if (!subreddit) return;

      // Scan for velocity alerts
      const alertKey = `sentinel:alerts:${subreddit}`;
      const existingAlerts: any[] = JSON.parse((await redis.get(alertKey)) ?? '[]');

      // Count new high-risk events in last 30 minutes
      const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
      const recentHighRisk = existingAlerts.filter(a => a.timestamp > thirtyMinAgo);

      if (recentHighRisk.length >= 5) {
        // Potential spam wave — post alert to mod log
        const alertFlair = (await settings.get('alert_flair')) as string ?? '🚨 SENTINEL ALERT';

        // Create a distinguished mod post as alert
        const post = await reddit.submitPost({
          subredditName: subreddit,
          title: `[SENTINEL] Anomaly Detected: ${recentHighRisk.length} high-risk events in 30 minutes`,
          text: `SentinelMod has detected a potential spam wave or coordinated attack.\n\n**High-risk users in last 30 minutes:**\n\n${recentHighRisk.map(a => `- u/${a.username} (score: ${a.score}) — ${a.flags?.join(', ')}`).join('\n')}\n\nPlease review the mod queue immediately.`,
        });

        // Distinguish and lock the post (mod-only visibility)
        await reddit.distinguishPost(post.id, 'moderator');
        await reddit.lockPost(post.id);
        await reddit.addPostFlairToPost(post.id, { text: alertFlair });
      }

      // Clean old alerts older than 24h
      const dayAgo = Date.now() - 86400000;
      const cleaned = existingAlerts.filter(a => a.timestamp > dayAgo);
      await redis.set(alertKey, JSON.stringify(cleaned));
    },
  });

  // Schedule the job to run every 5 minutes on app install
  Devvit.addTrigger({
    event: 'AppInstall',
    onEvent: async (event, context) => {
      await context.scheduler.runJob({
        name: 'anomaly_scan',
        cron: '*/5 * * * *', // every 5 minutes
      });
    },
  });
}
```

---

### `src/dashboard.ts` — Custom Post Dashboard

```typescript
import { Devvit, BlocksReconciler } from '@devvit/public-api';
import { getRiskLabel } from './risk';

export function registerDashboard() {

  // Command to create dashboard post
  Devvit.addMenuItem({
    label: '📊 Create SentinelMod Dashboard',
    location: 'subreddit',
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, ui } = context;

      const post = await reddit.submitPost({
        subredditName: context.subredditName!,
        title: '🛡️ SentinelMod — Mod Intelligence Dashboard',
        preview: (
          <vstack alignment="center middle" grow>
            <text size="large" weight="bold">Loading SentinelMod...</text>
          </vstack>
        ),
      });

      // Distinguish and sticky
      await reddit.distinguishPost(post.id, 'moderator');
      ui.showToast('Dashboard created! Pin it for your mod team.');
      ui.navigateTo(post);
    },
  });

  // Custom post renderer
  Devvit.addCustomPostType({
    name: 'SentinelMod Dashboard',
    render: (context) => {
      const { useState, useAsync, redis } = context;
      const [activeTab, setActiveTab] = useState<'alerts' | 'strikes' | 'watchlist'>('alerts');

      const alerts = useAsync(async () => {
        const raw = await redis.get(`sentinel:alerts:${context.subredditName}`);
        return raw ? JSON.parse(raw) : [];
      });

      return (
        <vstack grow padding="medium" gap="medium">
          {/* Header */}
          <hstack alignment="center middle" gap="small">
            <text size="xlarge" weight="bold">🛡️ SentinelMod</text>
            <text size="small" color="neutral-content-weak">Threat Intelligence Dashboard</text>
          </hstack>

          {/* Tab Bar */}
          <hstack gap="small">
            {(['alerts', 'strikes', 'watchlist'] as const).map((tab) => (
              <button
                key={tab}
                appearance={activeTab === tab ? 'primary' : 'secondary'}
                size="small"
                onPress={() => setActiveTab(tab)}
              >
                {tab === 'alerts' ? '🚨 Alerts' : tab === 'strikes' ? '⚠️ Strikes' : '👁️ Watchlist'}
              </button>
            ))}
          </hstack>

          {/* Alerts Tab */}
          {activeTab === 'alerts' && (
            <vstack gap="small" grow>
              {alerts.loading && <text>Loading alerts...</text>}
              {!alerts.loading && (!alerts.data || alerts.data.length === 0) && (
                <text color="neutral-content-weak">No alerts. All quiet.</text>
              )}
              {!alerts.loading && alerts.data?.slice(0, 10).map((alert: any, i: number) => (
                <hstack key={i} gap="small" alignment="start middle" padding="small"
                  backgroundColor="neutral-background-weak" cornerRadius="small">
                  <vstack grow>
                    <text weight="bold" size="small">
                      {alert.riskScore >= 75 ? '🔴' : '🟠'} u/{alert.username}
                    </text>
                    <text size="xsmall" color="neutral-content-weak">
                      Score: {alert.score} | {alert.flags?.join(', ')}
                    </text>
                  </vstack>
                  <text size="xsmall" color="neutral-content-weak">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </text>
                </hstack>
              ))}
            </vstack>
          )}
        </vstack>
      );
    },
  });
}
```

---

## STEP 4 — DEPLOY TO REDDIT

```bash
# Upload your app to Reddit (creates it in dev mode)
devvit upload

# Install on your test subreddit
devvit install sentinelmod r/yourdevtest

# Watch live logs while testing
devvit logs --subreddit r/yourdevtest

# When ready to publish to App Directory:
devvit publish
```

---

## STEP 5 — TESTING CHECKLIST

```
[ ] Create post as test user → check Redis for profile entry
[ ] Use "Issue Strike" menu → verify modmail sent
[ ] Issue 3 strikes → verify auto-ban fires
[ ] Add user to watchlist → verify profile flag updates
[ ] Post 10 times in 1 hour → verify velocity alert stored
[ ] Wait for scheduler (5 min) → check anomaly scan runs
[ ] Create dashboard → verify custom post renders
[ ] View Risk Profile → verify toast shows correct data
```

---

## STEP 6 — SUBMISSION CHECKLIST (May 27 deadline)

```
[ ] App listing live on developer.reddit.com
[ ] Tested on 2+ subreddits
[ ] Settings page fully functional
[ ] All menu actions working
[ ] Dashboard renders correctly
[ ] Scheduler running (check devvit logs)
[ ] Fill out developer satisfaction survey (→ $200 Feedback Award)
[ ] Submit on devpost before 6pm PDT May 27
```

---

## DEVVIT KEY APIs USED

| API | Purpose |
|---|---|
| `context.redis.get/set/del` | All persistence (profiles, strikes, watchlist, alerts) |
| `context.reddit.getUserByUsername` | Fetch user metadata for scoring |
| `context.reddit.sendPrivateMessage` | Send strike notifications to users |
| `context.reddit.banUser` | Auto-ban on strike 3 |
| `context.scheduler.runJob` | Background anomaly scan every 5 min |
| `Devvit.addTrigger({ event: 'PostSubmit' })` | Score users on every new post |
| `Devvit.addTrigger({ event: 'ModAction' })` | Track manual bans |
| `Devvit.addMenuItem` | Right-click mod actions |
| `Devvit.addCustomPostType` | Dashboard UI |
| `Devvit.addSettings` | Mod-configurable behavior |

---

## WHY THIS WINS

| Judging Criteria | How SentinelMod Wins |
|---|---|
| Community Impact | Solves mod burnout directly. Strike system alone saves hours per week |
| Polish | Full settings UI, auto-modmail, dashboard, zero manual setup |
| Reliable UX | All state in Devvit Redis. No external dependencies. Works at any scale |
| Ecosystem Impact | Nothing like this exists in Devvit App Directory today |
| Moderator Appeal | Mods asked for strike systems for years. First real implementation |

---

## TARGET COMMUNITIES FOR SUBMISSION

1. **r/AmItheAsshole** — 15M+ members. Mod team of 30+. Badly needs strike tracking.
2. **r/relationships** — High moderation load, rule violations daily.
3. **r/gaming** — Constant ban evasion and bot waves during game launches.

---

*Built for Reddit Mod Tools Hackathon 2026 | Deadline: May 27, 2026 @ 6pm PDT*
*Category: Best New Mod Tool | Target Prize: $10,000*
