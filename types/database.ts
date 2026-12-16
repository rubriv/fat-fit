// Hand-written subset of the generated types for the tables used so far.
// Replace with `supabase gen types typescript --linked > types/database.ts`
// once the Supabase project exists (Phase 2 deploy step).

export type MemberRole = "owner" | "admin" | "staff";
export type MemberStatus = "active" | "invited" | "disabled";

export type Database = {
  public: {
    Tables: {
      businesses: {
        Row: {
          id: string;
          name: string;
          slug: string | null;
          timezone: string;
          currency: string;
          allow_negative_stock: boolean;
          purchase_tax_is_cost: boolean;
          logo_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: {
          name?: string;
          timezone?: string;
          allow_negative_stock?: boolean;
          purchase_tax_is_cost?: boolean;
          logo_path?: string | null;
        };
        Relationships: [];
      };
      business_members: {
        Row: {
          business_id: string;
          user_id: string;
          role: MemberRole;
          status: MemberStatus;
          created_at: string;
        };
        Insert: {
          business_id: string;
          user_id: string;
          role?: MemberRole;
          status?: MemberStatus;
        };
        Update: { role?: MemberRole; status?: MemberStatus };
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: { full_name?: string | null; phone?: string | null };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: { member_role: MemberRole; member_status: MemberStatus };
    CompositeTypes: Record<string, never>;
  };
  app: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: {
      create_business: {
        Args: { p_name: string; p_timezone?: string };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Business = Database["public"]["Tables"]["businesses"]["Row"];
