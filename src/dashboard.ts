import { Devvit } from '@devvit/public-api';

/**
 * Register custom post dashboard for AUTOTRAIN
 */
export function registerDashboard(): void {

  Devvit.addMenuItem({
    label: 'Create AUTOTRAIN Dashboard',
    location: 'subreddit',
    forUserType: 'moderator',
    onPress: async (event, context) => {
      const { reddit, ui } = context;

      try {
        const post = await reddit.submitPost({
          subredditName: context.subredditName!,
          title: 'AUTOTRAIN Dashboard - Threat Intelligence',
          text: `# AUTOTRAIN Dashboard

## Statistics
- High Risk Alerts: Check mod queue
- Total Alerts: Monitoring active
- Strikes Issued: Use context menu
- Watchlist: Use context menu
- Auto-bans: System active

## How to Use
1. Right-click any post/comment to access AUTOTRAIN actions
2. Issue Strike - Graduated enforcement system
3. Add to Watchlist - Monitor suspicious users
4. View Risk Profile - See user threat level

## Features Active
✅ Automatic risk profiling
✅ Strike system (Warning → Strike 1 → Strike 2 → Ban)
✅ Anomaly detection (every 5 minutes)
✅ Watchlist monitoring
✅ Background threat intelligence

Dashboard data will be displayed here in a future update with full UI support.`,
        });

        await reddit.distinguish(post.id, true);
        ui.showToast('Dashboard created! Pin this post for your mod team.');
        ui.navigateTo(post);
      } catch (error) {
        console.error('AUTOTRAIN: Error creating dashboard:', error);
        ui.showToast('Error creating dashboard');
      }
    },
  });
}
