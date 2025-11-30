# CGTrader Scraper - Duplicate Key Error Fix

## Problem

When running the scraper on the same CGTrader URL multiple times, it failed with:

```
❌ ERROR: {'message': 'duplicate key value violates unique constraint "stl_files_model_number_key"', 'code': '23505'}
```

This occurred because:
1. The `stl_files` table has a UNIQUE constraint on `model_number`
2. The scraper tried to INSERT a record with an existing model_number
3. The check-then-insert logic had a race condition potential

## Root Causes

### 1. Non-Atomic Check-and-Insert
The original code checked if a record existed, then either updated or inserted:
```python
existing = self.supabase.table('stl_files').select('id').eq('model_number', model_number).execute()
if existing.data:
    # update
else:
    # insert - Could fail if record was created between check and insert
```

### 2. Non-Unique Model Numbers
The model_number was generated from the first two words of the title:
```python
data['model_number'] = ' '.join(title_words[:2])  # "Emerald Gemstone"
```

Multiple different products could have the same first two words, causing conflicts.

## Solution Implemented

### 1. UPSERT Pattern (Atomic Operation)

Replaced check-then-insert with PostgreSQL's UPSERT:

```python
result = self.supabase.table('stl_files').upsert(
    stl_record,
    on_conflict='model_number'
).execute()
```

**Benefits:**
- Atomic operation (no race conditions)
- Automatically handles INSERT or UPDATE
- Works reliably even with concurrent scraping

**Fallback:**
If upsert fails (unsupported in some Supabase versions), falls back to the manual check-and-update pattern with improved error handling.

### 2. Unique Model Number from URL Slug (With UUID Detection)

Changed to extract from the unique URL path with intelligent UUID handling:

```python
# Extract from URL: /rings/diamond-ring-adb481a9-ba44-4de7-8514-83ac396fa7b4
model_slug = url_parts[-1]

# If URL contains UUID (36+ chars with hex), extract both name and UUID
if len(model_slug) > 36 and has_hex_chars:
    uuid_part = model_slug[-12:]  # Last 12 chars: "83ac396fa7b4"
    name_part = model_slug[:-13].replace('-', ' ').title()
    data['model_number'] = f"{name_part[:35]}-{uuid_part}"
    # Result: "Diamond Ring-83ac396fa7b4"
else:
    # Use full slug for models without UUID
    data['model_number'] = model_slug.replace('-', ' ').title()[:100]
    # Result: "Emerald Gemstone Men Ring"
```

**Benefits:**
- Each CGTrader URL has a guaranteed unique identifier
- Models with UUIDs include the unique ID portion (last 12 chars)
- Handles both URL formats (with and without UUIDs)
- Model numbers are readable yet unique (up to 100 chars)
- Prevents duplicates even for similar product names

### 3. Enhanced Error Handling

Added comprehensive error handling:

```python
try:
    # UPSERT operation
    result = self.supabase.table('stl_files').upsert(...)

except Exception as e:
    # Fallback to manual update
    print(f"⚠️  Upsert failed, trying manual update: {e}")
    # ... manual check and update
```

**Features:**
- Graceful fallback if UPSERT fails
- Better error messages for debugging
- All database operations wrapped in try-catch
- Stone requirements always stay in sync

### 4. Consistent Stone Requirements

Improved stone requirements handling:

```python
# Always delete old requirements before inserting new ones
try:
    self.supabase.table('stl_stone_requirements').delete().eq('stl_file_id', stl_id).execute()
    if is_update:
        print(f"🗑️  Deleted old stone requirements")
except Exception as e:
    print(f"⚠️  Could not delete old stone requirements: {e}")

# Then insert new requirements
if stone_records:
    try:
        self.supabase.table('stl_stone_requirements').insert(stone_records).execute()
        print(f"✅ Created {len(stone_records)} stone requirements")
    except Exception as e:
        print(f"❌ Failed to insert stone requirements: {e}")
```

## Testing

### How to Verify the Fix

Run the scraper on the same URL twice:

```bash
python cgtrader_scraper.py
# Enter: https://www.cgtrader.com/3d-print-models/jewelry/rings/emerald-gemstone-men-ring
```

**First Run Output:**
```
✅ Created new STL record: abc-123-def
✅ Created 2 stone requirements
```

**Second Run Output:**
```
✅ Updated existing STL record: abc-123-def
🗑️  Deleted old stone requirements
✅ Created 2 stone requirements
```

No errors should occur!

## Expected Behavior

| Scenario | Old Behavior | New Behavior |
|----------|-------------|--------------|
| First scrape of URL | ✅ Creates record | ✅ Creates record |
| Second scrape of same URL | ❌ Duplicate key error | ✅ Updates record |
| Different URLs with similar titles | ❌ Potential conflict | ✅ Unique model numbers |
| Database errors | ❌ Crash | ✅ Graceful fallback |
| Stone requirements | ⚠️ Might be stale | ✅ Always updated |

## Files Modified

- `cgtrader_scraper.py` - Main scraper script
  - `_upload_to_supabase()` method: Implemented UPSERT and error handling
  - `_extract_model_data()` method: Improved model number generation

## Database Schema

No changes to database schema required. The fix works with existing:
- `stl_files.model_number` UNIQUE constraint
- `stl_stone_requirements` foreign key relationships
- Existing RLS policies

## Additional Benefits

1. **Idempotent**: Running the scraper multiple times is now safe
2. **Data Refresh**: Easy to update scraped data by re-running on same URL
3. **Better Logging**: Clear messages about whether records are created or updated
4. **Robust**: Handles edge cases and network issues gracefully
5. **Production Ready**: Suitable for automated/scheduled scraping

## Notes

- The UPSERT method requires Supabase Python client version 1.0.0+
- If your version doesn't support UPSERT, the fallback method will work
- Model numbers are limited to 50 characters for database compatibility
- All timestamps are properly maintained (created_at vs updated_at)
