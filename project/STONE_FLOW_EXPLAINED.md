# Stone Flow - Complete Explanation

## Overview
This document explains **where stones come from**, **when they are saved**, and **how they flow** through the system.

---

## 1. WHERE DO STONES COME FROM?

Stones come from **THREE main sources**:

### A) Manual Entry by Admin
- **Location**: Dashboard → "Loose Stones Inventory" tab
- **How**: Click the "+ Add Stone" button
- **What happens**: Opens `LooseStoneForm` component where you manually enter:
  - Stone type (Diamond, Ruby, Sapphire, etc.)
  - Shape (Round, Oval, Marquise, etc.)
  - Size (length × width × height in mm)
  - Color, Clarity, Carat Weight
  - Price per carat / Total price
  - Queen ID (tracking number)
  - Barcode
  - Photo (can upload or capture with camera)
  - Status (Available, Reserved, Used, On Hand)

### B) Web Scraping (Automated Import)
- **Location**: Dashboard → "Model Scraper" tab
- **How**: Enter a URL from jewelry websites (CGTrader, TurboSquid, eBay)
- **What happens**:
  - The scraper extracts stone information from product descriptions
  - Uses AI/parsing to identify stone types, sizes, counts
  - Can automatically populate the loose stones inventory

### C) STL File Analysis (AI Detection)
- **Location**: When uploading 3D models (STL files)
- **How**: Upload a 3D jewelry model
- **What happens**:
  - AI analyzes the geometry
  - Detects stone positions (prongs, bezels, etc.)
  - Suggests stone types, sizes, and quantities
  - Creates stone requirements that can be matched with inventory

---

## 2. WHERE ARE STONES SAVED?

### Database Table: `loose_stones`

**Location**: Supabase database → `loose_stones` table

**When saved**: Line 575 in `LooseStoneForm.tsx`
```typescript
const { error } = await supabase
  .from('loose_stones')
  .insert([stoneData]);
```

**Data saved includes**:
- `id` - Unique identifier (auto-generated)
- `queen_id` - Your tracking number
- `stone_type` - Type of stone (DIAMOND, RUBY, etc.)
- `shape` - Cut shape (ROUND, OVAL, etc.)
- `size` - Dimensions in format "5mm * 5mm * 3mm"
- `color` - Color grade (D, E, F, G, etc.)
- `clarity` - Clarity grade (FL, IF, VVS1, etc.)
- `carat_weight` - Weight in carats
- `quantity` - How many stones you have
- `quantity_reserved` - How many are reserved in orders
- `photo_url` - Link to stone image
- `price_per_ct` - Price per carat
- `total_price` - Total price
- `status` - AVAILABLE, RESERVED, USED, or ON_HAND
- `barcode` - Barcode for tracking
- `fecha_alta` - Date added
- `created_at` - Auto timestamp

---

## 3. HOW ARE STONES USED IN WORKSHOP ORDERS?

### Step-by-Step Flow:

#### Step 1: Create Workshop Order
- **Location**: Dashboard → "Create Workshop Order" button
- **Component**: `CreateOrderForm.tsx`

#### Step 2: Select 3D Model
- Choose a 3D model (STL file) for the jewelry piece
- The model may already have stone requirements from AI analysis

#### Step 3: Assign Stones (TWO METHODS)

**Method A: From Inventory**
- Click "Assign from Inventory" button
- Opens `StoneInventorySelector` component
- Shows all AVAILABLE stones from `loose_stones` table
- Select stones that match your requirements
- **Stored in**: `item.assignedStones` array (in memory, not yet saved)

**Method B: Manual Entry**
- Click "Add Manual Stone" button
- Enter stone details manually without linking to inventory
- Useful for stones you'll buy later or temporary requirements
- **Stored in**: `item.assignedStones` array (in memory, not yet saved)

#### Step 4: Submit Order
When you click "Create Order" button, THREE things happen:

**A) Workshop Order Created** (Line 355-369)
```typescript
const { data: order } = await supabase
  .from('workshop_orders')
  .insert({
    order_number: orderNumber,
    operation_number: operationNumber,
    workshop_id: selectedWorkshop,
    // ... other fields
  });
```

**B) Stones Saved to Order** (Line 420-423)
```typescript
await supabase
  .from('workshop_order_stones')
  .insert(allStones);
```

