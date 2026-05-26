import { Devvit } from '@devvit/public-api';
import { registerSettings } from './settings.js';
import { registerTriggers } from './triggers.js';
import { registerMenuActions } from './menu.js';
import { registerScheduler } from './scheduler.js';
import { registerDashboard } from './dashboard.js';

// Configure Devvit
Devvit.configure({
  redditAPI: true,
  redis: true,
  media: false,
});

// Register all app components
registerSettings();
registerTriggers();
registerMenuActions();
registerScheduler();
registerDashboard();

export default Devvit;
