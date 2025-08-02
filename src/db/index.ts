import { createClient } from '@supabase/supabase-js';
import { config } from '../config';

export const supabase = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  }
);

// Export types
export type Tables = {
  reports: {
    Row: {
      id: string;
      reporter_id: string;
      reported_user_id: string;
      message_id: string;
      channel_id: string;
      reason: string | null;
      status: 'pending' | 'reviewed' | 'actioned';
      created_at: string;
      updated_at: string;
    };
    Insert: Omit<{
      id?: string;
      reporter_id: string;
      reported_user_id: string;
      message_id: string;
      channel_id: string;
      reason?: string | null;
      status?: 'pending' | 'reviewed' | 'actioned';
      created_at?: string;
      updated_at?: string;
    }, 'id' | 'created_at' | 'updated_at'>;
    Update: Partial<{
      status: 'pending' | 'reviewed' | 'actioned';
      updated_at?: string;
    }>;
  };
  // Add other table types as needed
};
