// This file will be auto-generated from Supabase after running migrations
// For now, we'll create the basic type structure manually

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          subscription_tier: 'free' | 'professional' | 'enterprise';
          stripe_customer_id: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          subscription_tier?: 'free' | 'professional' | 'enterprise';
          stripe_customer_id?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          subscription_tier?: 'free' | 'professional' | 'enterprise';
          stripe_customer_id?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
      };
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
      };
      workspaces: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          status: 'active' | 'archived' | 'deleted';
          metadata: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          status?: 'active' | 'archived' | 'deleted';
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          status?: 'active' | 'archived' | 'deleted';
          metadata?: Json;
          updated_at?: string;
        };
      };
      documents: {
        Row: {
          id: string;
          workspace_id: string;
          type:
            | 'master_spec'
            | 'architecture'
            | 'engineering'
            | 'design'
            | 'qa'
            | 'devops'
            | 'data_science'
            | 'agents_md'
            | 'custom';
          title: string;
          status: 'draft' | 'in_review' | 'approved' | 'archived';
          current_version: number;
          metadata: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          last_edited_by: string | null;
          last_edited_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          type:
            | 'master_spec'
            | 'architecture'
            | 'engineering'
            | 'design'
            | 'qa'
            | 'devops'
            | 'data_science'
            | 'agents_md'
            | 'custom';
          title: string;
          status?: 'draft' | 'in_review' | 'approved' | 'archived';
          current_version?: number;
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          last_edited_by?: string | null;
          last_edited_at?: string;
        };
        Update: {
          title?: string;
          status?: 'draft' | 'in_review' | 'approved' | 'archived';
          current_version?: number;
          metadata?: Json;
          updated_at?: string;
          last_edited_by?: string | null;
          last_edited_at?: string;
        };
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          role_id: string;
          added_by: string | null;
          added_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          role_id: string;
          added_by?: string | null;
          added_at?: string;
        };
        Update: {
          role_id?: string;
        };
      };
      // Add more table types as needed
      // This is a minimal set - full types can be generated via Supabase CLI
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
