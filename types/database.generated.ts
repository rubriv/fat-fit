
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "app": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "activate_recipe_version":
{ Args: { "p_version_id": string }; Returns: undefined
                           },
"cancel_order":
{ Args: { "p_order": string,"p_reason": string,"p_return_finished_goods"?: boolean,"p_return_ingredients"?: boolean }; Returns: undefined
                           },
"cancel_purchase":
{ Args: { "p_purchase_id": string,"p_reason": string }; Returns: undefined
                           },
"create_business":
{ Args: { "p_name": string,"p_timezone"?: string }; Returns: string
                           },
"create_recipe_version":
{ Args: { "p_copy_from"?: string,"p_notes"?: string,"p_product_id": string,"p_yield": number }; Returns: string
                           },
"delete_recipe_draft":
{ Args: { "p_version_id": string }; Returns: undefined
                           },
"deliver_order":
{ Args: { "p_order": string }; Returns: undefined
                           },
"preview_production":
{ Args: { "p_product": string,"p_qty": number }; Returns: {
              "available": number,"ingredient_id": string,"name": string,"required": number,"shortage": number,"unit": Database["public"]['Enums']["unit"]
            }[]
                           },
"produce_batch":
{ Args: { "p_allow_negative"?: boolean,"p_notes"?: string,"p_planned_qty": number,"p_produced_qty"?: number,"p_product": string }; Returns: string
                           },
"produce_order":
{ Args: { "p_allow_negative"?: boolean,"p_order": string,"p_use_stock"?: boolean }; Returns: undefined
                           },
"receive_purchase":
{ Args: { "p_purchase_id": string }; Returns: undefined
                           },
"record_inventory_adjustment":
{ Args: { "p_allow_negative"?: boolean,"p_expires"?: string,"p_ingredient": string,"p_lot"?: string,"p_qty": number,"p_reason": string,"p_type": Database["public"]['Enums']["inventory_movement_type"],"p_unit": Database["public"]['Enums']["unit"],"p_unit_cost"?: number }; Returns: string
                           },
