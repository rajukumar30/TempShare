export interface Database {
  public: {
    Tables: {
      rooms: {
        Row: {
          id: string;
          room_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_code: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      files: {
        Row: {
          id: string;
          room_id: string;
          filename: string;
          storage_path: string;
          size: number;
          mime_type: string;
          uploaded_at: string | null;
          expires_at: string | null;
          purge_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          filename: string;
          storage_path: string;
          size: number;
          mime_type: string;
          uploaded_at?: string | null;
          expires_at?: string | null;
          purge_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          filename?: string;
          storage_path?: string;
          size?: number;
          mime_type?: string;
          uploaded_at?: string | null;
          expires_at?: string | null;
          purge_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          room_id: string;
          content: string;
          created_at: string;
          expires_at: string;
          purge_at: string | null;
        };
        Insert: {
          id?: string;
          room_id: string;
          content: string;
          created_at?: string;
          expires_at: string;
          purge_at?: string | null;
        };
        Update: {
          id?: string;
          room_id?: string;
          content?: string;
          created_at?: string;
          expires_at?: string;
          purge_at?: string | null;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          id: string;
          ip_hash: string;
          action: string;
          window_start: string;
          count: number;
        };
        Insert: {
          id?: string;
          ip_hash: string;
          action: string;
          window_start: string;
          count?: number;
        };
        Update: {
          id?: string;
          ip_hash?: string;
          action?: string;
          window_start?: string;
          count?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