This creates records in `workshop_order_stones` table with:
- `order_id` - Links to the workshop order
- `order_item_id` - Links to specific order item
- `stone_id` - Links to `loose_stones` table (if from inventory)
- `stone_type`, `shape`, `size`, `quantity` - Stone specifications
- `position` - Where stone goes on the piece
- `carat_weight`, `price_per_carat`, `total_price` - Pricing info

**C) Inventory Updated** (Line 426-442)
```typescript
// For stones from inventory, mark as reserved
await supabase
  .from('loose_stones')
  .update({
    quantity_reserved: (currentStone.quantity_reserved || 0) + stone.quantity
  })
  .eq('id', stone.stone_id);
```

---

## 4. TRACKING STONE STATUS

### Status Lifecycle:

1. **AVAILABLE** (Initial state)
   - Stone is in inventory
   - Can be assigned to orders
   - `quantity_reserved = 0`

2. **RESERVED** (When assigned to order)
   - Stone is assigned to a workshop order
   - Still physically in your inventory
   - `quantity_reserved` increases
   - Formula: `available_quantity = quantity - quantity_reserved`

3. **USED** (After order completion)
   - Stone was used in finished jewelry
   - No longer available
   - Status changed to USED manually or automatically

4. **ON_HAND** (Special status)
   - Stone is physically with you
   - Not yet formally entered in system

---

## 5. COMPLETE DATA FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────┐
│  STONE ENTRY POINTS                                 │
├─────────────────────────────────────────────────────┤
│                                                     │
│  1. Manual Entry     2. Web Scraper    3. AI/STL   │
│     └─────────┬─────────────┬─────────────┘        │
│               ▼             ▼                       │
│         LooseStoneForm.tsx                          │
│               │                                     │
│               ▼                                     │
│    ┌────────────────────┐                          │
│    │  Database Table:   │                          │
│    │  loose_stones      │                          │
│    └────────────────────┘                          │
│               │                                     │
│               ▼                                     │
│    ┌────────────────────┐                          │
│    │ Inventory Display  │                          │
│    │ (LooseStonesManager)│                         │
│    └────────────────────┘                          │
└─────────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│  WORKSHOP ORDER CREATION                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  CreateOrderForm.tsx                                │
│       │                                             │
│       ├─► Select 3D Model (STL)                     │
│       │                                             │
│       ├─► Assign Stones:                            │
│       │    ├─► From Inventory (StoneInventorySelector)
│       │    └─► Manual Entry                         │
│       │                                             │
│       ▼                                             │
│  Submit Order                                       │
│       │                                             │
│       ├─► 1. Create workshop_orders record          │
│       │                                             │
│       ├─► 2. Insert workshop_order_stones           │
│       │                                             │
│       └─► 3. Update loose_stones.quantity_reserved  │
│                                                     │
└─────────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│  FINAL RESULT                                       │
├─────────────────────────────────────────────────────┤
│                                                     │
│  • Workshop receives order with stone specs         │
│  • Inventory shows reserved quantities              │
│  • Order tracking shows assigned stones             │
│  • System knows which physical stones to use        │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 6. KEY FILES TO UNDERSTAND

1. **LooseStoneForm.tsx** (Lines 490-596)
   - Form to add/edit stones
   - Saves to `loose_stones` table

2. **LooseStonesManager.tsx** (Lines 21-35)
   - Displays all stones in inventory
   - Loads from `loose_stones` table

3. **CreateOrderForm.tsx** (Lines 392-443)
   - Assigns stones to workshop orders
   - Saves to `workshop_order_stones` table
   - Updates `quantity_reserved` in `loose_stones`

4. **StoneInventorySelector.tsx**
   - UI for selecting stones from inventory
   - Filters available stones

---

## 7. IMPORTANT DATABASE TABLES

### `loose_stones`
- Your master inventory of all stones
- Physical stones you own

### `workshop_order_stones`
- Links stones to specific workshop orders
- Can reference inventory stones OR be manual entries

### `workshop_orders`
- The actual orders sent to workshops
- Contains order metadata

### `workshop_order_items`
- Individual items within an order
- Links to STL files

---

## SUMMARY

**Where stones come from**: Manual entry, web scraping, or AI analysis
**When they're saved**: When you submit LooseStoneForm or create workshop order
**How they flow**: Inventory → Assignment → Order → Workshop → Completion

The key is understanding that stones exist in TWO places:
1. **Inventory** (`loose_stones` table) - Your physical stock
2. **Orders** (`workshop_order_stones` table) - Stones assigned to specific jobs
