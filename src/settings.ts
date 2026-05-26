import { Devvit } from '@devvit/public-api';

/**
 * Register mod-configurable settings for AUTOTRAIN
 * These appear in the subreddit's app settings page after installation
 */
export function registerSettings(): void {
  Devvit.addSettings([
    {
      name: 'strike_1_message',
      label: 'Strike 1 Message Template',
      helpText: 'Message sent to user via modmail on first strike. Use {{subreddit}} and {{rule}} as placeholders.',
      type: 'string',
      defaultValue: 'You have received Strike 1 in r/{{subreddit}} for violating: {{rule}}. Please review our community rules. Further violations may result in a ban.',
    },
    {
      name: 'strike_2_message',
      label: 'Strike 2 Message Template',
      helpText: 'Message sent to user via modmail on second strike.',
      type: 'string',
      defaultValue: '⚠️ FINAL WARNING: You have received Strike 2 in r/{{subreddit}} for violating: {{rule}}. One more violation will result in a permanent ban.',
    },
    {
      name: 'strike_3_message',
      label: 'Strike 3 Message Template',
      helpText: 'Message sent to user via modmail on third strike (if auto-ban is disabled).',
      type: 'string',
      defaultValue: '🚫 You have received Strike 3 in r/{{subreddit}} for violating: {{rule}}. You have been banned from the community.',
    },
    {
      name: 'auto_ban_on_strike_3',
      label: 'Auto-ban on Strike 3',
      helpText: 'Automatically ban users when they receive their third strike',
      type: 'boolean',
      defaultValue: true,
    },
    {
      name: 'ban_duration_days',
      label: 'Ban Duration (days)',
      helpText: 'Number of days for auto-ban (0 = permanent)',
      type: 'number',
      defaultValue: 0,
    },
    {
      name: 'risk_score_threshold',
      label: 'Risk Score Alert Threshold',
      helpText: 'Minimum risk score (0-100) to flag a user as high-risk',
      type: 'number',
      defaultValue: 65,
    },
    {
      name: 'anomaly_detection_enabled',
      label: 'Enable Anomaly Detection',
      helpText: 'Run background checks for spam waves and coordinated attacks',
      type: 'boolean',
      defaultValue: true,
    },
    {
      name: 'anomaly_threshold',
      label: 'Anomaly Alert Threshold',
      helpText: 'Number of high-risk events in 30 minutes to trigger spam wave alert',
      type: 'number',
      defaultValue: 5,
    },
    {
      name: 'alert_flair',
      label: 'Alert Post Flair Text',
      helpText: 'Flair text for anomaly alert posts',
      type: 'string',
      defaultValue: '🚨 AUTOTRAIN ALERT',
    },
    {
      name: 'velocity_threshold',
      label: 'Velocity Spike Threshold',
      helpText: 'Number of posts in 1 hour to flag as velocity spike',
      type: 'number',
      defaultValue: 10,
    },
  ]);
}