"void_batch":
{ Args: { "p_batch": string,"p_reason": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"business_id": string,"created_at": string,"data": NonNullable<Json>,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"business_id": string,"created_at"?: string,"data"?: NonNullable<Json>,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"business_id"?: string,"created_at"?: string,"data"?: NonNullable<Json>,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"business_counters": {
                  Row: {
                    "business_id": string,"counter_key": string,"last_value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"counter_key": string,"last_value"?: number
                  }
                  Update: {
                    "business_id"?: string,"counter_key"?: string,"last_value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_counters_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"business_members": {
                  Row: {
                    "business_id": string,"created_at": string,"role": Database["public"]['Enums']["member_role"],"status": Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"status"?: Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"status"?: Database["public"]['Enums']["member_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_members_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "allow_negative_stock": boolean,"created_at": string,"currency": string,"id": string,"logo_path": string | null,"name": string,"purchase_tax_is_cost": boolean,"slug": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_negative_stock"?: boolean,"created_at"?: string,"currency"?: string,"id"?: string,"logo_path"?: string | null,"name": string,"purchase_tax_is_cost"?: boolean,"slug"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "allow_negative_stock"?: boolean,"created_at"?: string,"currency"?: string,"id"?: string,"logo_path"?: string | null,"name"?: string,"purchase_tax_is_cost"?: boolean,"slug"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"is_active": boolean,"kind": Database["public"]['Enums']["category_kind"],"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"kind": Database["public"]['Enums']["category_kind"],"name": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"kind"?: Database["public"]['Enums']["category_kind"],"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_fiscal_profiles": {
                  Row: {
                    "business_id": string,"cfdi_use": string,"created_at": string,"customer_id": string,"fiscal_postal_code": string,"id": string,"is_active": boolean,"is_default": boolean,"legal_name": string,"rfc": string,"tax_regime": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cfdi_use": string,"created_at"?: string,"customer_id": string,"fiscal_postal_code": string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"legal_name": string,"rfc": string,"tax_regime": string
                  }
                  Update: {
                    "business_id"?: string,"cfdi_use"?: string,"created_at"?: string,"customer_id"?: string,"fiscal_postal_code"?: string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"legal_name"?: string,"rfc"?: string,"tax_regime"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_fiscal_profiles_business_id_customer_id_fkey"
      columns: ["business_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "customer_fiscal_profiles_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "address": string | null,"business_id": string,"created_at": string,"email": string | null,"id": string,"is_active": boolean,"name": string,"notes": string | null,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"business_id": string,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"business_id"?: string,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"business_id": string,"category_id": string,"created_at": string,"created_by": string | null,"description": string,"expense_date": string,"id": string,"payment_method": Database["public"]['Enums']["payment_method"],"receipt_path": string | null,"void_reason": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"business_id": string,"category_id": string,"created_at"?: string,"created_by"?: string | null,"description": string,"expense_date"?: string,"id"?: string,"payment_method": Database["public"]['Enums']["payment_method"],"receipt_path"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"category_id"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string,"expense_date"?: string,"id"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"receipt_path"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_business_id_category_id_fkey"
      columns: ["business_id","category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "expenses_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"finished_goods_movements": {
                  Row: {
                    "batch_id": string | null,"business_id": string,"created_by": string | null,"id": string,"movement_type": Database["public"]['Enums']["fg_movement_type"],"occurred_at": string,"order_id": string | null,"product_id": string,"quantity": number,"reason": string | null,"reverses_movement_id": string | null,"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id"?: string | null,"business_id": string,"created_by"?: string | null,"id"?: string,"movement_type": Database["public"]['Enums']["fg_movement_type"],"occurred_at"?: string,"order_id"?: string | null,"product_id": string,"quantity": number,"reason"?: string | null,"reverses_movement_id"?: string | null,"unit_cost"?: number
                  }
                  Update: {
                    "batch_id"?: string | null,"business_id"?: string,"created_by"?: string | null,"id"?: string,"movement_type"?: Database["public"]['Enums']["fg_movement_type"],"occurred_at"?: string,"order_id"?: string | null,"product_id"?: string,"quantity"?: number,"reason"?: string | null,"reverses_movement_id"?: string | null,"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "finished_goods_movements_business_id_batch_id_fkey"
      columns: ["business_id","batch_id"]
isOneToOne: false
      referencedRelation: "production_batches"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "finished_goods_movements_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "finished_goods_movements_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "finished_goods_movements_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_totals"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "finished_goods_movements_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "finished_goods_movements_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "finished_goods_stock"
      referencedColumns: ["business_id","product_id"]
    },{
      foreignKeyName: "finished_goods_movements_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "finished_goods_movements_reverses_movement_id_fkey"
      columns: ["reverses_movement_id"]
isOneToOne: true
      referencedRelation: "finished_goods_movements"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredients": {
                  Row: {
                    "base_unit": Database["public"]['Enums']["unit"],"business_id": string,"category_id": string | null,"created_at": string,"description": string | null,"id": string,"is_active": boolean,"kind": Database["public"]['Enums']["ingredient_kind"],"min_stock": number,"name": string,"reference_cost_updated_at": string | null,"reference_unit_cost": number | null,"tracks_expiration": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "base_unit": Database["public"]['Enums']["unit"],"business_id": string,"category_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"kind"?: Database["public"]['Enums']["ingredient_kind"],"min_stock"?: number,"name": string,"reference_cost_updated_at"?: string | null,"reference_unit_cost"?: number | null,"tracks_expiration"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "base_unit"?: Database["public"]['Enums']["unit"],"business_id"?: string,"category_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"kind"?: Database["public"]['Enums']["ingredient_kind"],"min_stock"?: number,"name"?: string,"reference_cost_updated_at"?: string | null,"reference_unit_cost"?: number | null,"tracks_expiration"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingredients_business_id_category_id_fkey"
      columns: ["business_id","category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "ingredients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_lots": {
                  Row: {
                    "business_id": string,"created_at": string,"expires_on": string | null,"id": string,"ingredient_id": string,"lot_code": string | null,"purchase_item_id": string | null,"received_at": string,"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"ingredient_id": string,"lot_code"?: string | null,"purchase_item_id"?: string | null,"received_at"?: string,"unit_cost"?: number
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"ingredient_id"?: string,"lot_code"?: string | null,"purchase_item_id"?: string | null,"received_at"?: string,"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_lots_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "inventory_lots_business_id_purchase_item_id_fkey"
      columns: ["business_id","purchase_item_id"]
isOneToOne: false
      referencedRelation: "purchase_items"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"inventory_movements": {
                  Row: {
                    "business_id": string,"created_at": string,"created_by": string | null,"id": string,"ingredient_id": string,"lot_id": string | null,"movement_type": Database["public"]['Enums']["inventory_movement_type"],"occurred_at": string,"quantity": number,"reason": string | null,"reverses_movement_id": string | null,"source_id": string | null,"source_type": Database["public"]['Enums']["movement_source"],"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"ingredient_id": string,"lot_id"?: string | null,"movement_type": Database["public"]['Enums']["inventory_movement_type"],"occurred_at"?: string,"quantity": number,"reason"?: string | null,"reverses_movement_id"?: string | null,"source_id"?: string | null,"source_type": Database["public"]['Enums']["movement_source"],"unit_cost"?: number
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"ingredient_id"?: string,"lot_id"?: string | null,"movement_type"?: Database["public"]['Enums']["inventory_movement_type"],"occurred_at"?: string,"quantity"?: number,"reason"?: string | null,"reverses_movement_id"?: string | null,"source_id"?: string | null,"source_type"?: Database["public"]['Enums']["movement_source"],"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_movements_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_movements_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_movements_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "inventory_movements_business_id_lot_id_fkey"
      columns: ["business_id","lot_id"]
isOneToOne: false
      referencedRelation: "expiring_lots"
      referencedColumns: ["business_id","lot_id"]
    },{
      foreignKeyName: "inventory_movements_business_id_lot_id_fkey"
      columns: ["business_id","lot_id"]
isOneToOne: false
      referencedRelation: "inventory_lot_stock"
      referencedColumns: ["business_id","lot_id"]
    },{
      foreignKeyName: "inventory_movements_business_id_lot_id_fkey"
      columns: ["business_id","lot_id"]
isOneToOne: false
      referencedRelation: "inventory_lots"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "inventory_movements_reverses_movement_id_fkey"
      columns: ["reverses_movement_id"]
isOneToOne: true
      referencedRelation: "inventory_movements"
      referencedColumns: ["id"]
    }
                  ]
                },"order_fulfillments": {
                  Row: {
                    "batch_id": string | null,"business_id": string,"cost": number,"created_at": string,"from_stock_qty": number,"id": string,"order_id": string,"produced_qty": number,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id"?: string | null,"business_id": string,"cost"?: number,"created_at"?: string,"from_stock_qty"?: number,"id"?: string,"order_id": string,"produced_qty"?: number,"product_id": string
                  }
                  Update: {
                    "batch_id"?: string | null,"business_id"?: string,"cost"?: number,"created_at"?: string,"from_stock_qty"?: number,"id"?: string,"order_id"?: string,"produced_qty"?: number,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_fulfillments_business_id_batch_id_fkey"
      columns: ["business_id","batch_id"]
isOneToOne: false
      referencedRelation: "production_batches"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "order_fulfillments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_fulfillments_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "order_fulfillments_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_totals"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "order_fulfillments_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"order_invoices": {
                  Row: {
                    "business_id": string,"cfdi_uuid": string | null,"fiscal_profile_id": string | null,"folio": string | null,"invoice_date": string | null,"invoice_required": boolean,"notes": string | null,"order_id": string,"pac_payload": Json | null,"pac_provider": string | null,"pdf_path": string | null,"series": string | null,"status": Database["public"]['Enums']["invoice_status"],"updated_at": string,"xml_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cfdi_uuid"?: string | null,"fiscal_profile_id"?: string | null,"folio"?: string | null,"invoice_date"?: string | null,"invoice_required"?: boolean,"notes"?: string | null,"order_id": string,"pac_payload"?: Json | null,"pac_provider"?: string | null,"pdf_path"?: string | null,"series"?: string | null,"status"?: Database["public"]['Enums']["invoice_status"],"updated_at"?: string,"xml_path"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"cfdi_uuid"?: string | null,"fiscal_profile_id"?: string | null,"folio"?: string | null,"invoice_date"?: string | null,"invoice_required"?: boolean,"notes"?: string | null,"order_id"?: string,"pac_payload"?: Json | null,"pac_provider"?: string | null,"pdf_path"?: string | null,"series"?: string | null,"status"?: Database["public"]['Enums']["invoice_status"],"updated_at"?: string,"xml_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_invoices_business_id_fiscal_profile_id_fkey"
      columns: ["business_id","fiscal_profile_id"]
isOneToOne: false
      referencedRelation: "customer_fiscal_profiles"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "order_invoices_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_invoices_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "order_invoices_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_totals"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "order_invoices_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "business_id": string,"cost_snapshot": number | null,"discount": number,"id": string,"line_total": number | null,"notes": string | null,"order_id": string,"product_id": string,"product_units": number | null,"quantity": number,"unit_cost_snapshot": number | null,"unit_price": number,"units_per_variant": number,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cost_snapshot"?: number | null,"discount"?: number,"id"?: string,"line_total"?: never,"notes"?: string | null,"order_id": string,"product_id": string,"product_units"?: never,"quantity": number,"unit_cost_snapshot"?: number | null,"unit_price": number,"units_per_variant": number,"variant_id": string
                  }
                  Update: {
                    "business_id"?: string,"cost_snapshot"?: number | null,"discount"?: number,"id"?: string,"line_total"?: never,"notes"?: string | null,"order_id"?: string,"product_id"?: string,"product_units"?: never,"quantity"?: number,"unit_cost_snapshot"?: number | null,"unit_price"?: number,"units_per_variant"?: number,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "order_items_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_totals"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "order_items_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "order_items_business_id_variant_id_fkey"
      columns: ["business_id","variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "order_items_business_id_variant_id_fkey"
      columns: ["business_id","variant_id"]
isOneToOne: false
      referencedRelation: "variant_costs"
      referencedColumns: ["business_id","variant_id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "business_id": string,"cancel_reason": string | null,"cancel_returned_finished_goods": boolean | null,"cancel_returned_ingredients": boolean | null,"cancelled_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"customer_name": string | null,"delivered_at": string | null,"delivery_at": string | null,"discount": number,"id": string,"notes": string | null,"order_number": number,"produced_at": string | null,"status": Database["public"]['Enums']["order_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cancel_reason"?: string | null,"cancel_returned_finished_goods"?: boolean | null,"cancel_returned_ingredients"?: boolean | null,"cancelled_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name"?: string | null,"delivered_at"?: string | null,"delivery_at"?: string | null,"discount"?: number,"id"?: string,"notes"?: string | null,"order_number": number,"produced_at"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"cancel_reason"?: string | null,"cancel_returned_finished_goods"?: boolean | null,"cancel_returned_ingredients"?: boolean | null,"cancelled_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name"?: string | null,"delivered_at"?: string | null,"delivery_at"?: string | null,"discount"?: number,"id"?: string,"notes"?: string | null,"order_number"?: number,"produced_at"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_business_id_customer_id_fkey"
      columns: ["business_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"business_id": string,"created_at": string,"created_by": string | null,"id": string,"method": Database["public"]['Enums']["payment_method"],"notes": string | null,"order_id": string,"paid_at": string,"reference": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"notes"?: string | null,"order_id": string,"paid_at"?: string,"reference"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"notes"?: string | null,"order_id"?: string,"paid_at"?: string,"reference"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "payments_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_totals"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "payments_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"is_active": boolean,"name": string,"price": number,"product_id": string,"sku": string | null,"units_per_variant": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"price": number,"product_id": string,"sku"?: string | null,"units_per_variant": number,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"price"?: number,"product_id"?: string,"sku"?: string | null,"units_per_variant"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "finished_goods_stock"
      referencedColumns: ["business_id","product_id"]
    },{
      foreignKeyName: "product_variants_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"production_batches": {
                  Row: {
                    "batch_number": number,"business_id": string,"created_by": string | null,"id": string,"ingredient_cost": number,"mode": Database["public"]['Enums']["production_mode"],"notes": string | null,"order_id": string | null,"planned_qty": number,"produced_at": string,"produced_qty": number,"product_id": string,"recipe_snapshot": NonNullable<Json>,"recipe_version_id": string,"status": Database["public"]['Enums']["production_status"],"unit_cost": number,"void_reason": string | null,"voided_at": string | null,"waste_qty": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_number": number,"business_id": string,"created_by"?: string | null,"id"?: string,"ingredient_cost"?: number,"mode": Database["public"]['Enums']["production_mode"],"notes"?: string | null,"order_id"?: string | null,"planned_qty": number,"produced_at"?: string,"produced_qty": number,"product_id": string,"recipe_snapshot": NonNullable<Json>,"recipe_version_id": string,"status"?: Database["public"]['Enums']["production_status"],"unit_cost"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"waste_qty"?: never
                  }
                  Update: {
                    "batch_number"?: number,"business_id"?: string,"created_by"?: string | null,"id"?: string,"ingredient_cost"?: number,"mode"?: Database["public"]['Enums']["production_mode"],"notes"?: string | null,"order_id"?: string | null,"planned_qty"?: number,"produced_at"?: string,"produced_qty"?: number,"product_id"?: string,"recipe_snapshot"?: NonNullable<Json>,"recipe_version_id"?: string,"status"?: Database["public"]['Enums']["production_status"],"unit_cost"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"waste_qty"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "production_batches_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "production_batches_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "production_batches_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "order_totals"
      referencedColumns: ["business_id","order_id"]
    },{
      foreignKeyName: "production_batches_business_id_order_id_fkey"
      columns: ["business_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "production_batches_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "finished_goods_stock"
      referencedColumns: ["business_id","product_id"]
    },{
      foreignKeyName: "production_batches_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "production_batches_business_id_recipe_version_id_fkey"
      columns: ["business_id","recipe_version_id"]
isOneToOne: false
      referencedRelation: "recipe_version_costs"
      referencedColumns: ["business_id","recipe_version_id"]
    },{
      foreignKeyName: "production_batches_business_id_recipe_version_id_fkey"
      columns: ["business_id","recipe_version_id"]
isOneToOne: false
      referencedRelation: "recipe_versions"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"products": {
                  Row: {
                    "business_id": string,"category_id": string | null,"created_at": string,"description": string | null,"id": string,"image_path": string | null,"is_active": boolean,"name": string,"unit_label": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"category_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"name": string,"unit_label"?: string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"category_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"name"?: string,"unit_label"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_business_id_category_id_fkey"
      columns: ["business_id","category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "products_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"purchase_items": {
                  Row: {
                    "business_id": string,"discount": number,"expires_on": string | null,"id": string,"ingredient_id": string,"lot_code": string | null,"package_price": number,"package_qty": number,"packages": number,"presentation": string | null,"purchase_id": string,"purchase_unit": Database["public"]['Enums']["unit"],"subtotal": number | null,"supplier_ingredient_id": string | null,"tax": number | null,"tax_rate": number,"total": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"discount"?: number,"expires_on"?: string | null,"id"?: string,"ingredient_id": string,"lot_code"?: string | null,"package_price": number,"package_qty": number,"packages": number,"presentation"?: string | null,"purchase_id": string,"purchase_unit": Database["public"]['Enums']["unit"],"subtotal"?: never,"supplier_ingredient_id"?: string | null,"tax"?: never,"tax_rate"?: number,"total"?: never
                  }
                  Update: {
                    "business_id"?: string,"discount"?: number,"expires_on"?: string | null,"id"?: string,"ingredient_id"?: string,"lot_code"?: string | null,"package_price"?: number,"package_qty"?: number,"packages"?: number,"presentation"?: string | null,"purchase_id"?: string,"purchase_unit"?: Database["public"]['Enums']["unit"],"subtotal"?: never,"supplier_ingredient_id"?: string | null,"tax"?: never,"tax_rate"?: number,"total"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_items_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "purchase_items_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "purchase_items_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "purchase_items_business_id_purchase_id_fkey"
      columns: ["business_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchase_totals"
      referencedColumns: ["business_id","purchase_id"]
    },{
      foreignKeyName: "purchase_items_business_id_purchase_id_fkey"
      columns: ["business_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "purchase_items_business_id_supplier_ingredient_id_fkey"
      columns: ["business_id","supplier_ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_cheapest_supplier"
      referencedColumns: ["business_id","supplier_ingredient_id"]
    },{
      foreignKeyName: "purchase_items_business_id_supplier_ingredient_id_fkey"
      columns: ["business_id","supplier_ingredient_id"]
isOneToOne: false
      referencedRelation: "supplier_ingredient_latest_price"
      referencedColumns: ["business_id","supplier_ingredient_id"]
    },{
      foreignKeyName: "purchase_items_business_id_supplier_ingredient_id_fkey"
      columns: ["business_id","supplier_ingredient_id"]
isOneToOne: false
      referencedRelation: "supplier_ingredients"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"purchases": {
                  Row: {
                    "business_id": string,"cancel_reason": string | null,"cancelled_at": string | null,"created_at": string,"created_by": string | null,"discount": number,"id": string,"notes": string | null,"purchase_date": string,"received_at": string | null,"received_by": string | null,"reference": string | null,"status": Database["public"]['Enums']["purchase_status"],"supplier_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"discount"?: number,"id"?: string,"notes"?: string | null,"purchase_date"?: string,"received_at"?: string | null,"received_by"?: string | null,"reference"?: string | null,"status"?: Database["public"]['Enums']["purchase_status"],"supplier_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"discount"?: number,"id"?: string,"notes"?: string | null,"purchase_date"?: string,"received_at"?: string | null,"received_by"?: string | null,"reference"?: string | null,"status"?: Database["public"]['Enums']["purchase_status"],"supplier_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchases_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_business_id_supplier_id_fkey"
      columns: ["business_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"recipe_items": {
                  Row: {
                    "business_id": string,"id": string,"ingredient_id": string,"quantity": number,"quantity_base": number,"recipe_version_id": string,"unit": Database["public"]['Enums']["unit"]
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"id"?: string,"ingredient_id": string,"quantity": number,"quantity_base": number,"recipe_version_id": string,"unit": Database["public"]['Enums']["unit"]
                  }
                  Update: {
                    "business_id"?: string,"id"?: string,"ingredient_id"?: string,"quantity"?: number,"quantity_base"?: number,"recipe_version_id"?: string,"unit"?: Database["public"]['Enums']["unit"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_items_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "recipe_items_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "recipe_items_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "recipe_items_business_id_recipe_version_id_fkey"
      columns: ["business_id","recipe_version_id"]
isOneToOne: false
      referencedRelation: "recipe_version_costs"
      referencedColumns: ["business_id","recipe_version_id"]
    },{
      foreignKeyName: "recipe_items_business_id_recipe_version_id_fkey"
      columns: ["business_id","recipe_version_id"]
isOneToOne: false
      referencedRelation: "recipe_versions"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"recipe_versions": {
                  Row: {
                    "activated_at": string | null,"based_on_id": string | null,"business_id": string,"created_at": string,"created_by": string | null,"id": string,"notes": string | null,"recipe_id": string,"status": Database["public"]['Enums']["recipe_version_status"],"version_no": number,"yield_qty": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activated_at"?: string | null,"based_on_id"?: string | null,"business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"recipe_id": string,"status"?: Database["public"]['Enums']["recipe_version_status"],"version_no": number,"yield_qty": number
                  }
                  Update: {
                    "activated_at"?: string | null,"based_on_id"?: string | null,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"recipe_id"?: string,"status"?: Database["public"]['Enums']["recipe_version_status"],"version_no"?: number,"yield_qty"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_versions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_versions_business_id_recipe_id_fkey"
      columns: ["business_id","recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"recipes": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"product_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipes_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipes_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "finished_goods_stock"
      referencedColumns: ["business_id","product_id"]
    },{
      foreignKeyName: "recipes_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"supplier_ingredients": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"ingredient_id": string,"is_active": boolean,"package_qty": number,"presentation": string,"purchase_unit": Database["public"]['Enums']["unit"],"supplier_code": string | null,"supplier_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"ingredient_id": string,"is_active"?: boolean,"package_qty": number,"presentation": string,"purchase_unit": Database["public"]['Enums']["unit"],"supplier_code"?: string | null,"supplier_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"ingredient_id"?: string,"is_active"?: boolean,"package_qty"?: number,"presentation"?: string,"purchase_unit"?: Database["public"]['Enums']["unit"],"supplier_code"?: string | null,"supplier_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "supplier_ingredients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_supplier_id_fkey"
      columns: ["business_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"supplier_prices": {
                  Row: {
                    "base_unit_cost": number,"business_id": string,"id": string,"package_price": number,"purchase_id": string | null,"recorded_at": string,"recorded_by": string | null,"source": Database["public"]['Enums']["price_source"],"supplier_ingredient_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "base_unit_cost": number,"business_id": string,"id"?: string,"package_price": number,"purchase_id"?: string | null,"recorded_at"?: string,"recorded_by"?: string | null,"source"?: Database["public"]['Enums']["price_source"],"supplier_ingredient_id": string
                  }
                  Update: {
                    "base_unit_cost"?: number,"business_id"?: string,"id"?: string,"package_price"?: number,"purchase_id"?: string | null,"recorded_at"?: string,"recorded_by"?: string | null,"source"?: Database["public"]['Enums']["price_source"],"supplier_ingredient_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "supplier_prices_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_prices_business_id_purchase_id_fkey"
      columns: ["business_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchase_totals"
      referencedColumns: ["business_id","purchase_id"]
    },{
      foreignKeyName: "supplier_prices_business_id_purchase_id_fkey"
      columns: ["business_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "supplier_prices_business_id_supplier_ingredient_id_fkey"
      columns: ["business_id","supplier_ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_cheapest_supplier"
      referencedColumns: ["business_id","supplier_ingredient_id"]
    },{
      foreignKeyName: "supplier_prices_business_id_supplier_ingredient_id_fkey"
      columns: ["business_id","supplier_ingredient_id"]
isOneToOne: false
      referencedRelation: "supplier_ingredient_latest_price"
      referencedColumns: ["business_id","supplier_ingredient_id"]
    },{
      foreignKeyName: "supplier_prices_business_id_supplier_ingredient_id_fkey"
      columns: ["business_id","supplier_ingredient_id"]
isOneToOne: false
      referencedRelation: "supplier_ingredients"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "address": string | null,"business_id": string,"contact_person": string | null,"created_at": string,"email": string | null,"id": string,"is_active": boolean,"legal_name": string | null,"name": string,"notes": string | null,"phone": string | null,"tax_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"business_id": string,"contact_person"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"legal_name"?: string | null,"name": string,"notes"?: string | null,"phone"?: string | null,"tax_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"business_id"?: string,"contact_person"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"legal_name"?: string | null,"name"?: string,"notes"?: string | null,"phone"?: string | null,"tax_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppliers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"variant_packaging": {
                  Row: {
                    "business_id": string,"id": string,"ingredient_id": string,"quantity": number,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"id"?: string,"ingredient_id": string,"quantity": number,"variant_id": string
                  }
                  Update: {
                    "business_id"?: string,"id"?: string,"ingredient_id"?: string,"quantity"?: number,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "variant_packaging_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "variant_packaging_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "variant_packaging_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "variant_packaging_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "variant_packaging_business_id_variant_id_fkey"
      columns: ["business_id","variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "variant_packaging_business_id_variant_id_fkey"
      columns: ["business_id","variant_id"]
isOneToOne: false
      referencedRelation: "variant_costs"
      referencedColumns: ["business_id","variant_id"]
    }
                  ]
                }
          }
          Views: {
            "expiring_lots": {
                  Row: {
                    "business_id": string,"days_left": number | null,"expires_on": string | null,"ingredient_id": string,"ingredient_name": string,"lot_code": string | null,"lot_id": string,"quantity": number | null,"received_at": string,"unit_cost": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "inventory_lots_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"finished_goods_stock": {
                  Row: {
                    "business_id": string,"name": string,"product_id": string,"quantity": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "products_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredient_cheapest_supplier": {
                  Row: {
                    "base_unit_cost": number,"business_id": string,"ingredient_id": string,"package_price": number,"package_qty": number,"presentation": string,"price_updated_at": string,"purchase_unit": Database["public"]['Enums']["unit"],"source": Database["public"]['Enums']["price_source"],"supplier_id": string,"supplier_ingredient_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "supplier_ingredients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_supplier_id_fkey"
      columns: ["business_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"ingredient_current_cost": {
                  Row: {
                    "business_id": string,"cost_source": string | null,"ingredient_id": string,"unit_cost": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "ingredients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredient_stock": {
                  Row: {
                    "base_unit": Database["public"]['Enums']["unit"],"business_id": string,"ingredient_id": string,"is_active": boolean,"is_low_stock": boolean | null,"kind": Database["public"]['Enums']["ingredient_kind"],"min_stock": number,"name": string,"quantity": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "ingredients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_lot_stock": {
                  Row: {
                    "business_id": string,"expires_on": string | null,"ingredient_id": string,"lot_code": string | null,"lot_id": string,"quantity": number | null,"received_at": string,"unit_cost": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "inventory_lots_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "inventory_lots_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"order_balances": {
                  Row: {
                    "balance": number | null,"business_id": string,"customer_id": string | null,"customer_name": string | null,"order_id": string,"order_number": number,"order_status": Database["public"]['Enums']["order_status"],"paid": number | null,"payment_status": Database["public"]['Enums']["payment_status"] | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_business_id_customer_id_fkey"
      columns: ["business_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"order_totals": {
                  Row: {
                    "business_id": string,"cost": number | null,"discount": number,"order_id": string,"subtotal": number | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"purchase_totals": {
                  Row: {
                    "business_id": string,"discount": number,"items_subtotal": number | null,"purchase_id": string,"tax": number | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "purchases_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_version_costs": {
                  Row: {
                    "batch_cost": number | null,"business_id": string,"has_missing_costs": boolean | null,"product_id": string,"recipe_version_id": string,"status": Database["public"]['Enums']["recipe_version_status"],"unit_cost": number | null,"version_no": number,"yield_qty": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "recipe_versions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"supplier_ingredient_latest_price": {
                  Row: {
                    "base_unit_cost": number,"business_id": string,"ingredient_id": string,"package_price": number,"package_qty": number,"presentation": string,"price_updated_at": string,"purchase_unit": Database["public"]['Enums']["unit"],"source": Database["public"]['Enums']["price_source"],"supplier_id": string,"supplier_ingredient_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "supplier_ingredients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_current_cost"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredient_stock"
      referencedColumns: ["business_id","ingredient_id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_ingredient_id_fkey"
      columns: ["business_id","ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "supplier_ingredients_business_id_supplier_id_fkey"
      columns: ["business_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"variant_costs": {
                  Row: {
                    "business_id": string,"contribution_margin": number | null,"name": string,"packaging_cost": number | null,"price": number,"product_cost": number | null,"product_id": string,"total_cost": number | null,"units_per_variant": number,"variant_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "product_variants_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "finished_goods_stock"
      referencedColumns: ["business_id","product_id"]
    },{
      foreignKeyName: "product_variants_business_id_product_id_fkey"
      columns: ["business_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["business_id","id"]
    }
                  ]
                }
          }
          Functions: {
            "convert_qty":
{ Args: { "from_unit": Database["public"]['Enums']["unit"],"qty": number,"to_unit": Database["public"]['Enums']["unit"] }; Returns: number
                           },
"unit_dimension_of":
{ Args: { "u": Database["public"]['Enums']["unit"] }; Returns: Database["public"]['Enums']["unit_dimension"]
                           },
"unit_factor":
{ Args: { "u": Database["public"]['Enums']["unit"] }; Returns: number
                           }
          }
          Enums: {
            "category_kind": "product"|"ingredient"|"expense","fg_movement_type": "production_in"|"order_out"|"order_return"|"adjustment_in"|"adjustment_out"|"waste"|"reversal","ingredient_kind": "ingredient"|"packaging","inventory_movement_type": "purchase_receipt"|"production_consumption"|"packaging_consumption"|"adjustment_in"|"adjustment_out"|"waste"|"return_to_supplier"|"reversal"|"other_in"|"other_out","invoice_status": "not_requested"|"pending"|"invoiced"|"cancelled","member_role": "owner"|"admin"|"staff","member_status": "active"|"invited"|"disabled","movement_source": "purchase"|"production_batch"|"order"|"adjustment"|"order_cancellation"|"order_edit","order_status": "pending"|"produced"|"delivered"|"cancelled","payment_method": "cash"|"transfer","payment_status": "unpaid"|"partial"|"paid","price_source": "manual"|"purchase","production_mode": "advance"|"order","production_status": "completed"|"voided","purchase_status": "pending"|"received"|"cancelled","recipe_version_status": "draft"|"active"|"archived","unit": "g"|"kg"|"ml"|"l"|"pcs","unit_dimension": "mass"|"volume"|"count"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "app": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "category_kind": ["product", "ingredient", "expense"],"fg_movement_type": ["production_in", "order_out", "order_return", "adjustment_in", "adjustment_out", "waste", "reversal"],"ingredient_kind": ["ingredient", "packaging"],"inventory_movement_type": ["purchase_receipt", "production_consumption", "packaging_consumption", "adjustment_in", "adjustment_out", "waste", "return_to_supplier", "reversal", "other_in", "other_out"],"invoice_status": ["not_requested", "pending", "invoiced", "cancelled"],"member_role": ["owner", "admin", "staff"],"member_status": ["active", "invited", "disabled"],"movement_source": ["purchase", "production_batch", "order", "adjustment", "order_cancellation", "order_edit"],"order_status": ["pending", "produced", "delivered", "cancelled"],"payment_method": ["cash", "transfer"],"payment_status": ["unpaid", "partial", "paid"],"price_source": ["manual", "purchase"],"production_mode": ["advance", "order"],"production_status": ["completed", "voided"],"purchase_status": ["pending", "received", "cancelled"],"recipe_version_status": ["draft", "active", "archived"],"unit": ["g", "kg", "ml", "l", "pcs"],"unit_dimension": ["mass", "volume", "count"]
          }
        }
} as const
