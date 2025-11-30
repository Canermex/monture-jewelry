# Complete Workflow: CGTrader Scraper → Supabase → Web App

This document explains how to connect the Python scraper to your Bolt.new web application.

## Architecture Overview

```
┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐
│  Python Scraper  │────────>│     Supabase     │<────────│   Web App        │
│  (Your Computer) │  Writes │     Database     │  Reads  │   (Bolt.new)     │
└──────────────────┘         └──────────────────┘         └──────────────────┘
     Uses Selenium                Central DB                 React Frontend
     Extracts 12+ imgs           Stores Everything           Displays Data
```

## What Changed in the Web App

### 1. **Image Gallery Modal**
- Click any model card image to open full-screen gallery
- Navigate through ALL images (not just 3)
- Thumbnail strip at bottom
- Left/Right arrow navigation
- Image counter (e.g., "3 / 12")

### 2. **Photos Array Support**
- Database stores ALL images in `photos` JSONB array
- First 3 images still in `foto1_url`, `foto2_url`, `foto3_url` for compatibility
- Gallery reads from `photos` array when available

### 3. **Better Visual Indicators**
- Hover effect shows "12 images" count
- Image icon appears on hover
- Smooth transitions

## Step-by-Step Connection Guide

### Step 1: Get Your Supabase Credentials

Your credentials are in the `.env` file in this project:

```bash
cat .env
```

You'll see:
```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...
```

**Copy both values** - you'll need them for the Python scraper.

### Step 2: Download and Setup Python Scraper

1. Download `cgtrader_scraper.py` from this project
2. Save it to a folder on your computer
3. Open Terminal/Command Prompt in that folder
4. Install dependencies:

```bash
pip install selenium webdriver-manager supabase pillow requests beautifulsoup4
```

### Step 3: Create Credentials File (Optional but Recommended)

Create a file named `.env` in the same folder as the scraper:

```bash
# On Mac/Linux
echo "VITE_SUPABASE_URL=https://your-url.supabase.co" > .env
echo "VITE_SUPABASE_ANON_KEY=your-key-here" >> .env

# On Windows (PowerShell)
@"
VITE_SUPABASE_URL=https://your-url.supabase.co
VITE_SUPABASE_ANON_KEY=your-key-here
"@ | Out-File -Encoding ASCII .env
```

Replace with your actual values from Step 1.

### Step 4: Run the Scraper

```bash
python cgtrader_scraper.py
```

**If you created the .env file:** The scraper will automatically use those credentials.

**If you didn't create .env:** The scraper will prompt you to enter them.

### Step 5: Paste CGTrader URL

When prompted:
```
Enter CGTrader model URL:
```

Paste the full URL, for example:
```
https://www.cgtrader.com/3d-print-models/jewelry/rings/cocktail-ring-d94b732e-c669-4658-a039-8d104e5a4c10
```

### Step 6: Wait for Scraping

