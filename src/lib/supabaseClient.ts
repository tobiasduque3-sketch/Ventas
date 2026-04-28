import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
<<<<<<< HEAD
import type { Database } from "@/lib/database.types";
=======
>>>>>>> 74405ea7ba0812294a7163601e08d6a22e70269d

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";

<<<<<<< HEAD
=======
type Database = {
  public: {
    Tables: {
      sales: {
        Row: {
          id?: string | number;
          amount: number;
          is_delivery: boolean;
          payment_method: string;
          created_at: string;
        };
        Insert: {
          amount: number;
          is_delivery: boolean;
          payment_method: string;
          created_at?: string;
        };
        Update: {
          amount?: number;
          is_delivery?: boolean;
          payment_method?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

>>>>>>> 74405ea7ba0812294a7163601e08d6a22e70269d
type AppSupabaseClient = SupabaseClient<Database>;

let browserClient: AppSupabaseClient | null = null;

export function getSupabaseClient() {
  if (!browserClient) {
    browserClient = createClient(
      supabaseUrl,
      supabaseAnonKey,
    );
  }

  return browserClient;
}

export const supabase = new Proxy({} as AppSupabaseClient, {
  get(_target, property, receiver) {
    return Reflect.get(getSupabaseClient(), property, receiver);
  },
});
