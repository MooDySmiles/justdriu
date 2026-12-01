export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          operationName?: string
          query?: string
          variables?: Json
          extensions?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      command: {
        Row: {
          contact_phone: string | null
          created_at: string | null
          delivery_address: string | null
          delivery_datetime: string | null
          end_hour: string | null
          food_provider_id: number | null
          id: number
          menu_message: string | null
          menu_message_at: string | null
          organizer: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          sent_at: string | null
          status: Database["public"]["Enums"]["command_status"]
          updated_at: string | null
        }
        Insert: {
          contact_phone?: string | null
          created_at?: string | null
          delivery_address?: string | null
          delivery_datetime?: string | null
          end_hour?: string | null
          food_provider_id?: number | null
          id?: never
          menu_message?: string | null
          menu_message_at?: string | null
          organizer?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          sent_at?: string | null
          status?: Database["public"]["Enums"]["command_status"]
          updated_at?: string | null
        }
        Update: {
          contact_phone?: string | null
          created_at?: string | null
          delivery_address?: string | null
          delivery_datetime?: string | null
          end_hour?: string | null
          food_provider_id?: number | null
          id?: never
          menu_message?: string | null
          menu_message_at?: string | null
          organizer?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          sent_at?: string | null
          status?: Database["public"]["Enums"]["command_status"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "command_food_provider_id_fkey"
            columns: ["food_provider_id"]
            isOneToOne: false
            referencedRelation: "food_provider"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_organizer_fkey"
            columns: ["organizer"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
        ]
      }
      command_dish: {
        Row: {
          command_id: number
          dish_id: number
          price: number
        }
        Insert: {
          command_id: number
          dish_id: number
          price: number
        }
        Update: {
          command_id?: number
          dish_id?: number
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "command_dish_command_id_fkey"
            columns: ["command_id"]
            isOneToOne: false
            referencedRelation: "command"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "command_dish_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dish"
            referencedColumns: ["id"]
          },
        ]
      }
      dish: {
        Row: {
          description: string | null
          id: number
          name: string | null
          type: number | null
        }
        Insert: {
          description?: string | null
          id?: never
          name?: string | null
          type?: number | null
        }
        Update: {
          description?: string | null
          id?: never
          name?: string | null
          type?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dish_id_fkey"
            columns: ["type"]
            isOneToOne: false
            referencedRelation: "dish_type"
            referencedColumns: ["id"]
          },
        ]
      }
      dish_type: {
        Row: {
          id: number
          type: string | null
        }
        Insert: {
          id?: never
          type?: string | null
        }
        Update: {
          id?: never
          type?: string | null
        }
        Relationships: []
      }
      food_provider: {
        Row: {
          address: string | null
          close_hour_1: string | null
          close_hour_2: string | null
          id: number
          name: string | null
          open_hour_1: string | null
          open_hour_2: string | null
        }
        Insert: {
          address?: string | null
          close_hour_1?: string | null
          close_hour_2?: string | null
          id?: never
          name?: string | null
          open_hour_1?: string | null
          open_hour_2?: string | null
        }
        Update: {
          address?: string | null
          close_hour_1?: string | null
          close_hour_2?: string | null
          id?: never
          name?: string | null
          open_hour_1?: string | null
          open_hour_2?: string | null
        }
        Relationships: []
      }
      food_provider_dish: {
        Row: {
          dish_id: number
          food_provider_id: number
          price: number | null
        }
        Insert: {
          dish_id: number
          food_provider_id: number
          price?: number | null
        }
        Update: {
          dish_id?: number
          food_provider_id?: number
          price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "food_provider_dish_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dish"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_provider_dish_food_provider_id_fkey"
            columns: ["food_provider_id"]
            isOneToOne: false
            referencedRelation: "food_provider"
            referencedColumns: ["id"]
          },
        ]
      }
      order: {
        Row: {
          command_id: number | null
          confirmed: boolean
          guest_name: string | null
          id: number
          profile_id: string | null
          updated_at: string | null
        }
        Insert: {
          command_id?: number | null
          confirmed?: boolean
          guest_name?: string | null
          id?: never
          profile_id?: string | null
          updated_at?: string | null
        }
        Update: {
          command_id?: number | null
          confirmed?: boolean
          guest_name?: string | null
          id?: never
          profile_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_command_id_fkey"
            columns: ["command_id"]
            isOneToOne: false
            referencedRelation: "command"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
        ]
      }
      order_dish: {
        Row: {
          dish_id: number
          note: string | null
          order_id: number
          quantity: number | null
        }
        Insert: {
          dish_id: number
          note?: string | null
          order_id: number
          quantity?: number | null
        }
        Update: {
          dish_id?: number
          note?: string | null
          order_id?: number
          quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_dish_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dish"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_dish_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "order"
            referencedColumns: ["id"]
          },
        ]
      }
      profile: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          id: string
          phone: string | null
          preferred_ship_address: string | null
          preferred_ship_hour: string | null
          updated_at: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          preferred_ship_address?: string | null
          preferred_ship_hour?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          preferred_ship_address?: string | null
          preferred_ship_hour?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      command_accepts_orders: {
        Args: {
          p_command_id: number
        }
        Returns: boolean
      }
      command_by_participant: {
        Args: {
          participants_id: string
        }
        Returns: {
          contact_phone: string | null
          created_at: string | null
          delivery_address: string | null
          delivery_datetime: string | null
          end_hour: string | null
          food_provider_id: number | null
          id: number
          menu_message: string | null
          menu_message_at: string | null
          organizer: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          sent_at: string | null
          status: Database["public"]["Enums"]["command_status"]
          updated_at: string | null
        }[]
      }
      day_dishes: {
        Args: {
          food_provider_id: number
        }
        Returns: {
          dish_id: number
          name: string
          description: string
          price: number
          last_on: string
        }[]
      }
      import_menu: {
        Args: {
          p_command_id: number
          p_items: Json
          p_message?: string
        }
        Returns: number
      }
      menu: {
        Args: {
          food_provider_id: number
          command_id?: number
        }
        Returns: {
          dish_id: number
          name: string
          description: string
          type_id: number
          type: string
          price: number
          daily: boolean
        }[]
      }
      save_order: {
        Args: {
          p_command_id: number
          p_dishes: Json
          p_confirmed?: boolean
          p_order_id?: number
          p_guest_name?: string
        }
        Returns: number
      }
    }
    Enums: {
      command_status: "open" | "sent"
      payment_method: "satispay" | "card" | "cash"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

