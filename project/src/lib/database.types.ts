export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      stl_files: {
        Row: {
          id: string
          model_number: string
          barcode: string | null
          description: string | null
          ring_size: string | null
          band_width: number | null
          photos: Json
          foto1_url: string | null
          foto2_url: string | null
          foto3_url: string | null
          main_stone_shape: string | null
          main_stone_count: number | null
          main_stone_size: string | null
          main_stone_approx_ct: number | null
          ceba: string | null
          weight_4k: number | null
          weight_8k: number | null
          weight_10k: number | null
          weight_925_silver: number | null
          weight_10kt_gold: number | null
          weight_14kt_gold: number | null
          weight_18kt_gold: number | null
          stl_volume_mm3: number | null
          is_part_of_set: boolean | null
          set_name: string | null
          piece_type: string | null
          stl_file_url: string | null
          source_url: string | null
          notes: string | null
          stone_groups: Json | null
          ai_analysis_confirmed: boolean | null
          images_filtered: boolean | null
          has_multiple_files: boolean | null
          primary_file_format: string | null
          stone_mapping_status: string | null
          analysis_confidence: number | null
          analysis_version: number | null
          ai_model_used: string | null
          analysis_report: Json | null
          requires_manual_review: boolean | null
          stl_cavity_count: number | null
          last_analyzed_at: string | null
          ijewel_model_id: string | null
          ijewel_drive_url: string | null
          ijewel_embed_code: string | null
          ijewel_sync_status: string | null
          ijewel_last_synced_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          model_number: string
          barcode?: string | null
          description?: string | null
          ring_size?: string | null
          band_width?: number | null
          photos?: Json
          foto1_url?: string | null
          foto2_url?: string | null
          foto3_url?: string | null
          main_stone_shape?: string | null
          main_stone_count?: number | null
          main_stone_size?: string | null
          main_stone_approx_ct?: number | null
          ceba?: string | null
          weight_4k?: number | null
          weight_8k?: number | null
          weight_10k?: number | null
          weight_925_silver?: number | null
          weight_10kt_gold?: number | null
          weight_14kt_gold?: number | null
          weight_18kt_gold?: number | null
          stl_volume_mm3?: number | null
          is_part_of_set?: boolean | null
          set_name?: string | null
          piece_type?: string | null
          stl_file_url?: string | null
          source_url?: string | null
          notes?: string | null
          stone_groups?: Json | null
          ai_analysis_confirmed?: boolean | null
          images_filtered?: boolean | null
          has_multiple_files?: boolean | null
          primary_file_format?: string | null
          stone_mapping_status?: string | null
          analysis_confidence?: number | null
          analysis_version?: number | null
          ai_model_used?: string | null
          analysis_report?: Json | null
          requires_manual_review?: boolean | null
          stl_cavity_count?: number | null
          last_analyzed_at?: string | null
          ijewel_model_id?: string | null
          ijewel_drive_url?: string | null
          ijewel_embed_code?: string | null
          ijewel_sync_status?: string | null
          ijewel_last_synced_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          model_number?: string
          barcode?: string | null
          description?: string | null
          ring_size?: string | null
          band_width?: number | null
          photos?: Json
          foto1_url?: string | null
          foto2_url?: string | null
          foto3_url?: string | null
          main_stone_shape?: string | null
          main_stone_count?: number | null
          main_stone_size?: string | null
          main_stone_approx_ct?: number | null
          ceba?: string | null
          weight_4k?: number | null
          weight_8k?: number | null
          weight_10k?: number | null
          weight_925_silver?: number | null
          weight_10kt_gold?: number | null
          weight_14kt_gold?: number | null
          weight_18kt_gold?: number | null
          stl_volume_mm3?: number | null
          is_part_of_set?: boolean | null
          set_name?: string | null
          piece_type?: string | null
          stl_file_url?: string | null
          source_url?: string | null
          notes?: string | null
          stone_groups?: Json | null
          ai_analysis_confirmed?: boolean | null
          images_filtered?: boolean | null
          has_multiple_files?: boolean | null
          primary_file_format?: string | null
          stone_mapping_status?: string | null
          analysis_confidence?: number | null
          analysis_version?: number | null
          ai_model_used?: string | null
          analysis_report?: Json | null
          requires_manual_review?: boolean | null
          stl_cavity_count?: number | null
          last_analyzed_at?: string | null
          ijewel_model_id?: string | null
          ijewel_drive_url?: string | null
          ijewel_embed_code?: string | null
          ijewel_sync_status?: string | null
          ijewel_last_synced_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      model_3d_files: {
        Row: {
          id: string
          stl_file_id: string
          file_url: string
          file_type: string
          file_purpose: string | null
          component_name: string | null
          file_size_bytes: number | null
          is_primary: boolean | null
          load_order: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          stl_file_id: string
          file_url: string
          file_type: string
          file_purpose?: string | null
          component_name?: string | null
          file_size_bytes?: number | null
          is_primary?: boolean | null
          load_order?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          stl_file_id?: string
          file_url?: string
          file_type?: string
          file_purpose?: string | null
          component_name?: string | null
          file_size_bytes?: number | null
          is_primary?: boolean | null
          load_order?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      stone_mappings: {
        Row: {
          id: string
          stl_file_id: string
          detection_method: string
          stone_index: number
          position_x: number
          position_y: number
          position_z: number
          stone_shape: string | null
          stone_size_mm: number | null
          stone_depth_mm: number | null
          rotation_x: number | null
          rotation_y: number | null
          rotation_z: number | null
          confidence_score: number | null
          is_verified: boolean | null
          stone_group_id: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          stl_file_id: string
          detection_method: string
          stone_index: number
          position_x: number
          position_y: number
          position_z: number
          stone_shape?: string | null
          stone_size_mm?: number | null
          stone_depth_mm?: number | null
          rotation_x?: number | null
          rotation_y?: number | null
          rotation_z?: number | null
          confidence_score?: number | null
          is_verified?: boolean | null
          stone_group_id?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          stl_file_id?: string
          detection_method?: string
          stone_index?: number
          position_x?: number
          position_y?: number
          position_z?: number
          stone_shape?: string | null
          stone_size_mm?: number | null
          stone_depth_mm?: number | null
          rotation_x?: number | null
          rotation_y?: number | null
          rotation_z?: number | null
          confidence_score?: number | null
          is_verified?: boolean | null
          stone_group_id?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      stl_stone_requirements: {
        Row: {
          id: string
          stl_file_id: string
          stone_type: string
          shape: string | null
          quantity: number
          size: string | null
          carat_weight: number | null
          position: string | null
          created_at: string
        }
        Insert: {
          id?: string
          stl_file_id: string
          stone_type: string
          shape?: string | null
          quantity?: number
          size?: string | null
          carat_weight?: number | null
          position?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          stl_file_id?: string
          stone_type?: string
          shape?: string | null
          quantity?: number
          size?: string | null
          carat_weight?: number | null
          position?: string | null
          created_at?: string
        }
      }
      loose_stones: {
        Row: {
          id: string
          queen_id: string | null
          fecha_alta: string | null
          fecha_baja: string | null
          fecha_taller: string | null
          referans: string | null
          barcode: string | null
          stone_type: string
          shape: string
          size: string | null
          color: string | null
          clarity: string | null
          carat_weight: number | null
          quantity: number
          photo_url: string | null
          price_per_ct: number | null
          total_price: number | null
          notes: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          queen_id?: string | null
          fecha_alta?: string | null
          fecha_baja?: string | null
          fecha_taller?: string | null
          referans?: string | null
          barcode?: string | null
          stone_type: string
          shape: string
          size?: string | null
          color?: string | null
          clarity?: string | null
          carat_weight?: number | null
          quantity?: number
          photo_url?: string | null
          price_per_ct?: number | null
          total_price?: number | null
          notes?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          queen_id?: string | null
          fecha_alta?: string | null
          fecha_baja?: string | null
          fecha_taller?: string | null
          referans?: string | null
          barcode?: string | null
          stone_type?: string
          shape?: string
          size?: string | null
          color?: string | null
          clarity?: string | null
          carat_weight?: number | null
          quantity?: number
          photo_url?: string | null
          price_per_ct?: number | null
          total_price?: number | null
          notes?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      fabrication_orders: {
        Row: {
          id: string
          order_number: string
          stl_file_id: string
          status: string
          created_by: string | null
          workshop_notes: string | null
          due_date: string | null
          completed_date: string | null
          pdf_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          order_number: string
          stl_file_id: string
          status?: string
          created_by?: string | null
          workshop_notes?: string | null
          due_date?: string | null
          completed_date?: string | null
          pdf_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          order_number?: string
          stl_file_id?: string
          status?: string
          created_by?: string | null
          workshop_notes?: string | null
          due_date?: string | null
          completed_date?: string | null
          pdf_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      order_stones: {
        Row: {
          id: string
          order_id: string
          stone_id: string
          requirement_id: string
          quantity_used: number
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          stone_id: string
          requirement_id: string
          quantity_used?: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          stone_id?: string
          requirement_id?: string
          quantity_used?: number
          created_at?: string
        }
      }
      order_history: {
        Row: {
          id: string
          order_id: string
          action: string
          details: Json
          performed_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          action: string
          details?: Json
          performed_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          action?: string
          details?: Json
          performed_by?: string | null
          created_at?: string
        }
      }
      model_snapshots: {
        Row: {
          id: string
          stl_file_id: string
          snapshot_image: string
          metal_color: string
          stone_configuration: Json | null
          notes: string | null
          ijewel_material_config: Json | null
          ijewel_viewer_enabled: boolean | null
          created_at: string
        }
        Insert: {
          id?: string
          stl_file_id: string
          snapshot_image: string
          metal_color: string
          stone_configuration?: Json | null
          notes?: string | null
          ijewel_material_config?: Json | null
          ijewel_viewer_enabled?: boolean | null
          created_at?: string
        }
        Update: {
          id?: string
          stl_file_id?: string
          snapshot_image?: string
          metal_color?: string
          stone_configuration?: Json | null
          notes?: string | null
          ijewel_material_config?: Json | null
          ijewel_viewer_enabled?: boolean | null
          created_at?: string
        }
      }
    }
  }
}

export type StlFile = Database['public']['Tables']['stl_files']['Row']
export type Model3DFile = Database['public']['Tables']['model_3d_files']['Row']
export type StoneMapping = Database['public']['Tables']['stone_mappings']['Row']
export type StlStoneRequirement = Database['public']['Tables']['stl_stone_requirements']['Row']
export type LooseStone = Database['public']['Tables']['loose_stones']['Row']
export type WorkshopOrder = Database['public']['Tables']['workshop_orders']['Row']
export type FabricationOrder = WorkshopOrder
export type OrderStone = Database['public']['Tables']['order_stones']['Row']
export type OrderHistory = Database['public']['Tables']['order_history']['Row']
export type ModelSnapshot = Database['public']['Tables']['model_snapshots']['Row']
