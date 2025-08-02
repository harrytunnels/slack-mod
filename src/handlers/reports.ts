import { AllMiddlewareArgs, SlackActionMiddlewareArgs } from '@slack/bolt';
import { supabase } from '../db';

export async function handleReport({
  ack,
  body,
  client,
  respond
}: SlackActionMiddlewareArgs & AllMiddlewareArgs) {
  await ack();
  
  try {
    const action = (body as any).actions[0];
    const { message, user, channel } = body as any;
    
    // Store the report in the database
    const { data: report, error } = await supabase
      .from('reports')
      .insert([{
        reporter_id: user.id,
        reported_user_id: message.user,
        message_id: message.ts,
        channel_id: channel.id,
        reason: action.value
      }])
      .select()
      .single();
    
    if (error) throw error;
    
    // Notify moderators
    await client.chat.postMessage({
      channel: 'moderators', // Replace with your moderators channel
      text: `⚠️ New message reported for review`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Reported Message*\n${message.text}`
          }
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `*Reported by:* <@${user.id}>\n*Reason:* ${action.value}`
            }
          ]
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Delete Message',
                emoji: true
              },
              style: 'danger',
              value: `delete_${report.id}`,
              action_id: 'delete_message'
            },
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Warn User',
                emoji: true
              },
              value: `warn_${report.id}`,
              action_id: 'warn_user'
            },
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Ban User',
                emoji: true
              },
              style: 'danger',
              value: `ban_${report.id}`,
              action_id: 'ban_user'
            }
          ]
        }
      ]
    });
    
    // Acknowledge the report to the user
    await respond({
      response_type: 'ephemeral',
      text: 'Thank you for your report. Our moderators will review it shortly.'
    });
    
  } catch (error) {
    console.error('Error handling report:', error);
    await respond({
      response_type: 'ephemeral',
      text: 'Sorry, there was an error processing your report. Please try again later.'
    });
  }
}
