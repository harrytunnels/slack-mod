import { App, ExpressReceiver } from '@slack/bolt';
import { config } from './config';
import { setupHandlers } from './handlers';

// Create a Bolt receiver
const receiver = new ExpressReceiver({
  signingSecret: config.slack.signingSecret,
  endpoints: '/slack/events',
  processBeforeResponse: true
});

// Initialize the Slack App
const app = new App({
  receiver,
  token: config.slack.botToken,
  appToken: config.slack.appToken,
  socketMode: !!config.slack.appToken,
});

// Set up event handlers
setupHandlers(app);

// Start the app
(async () => {
  try {
    await app.start(config.port);
    console.log(`⚡️ Slack Moderation Bot is running on port ${config.port}!`);
  } catch (error) {
    console.error('Failed to start app', error);
    process.exit(1);
  }
})();

export { receiver };
