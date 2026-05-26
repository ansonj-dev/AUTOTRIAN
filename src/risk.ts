import { RedditAPIClient, RedisClient, User } from '@devvit/public-api';

/**
 * User risk profile structure
 */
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
 * Score a user from 0-100 based on multiple risk factors
 * 0 = trustworthy, 100 = high threat
 * 
 * Risk factors:
 * - Account age (newer = higher risk)
 * - Karma distribution (low karma = higher risk)
 * - Username patterns (generated names = higher risk)
 * - Existing strikes
 * - Watchlist status
 * 
 * Results are cached in Redis for 1 hour to avoid redundant API calls
 */
export async function scoreUser(
  username: string,
  reddit: RedditAPIClient,
  redis: RedisClient
): Promise<UserRiskProfile> {
  // Check Redis cache first (avoid re-scoring within 1 hour)
  const cacheKey = `autotrain:profile:${username}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    const profile = JSON.parse(cached) as UserRiskProfile;
    const cacheAge = Date.now() - profile.lastScored;
    
    // Return cached profile if less than 1 hour old
    if (cacheAge < 3600 * 1000) {
      return profile;
    }
  }

  // Fetch user data from Reddit API
  let user: User;
  try {
    user = await reddit.getUserByUsername(username);
  } catch (error) {
    // User not found or API error - return minimal profile
    return {
      username,
      riskScore: 50,
      accountAgeDays: 0,
      postKarma: 0,
      commentKarma: 0,
      strikes: 0,
      isWatchlisted: false,
      lastScored: Date.now(),
      flags: ['USER_NOT_FOUND'],
    };
  }

  const flags: string[] = [];
  let score = 0;

  // === ACCOUNT AGE ANALYSIS ===
  const accountAgeDays = Math.floor(
    (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  if (accountAgeDays < 3) {
    score += 40;
    flags.push('NEW_ACCOUNT_<3D');
  } else if (accountAgeDays < 7) {
    score += 30;
    flags.push('NEW_ACCOUNT_<7D');
  } else if (accountAgeDays < 30) {
    score += 20;
    flags.push('NEW_ACCOUNT_<30D');
  } else if (accountAgeDays < 90) {
    score += 10;
    flags.push('ACCOUNT_<90D');
  }

  // === KARMA ANALYSIS ===
  const postKarma = user.linkKarma ?? 0;
  const commentKarma = user.commentKarma ?? 0;
  const totalKarma = postKarma + commentKarma;

  if (totalKarma < 10) {
    score += 25;
    flags.push('VERY_LOW_KARMA');
  } else if (totalKarma < 50) {
    score += 15;
    flags.push('LOW_KARMA');
  } else if (totalKarma < 100) {
    score += 10;
    flags.push('MODERATE_KARMA');
  }

  // Negative karma is a strong signal
  if (totalKarma < 0) {
    score += 30;
    flags.push('NEGATIVE_KARMA');
  }

  // Suspicious karma ratio: all post karma, zero comment karma
  // Often indicates vote manipulation or spam bots
  if (commentKarma === 0 && postKarma > 100) {
    score += 15;
    flags.push('ZERO_COMMENT_KARMA');
  }

  // Opposite pattern: only comments, no posts (less suspicious but worth noting)
  if (postKarma === 0 && commentKarma > 500) {
    score += 5;
    flags.push('ZERO_POST_KARMA');
  }

  // === USERNAME PATTERN ANALYSIS ===
  // Common bot/ban evasion patterns:
  // - WordWord1234 (e.g., HappyDog4567)
  // - RandomLetters8888 (e.g., xkcd9999)
  // - Adjective_Noun_Numbers (e.g., Brave_Lion_123)
  
  const generatedPattern1 = /^[A-Z][a-z]+[A-Z][a-z]+\d{3,6}$/; // WordWord1234
  const generatedPattern2 = /^[a-z]{4,8}\d{4,6}$/; // random8888
  const generatedPattern3 = /^[A-Z][a-z]+_[A-Z][a-z]+_\d{2,4}$/; // Word_Word_123
  
  if (generatedPattern1.test(username) || generatedPattern2.test(username) || generatedPattern3.test(username)) {
    score += 10;
    flags.push('GENERATED_USERNAME');
  }

  // Very short usernames (often taken by bots)
  if (username.length <= 3) {
    score += 5;
    flags.push('SHORT_USERNAME');
  }

  // === EXISTING STRIKES ===
  const strikeKey = `autotrain:strikes:${username}`;
  const strikeData = await redis.get(strikeKey);
  const strikes = strikeData ? parseInt(strikeData) : 0;
  
  score += strikes * 20; // Each strike adds 20 points
  if (strikes > 0) {
    flags.push(`HAS_${strikes}_STRIKE${strikes > 1 ? 'S' : ''}`);
  }

  // === WATCHLIST STATUS ===
  const watchlistKey = `autotrain:watchlist:${username}`;
  const watchlisted = await redis.get(watchlistKey);
  const isWatchlisted = !!watchlisted;
  
  if (isWatchlisted) {
    score += 15;
    flags.push('WATCHLISTED');
  }

  // === VELOCITY CHECK ===
  const velocityAlertKey = `autotrain:velocity_alert:${username}`;
  const velocityAlert = await redis.get(velocityAlertKey);
  
  if (velocityAlert) {
    score += 20;
    flags.push('VELOCITY_SPIKE');
  }

  // Cap score at 100
  score = Math.min(score, 100);

  // Build profile object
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
  await redis.set(cacheKey, JSON.stringify(profile), {
    expiration: new Date(Date.now() + 3600 * 1000),
  });

  return profile;
}

/**
 * Get human-readable risk label from score
 */
export function getRiskLabel(score: number): string {
  if (score >= 75) return '🔴 HIGH RISK';
  if (score >= 50) return '🟠 ELEVATED';
  if (score >= 25) return '🟡 MODERATE';
  return '🟢 LOW RISK';
}

/**
 * Get color for risk score (for UI rendering)
 */
export function getRiskColor(score: number): string {
  if (score >= 75) return '#ff4444';
  if (score >= 50) return '#ff8800';
  if (score >= 25) return '#ffbb00';
  return '#00cc66';
}
