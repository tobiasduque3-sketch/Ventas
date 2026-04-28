export type UserRole = "superuser" | "user";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          role: UserRole;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: UserRole;
          created_at?: string;
        };
        Update: {
          email?: string;
          role?: UserRole;
          created_at?: string;
        };
        Relationships: [];
      };
      sales: {
        Row: {
          id: string;
          amount: number;
          is_delivery: boolean;
          payment_method: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          amount: number;
          is_delivery: boolean;
          payment_method: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          amount?: number;
          is_delivery?: boolean;
          payment_method?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
    };
    CompositeTypes: Record<string, never>;
  };
};
