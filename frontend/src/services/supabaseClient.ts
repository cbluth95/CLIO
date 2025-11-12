import { createClient } from '@supabase/supabase-js'
import { config } from '../config'

const supabaseUrl = config.SUPABASE_URL
const supabaseKey = config.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase configuration. Please check your environment variables.')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Database types for better TypeScript support
export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          name: string | null
          avatar_url: string | null
          preferences: any
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string
          avatar_url?: string
          preferences?: any
        }
        Update: {
          name?: string
          avatar_url?: string
          preferences?: any
        }
      }
      memories: {
        Row: {
          id: string
          user_id: string
          type: string
          content: string
          metadata: any
          importance: number
          created_at: string
          reviewed: boolean
        }
        Insert: {
          user_id: string
          type: string
          content: string
          metadata?: any
          importance?: number
          reviewed?: boolean
        }
        Update: {
          content?: string
          metadata?: any
          importance?: number
          reviewed?: boolean
        }
      }
      conversations: {
        Row: {
          id: string
          user_id: string
          session_id: string
          type: 'text' | 'voice'
          messages: any[]
          metadata: any
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          session_id: string
          type: 'text' | 'voice'
          messages?: any[]
          metadata?: any
        }
        Update: {
          messages?: any[]
          metadata?: any
        }
      }
    }
  }
}