The scraper will:
1. Open Chrome (in headless mode - you won't see it)
2. Load the page
3. Wait for JavaScript to execute
4. Extract ALL images (12+)
5. Extract specifications
6. Analyze for stones
7. Upload everything to Supabase

You'll see output like:
```
================================================================================
🔍 SCRAPING: https://www.cgtrader.com/...
================================================================================

📥 Loading page...
📊 Extracting model information...
🖼️  Extracting ALL images...
✅ Found 12 images
📝 Extracting description and specs...
💎 Analyzing stone requirements...

📤 Uploading to Supabase database...
   ✅ Created STL record: 45
   ✅ Created 3 stone requirements

================================================================================
✅ SUCCESS!
   Database ID: 45
   Images saved: 12
   Stone requirements: 3
================================================================================
```

### Step 7: View in Web App

1. Go to your Bolt.new app URL
2. Navigate to "STL Models" section
3. You'll see the new model with **all 12 images**!
4. Click the image to open the gallery
5. Navigate through all images

## Data Flow Explanation

### What the Python Scraper Does

```python
# 1. Extracts basic info
{
  "title": "Cocktail ring 3D print model",
  "model_number": "Cocktail",
  "author": "Designer Name",
  "url": "https://cgtrader.com/..."
}

# 2. Extracts ALL images
images = [
  "https://img-new.cgtrader.com/.../image1.webp",  # Main view
  "https://img-new.cgtrader.com/.../image2.webp",  # Top view
  "https://img-new.cgtrader.com/.../image3.webp",  # Side view
  ... (up to 12+ images)
]

# 3. Extracts specifications
{
  "ring_size": "7",
  "band_width": 2.5,
  "weight_4k": 3.2,
  "weight_8k": 4.1,
  "weight_10k": 4.8
}

# 4. Analyzes stones
stones = [
  {
    "stone_type": "RUBY",
    "shape": "OVAL",
    "quantity": 1,
    "position": "Center"
  },
  {
    "stone_type": "DIAMOND",
    "shape": "ROUND",
    "quantity": 48,
    "position": "Halo"
  }
]

# 5. Uploads to Supabase
supabase.table('stl_files').insert({
  model_number: "Cocktail",
  description: "...",
  foto1_url: images[0],  # First image for quick display
  foto2_url: images[1],  # Second image
  foto3_url: images[2],  # Third image
  photos: images,        # ALL images in JSONB array ← IMPORTANT!
  ring_size: "7",
  band_width: 2.5,
  ...
})

supabase.table('stl_stone_requirements').insert(stones)
```

### What the Web App Does

```typescript
// 1. Loads data from Supabase
const { data } = await supabase
  .from('stl_files')
  .select('*');

// 2. Displays model card with first image
<img src={file.foto1_url} />

// 3. When user clicks, opens gallery with ALL images
{file.photos.map((photo, index) => (
  <img src={photo} />  // Shows all 12+ images
))}

// 4. User can navigate through all images
// 5. User can see all specs and stone requirements
```

## Database Schema

### `stl_files` Table

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| model_number | text | Model identifier |
| description | text | Full description |
| foto1_url | text | First image (for quick display) |
| foto2_url | text | Second image |
| foto3_url | text | Third image |
| **photos** | **jsonb** | **Array of ALL image URLs** ← Key field |
| stl_file_url | text | CGTrader page URL |
| ring_size | text | Ring size |
| band_width | numeric | Band width in mm |
| weight_4k | numeric | 4K gold weight |
| weight_8k | numeric | 8K gold weight |
| weight_10k | numeric | 10K gold weight |
| main_stone_shape | text | Main stone shape |
| main_stone_count | integer | Number of main stones |
| created_at | timestamp | When created |

### `stl_stone_requirements` Table

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| stl_file_id | uuid | Foreign key to stl_files |
| stone_type | text | DIAMOND, RUBY, etc. |
| shape | text | ROUND, OVAL, etc. |
| quantity | integer | Number of stones |
| position | text | Center, Halo, Accent |
| size | text | Dimensions |
| carat_weight | numeric | Weight in carats |

## Troubleshooting

### "Only 2 images extracted"

**Cause:** CGTrader page didn't fully load before scraping.

**Fix:** Increase wait time in scraper:
```python
# In _extract_all_images method
time.sleep(5)  # Instead of time.sleep(3)
```

### "No images in web app gallery"

**Check:** Does the `photos` field have data in Supabase?

1. Go to Supabase Dashboard
2. Open `stl_files` table
3. Check the `photos` column
4. Should be an array like: `["url1", "url2", ...]`

**If empty:** Re-run the scraper - it will create a new record.

### "Images not loading in gallery"

**Check:** Are the URLs valid?

1. Copy an image URL from the `photos` array
2. Paste it in browser
3. If image doesn't load, CGTrader may have changed URLs

### "Scraper fails to connect to Supabase"

**Check credentials:**
```bash
# Test connection
python -c "from supabase import create_client; client = create_client('YOUR_URL', 'YOUR_KEY'); print('Connected!')"
```

## Advanced Usage

### Scrape Multiple Models

Create `urls.txt`:
```
https://www.cgtrader.com/model1
https://www.cgtrader.com/model2
https://www.cgtrader.com/model3
```

Modify scraper:
```python
with open('urls.txt', 'r') as f:
    urls = f.read().splitlines()

for url in urls:
    print(f"\n\nScraping: {url}")
    result = scraper.scrape_model(url)
    if result['success']:
        print(f"✅ Saved as ID: {result['database_id']}")
    else:
        print(f"❌ Failed: {result['error']}")
    time.sleep(10)  # Be nice to CGTrader servers
```

### Export Data

After scraping, export from Supabase:

```python
# Get all scraped models
result = supabase.table('stl_files').select('*').execute()

# Save to JSON
import json
with open('all_models.json', 'w') as f:
    json.dump(result.data, f, indent=2)
```

## Summary

✅ **Python scraper runs on YOUR computer** (not in Bolt.new)
✅ **Scraper extracts ALL images** using Selenium
✅ **Data uploads to Supabase** automatically
✅ **Web app displays everything** with image gallery
✅ **You can scrape unlimited models** - they all go to the same database

**Workflow:**
1. Run scraper locally
2. Scraper → Supabase
3. View in Bolt.new app
4. Repeat for more models

That's it! Your CGTrader scraper is now fully integrated with your Bolt.new jewelry management system.
