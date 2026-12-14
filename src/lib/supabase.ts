import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Facility {
  id: string;
  name: string;
  address: string | null;
  photo_url: string | null;
  manager_name?: string | null;
  manager_phone?: string | null;
  manager_email?: string | null;
  manager_notes?: string | null;
  created_at: string;
}

export interface Floor {
  id: string;
  facility_id: string;
  name: string;
  floor_number: number;
  created_at: string;
}

export interface Room {
  id: string;
  floor_id: string;
  name: string;
  created_at: string;
}

export interface Issue {
  id: string;
  room_id: string;
  description: string;
  photo_url: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  reported_by: string;
  created_at: string;
  updated_at: string;
}
