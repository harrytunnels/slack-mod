import { AllMiddlewareArgs, SlackActionMiddlewareArgs } from '@slack/bolt';
import { supabase } from '../db';

export async function handleModerationAction({
  ack,
  body,
  action,
  client,
  respond
}: SlackActionMiddlewareArgs & AllMiddlewareArgs) {
  await ack();
  
  try {
    const actionId = (action as any).action_id;
    const reportId = (action as any).value.split('_')[1];
    const moderatorId = body.user.id;
    const message = (body as any).message;
    
    // Update the report status
    const { data: report, error: reportError } = await supabase
      .from('reports')
      .update({ status: 'actioned' })
      .eq('id', reportId)
      .select()
      .single();
    
    if (reportError) throw reportError;
    
    // Log the moderator action
    const { error: actionError } = await supabase
      .from('moderator_actions')
      .insert([{
        report_id: reportId,
        moderator_id: moderatorId,
        action_type: actionId,
        notes: `Action taken: ${actionId}`
      }]);
    
    if (actionError) throw actionError;
    
    // Perform the moderation action
    switch (actionId) {
      case 'delete_message':
        await handleDeleteMessage(client, report);
        break;
      case 'warn_user':
        await handleWarnUser(client, report, moderatorId);
        break;
      case 'ban_user':
        await handleBanUser(client, report, moderatorId);
        break;
    }
    
    // Update the message to show it's been handled
    await client.chat.update({
      channel: (body as any).channel.id,
      ts: message.ts,
      text: message.text,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Report Handled*\n${message.text}`
          }
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `Action taken: *${actionId.replace('_', ' ')}* by <@${moderatorId}>`
            }
          ]
        }
      ]
    });
    
  } catch (error) {
    console.error('Error handling moderation action:', error);
    await respond({
      response_type: 'ephemeral',
      text: 'Sorry, there was an error processing this action. Please try again.'
    });
  }
}

async function handleDeleteMessage(client: any, report: any) {
  try {
    // Delete the reported message
    await client.chat.delete({
      channel: report.channel_id,
      ts: report.message_id,
      as_user: true
    });
    
    // Log the deleted message
    const message = await client.conversations.history({
      channel: report.channel_id,
      latest: report.message_id,
      limit: 1,
      inclusive: true
    });
    
    if (message.messages && message.messages.length > 0) {
      await supabase
        .from('deleted_messages')
        .insert([{
          message_id: report.message_id,
          channel_id: report.channel_id,
          user_id: message.messages[0].user,
          content: message.messages[0],
          deleted_by: report.reporter_id,
          report_id: report.id
        }]);
    }
  } catch (error) {
    console.error('Error deleting message:', error);
    throw error;
  }
}

async function handleWarnUser(client: any, report: any, moderatorId: string) {
  try {
    // Send a warning DM to the user
    await client.chat.postMessage({
      channel: report.reported_user_id,
      text: `⚠️ You have received a warning from the moderators.\n\n` +
            `*Reason:* ${report.reason || 'No reason provided'}\n` +
            `*Message:* ${report.message_text || 'No message content available'}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `⚠️ *You have received a warning from the moderators.*\n\n` +
                  `*Reason:* ${report.reason || 'No reason provided'}\n` +
                  `*Message:* ${report.message_text || 'No message content available'}`
          }
        }
      ]
    });
    
    // Log the warning
    await supabase
      .from('user_warnings')
      .insert([{
        user_id: report.reported_user_id,
        moderator_id: moderatorId,
        report_id: report.id,
        reason: report.reason || 'Warning issued by moderator'
      }]);
      
  } catch (error) {
    console.error('Error warning user:', error);
    throw error;
  }
}

async function handleBanUser(client: any, report: any, moderatorId: string) {
  try {
    // First, delete the message
    await handleDeleteMessage(client, report);
    
    // Ban the user
    await client.admin.users.setRestricted({
      user_id: report.reported_user_id,
      is_restricted: true
    });
    
    // Log the ban
    await supabase
      .from('banned_users')
      .insert([{
        user_id: report.reported_user_id,
        moderator_id: moderatorId,
        report_id: report.id,
        reason: report.reason || 'User banned by moderator'
      }]);
      
  } catch (error) {
    console.error('Error banning user:', error);
    throw error;
  }
}
