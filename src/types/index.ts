// Re-export types from other files if needed
export * from '../../node_modules/@slack/bolt/dist/types';

// Custom types for our application
export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  message_id: string;
  channel_id: string;
  reason: string | null;
  status: 'pending' | 'reviewed' | 'actioned';
  created_at: string;
  updated_at: string;
}

export interface ModeratorAction {
  id: string;
  report_id: string;
  moderator_id: string;
  action_type: 'delete' | 'warn' | 'ban';
  notes: string | null;
  created_at: string;
}

export interface UserWarning {
  id: string;
  user_id: string;
  moderator_id: string;
  report_id: string | null;
  reason: string | null;
  created_at: string;
}

export interface BannedUser {
  id: string;
  user_id: string;
  moderator_id: string;
  report_id: string | null;
  reason: string | null;
  created_at: string;
}

export interface DeletedMessage {
  id: string;
  message_id: string;
  channel_id: string;
  user_id: string;
  content: any; // JSONB type in the database
  deleted_by: string;
  report_id: string | null;
  created_at: string;
}
