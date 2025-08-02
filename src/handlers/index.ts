import { App } from '@slack/bolt';
import { handleReport } from './reports';
import { handleModerationAction } from './moderation';

export function setupHandlers(app: App) {
  // Report a message
  app.action('report_message', handleReport);
  
  // Moderation actions
  app.action('delete_message', handleModerationAction);
  app.action('warn_user', handleModerationAction);
  app.action('ban_user', handleModerationAction);
  
  // Add more handlers as needed
  console.log('Event handlers initialized');
}
