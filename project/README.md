# Jewelry Management System with CGTrader Integration

A complete jewelry management system with CGTrader scraping capabilities, stone requirement tracking, and order management.

## 🎯 What This System Does

### Web Application (This Bolt.new Project)
- **Manage STL Models**: View and organize jewelry designs
- **Track Stone Requirements**: Detailed stone specifications for each model
- **Manage Orders**: Create and track jewelry orders
- **Inventory Management**: Track loose stones and match them to orders
- **Image Galleries**: View all angles of each jewelry piece (12+ images!)

### Python Scraper (Run Locally)
- **Extract ALL Images**: Gets all carousel thumbnails from CGTrader (not just 2!)
- **Extract Specifications**: Ring size, band width, metal weights, etc.
- **Analyze Stones**: Automatically detects stone types and requirements
- **Direct Upload**: Sends everything directly to your Supabase database
- **Full Automation**: Uses Selenium to handle JavaScript-loaded content

## 🚀 Quick Start

### 1. Using the Web App (Already Running)

The web app is already deployed and running. Navigate to:
- **Dashboard**: Overview of everything
- **STL Models**: View all scraped models with full image galleries
- **Orders**: Create and manage jewelry orders
- **Loose Stones**: Track your stone inventory

### 2. Setting Up the Local Scraper

**Why run locally?** CGTrader loads images via JavaScript after the page loads. Edge functions can't execute JavaScript, so we need Selenium running on your computer to properly extract all 12+ images.

**Files you need:**
- `cgtrader_scraper.py` - The main scraper script
- `SCRAPER_INSTRUCTIONS.md` - Detailed setup guide
- `COMPLETE_WORKFLOW.md` - How everything connects

**Quick setup:**

```bash
# 1. Install Python dependencies
pip install selenium webdriver-manager supabase pillow requests beautifulsoup4

# 2. Run the scraper
python cgtrader_scraper.py

# 3. Enter your Supabase credentials (from .env file)
# 4. Paste CGTrader URL
# 5. Wait for scraping
# 6. View results in web app!
```

See `SCRAPER_INSTRUCTIONS.md` for detailed installation steps.

## 📊 How It All Connects

```
┌─────────────────────────────────────────────────────────────┐
│                   YOUR WORKFLOW                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Find jewelry on CGTrader                                │
│     └─> Copy URL                                            │
│                                                              │
│  2. Run Python scraper on your computer                     │
│     ├─> Opens Chrome (headless)                             │
│     ├─> Waits for JavaScript to load                        │
│     ├─> Extracts ALL 12+ images                             │
│     ├─> Extracts specs and stones                           │
│     └─> Uploads to Supabase                                 │
│                                                              │
│  3. View in Bolt.new web app                                │
│     ├─> See model with all images                           │
│     ├─> Click to open gallery                               │
│     ├─> Navigate through all 12+ images                     │
│     └─> See stone requirements                              │
│                                                              │
│  4. Create orders using scraped models                      │
│     ├─> Select model                                        │
│     ├─> Stone requirements auto-populated                   │
│     └─> Match with loose stones from inventory              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 🗂️ Project Structure

```
jewelry-management-system/
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx           # Main dashboard
│   │   ├── StlFilesManager.tsx     # Model library with image galleries
│   │   ├── OrdersManager.tsx       # Order management
│   │   └── LooseStonesManager.tsx  # Stone inventory
│   ├── lib/
│   │   ├── supabase.ts            # Database client
│   │   ├── database.types.ts      # TypeScript types
│   │   └── stoneMatching.ts       # Stone matching algorithm
│   └── App.tsx                    # Main app
├── supabase/
│   ├── migrations/                # Database schema
│   └── functions/
│       └── analyze-stl-url/       # Edge function (limited - use Python instead)
├── cgtrader_scraper.py            # ⭐ Python scraper (run locally)
├── SCRAPER_INSTRUCTIONS.md        # ⭐ Setup guide
├── COMPLETE_WORKFLOW.md           # ⭐ How everything connects
└── README.md                      # This file
```

## 🎨 Key Features

### Image Gallery
- **Full-screen modal** with navigation
- **Thumbnail strip** for quick navigation
- **Image counter** (e.g., "5 / 12")
- **Keyboard support** (arrow keys)
- **Mobile responsive**

### Smart Stone Matching
- Automatically matches loose stones to order requirements
- Considers stone type, shape, and size
- Shows availability before creating orders
- Prevents over-allocation

### Complete Order Tracking
- Create orders from scraped models
- Track customer information
- Monitor stone allocation
- Update order status

## 🔧 Database Schema

### Core Tables

**stl_files** - Jewelry models
- Basic info (model_number, description)
- First 3 image URLs (foto1_url, foto2_url, foto3_url)
- **photos** (JSONB array) - ALL images! ← This is where the magic happens
- Specifications (ring_size, band_width, weights)
- Stone details (main_stone_shape, main_stone_count)

**stl_stone_requirements** - Stone requirements per model
- Links to stl_files
- Stone type (DIAMOND, RUBY, SAPPHIRE, etc.)
- Shape (ROUND, OVAL, PRINCESS, etc.)
- Quantity, size, position

**orders** - Customer orders
- Customer info
- Links to stl_files
- Total stone count
- Status tracking

**loose_stones** - Stone inventory
- Stone details
- Available quantity
- Supplier info

**order_stones** - Stone allocation
- Links orders to loose stones
- Tracks quantity used
- Prevents double-allocation

## 📥 Getting Your Supabase Credentials

Your credentials are in the `.env` file:

```bash
# View credentials
cat .env

# You'll see:
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...
```

Copy these for use in the Python scraper.

## 🐛 Troubleshooting

### "Only 2 images instead of 12"
**Cause:** Edge function can't execute JavaScript.
**Solution:** Use the Python scraper instead (runs Selenium locally).

### "Scraper fails to connect"
**Check:** Supabase credentials are correct
```bash
# Test connection
python -c "from supabase import create_client; print('OK!')"
```

### "Images don't load in gallery"
**Check:** The `photos` field in Supabase
1. Open Supabase Dashboard
2. Go to `stl_files` table
3. Check `photos` column contains array of URLs

## 📚 Documentation

- **SCRAPER_INSTRUCTIONS.md** - Complete Python scraper setup guide
- **COMPLETE_WORKFLOW.md** - How scraper connects to web app
- **API_DOCUMENTATION.md** - (If you added API docs)

## 🎯 Next Steps

1. **Download Python scraper**
   - Get `cgtrader_scraper.py`
   - Read `SCRAPER_INSTRUCTIONS.md`

2. **Install dependencies**
   ```bash
   pip install selenium webdriver-manager supabase pillow requests beautifulsoup4
   ```

3. **Run first scrape**
   ```bash
   python cgtrader_scraper.py
   ```

4. **View results**
   - Open web app
   - Go to STL Models
   - Click any image to see full gallery!

## 💡 Tips

- **Be respectful**: Add delays between scrapes (`time.sleep(10)`)
- **Check robots.txt**: Make sure scraping is allowed
- **Save locally**: Consider downloading images to your server
- **Batch processing**: Scrape multiple models overnight

## 🤝 Support

If you encounter issues:
1. Check `SCRAPER_INSTRUCTIONS.md` troubleshooting section
2. Verify Supabase credentials
3. Make sure Chrome is installed (for Selenium)
4. Try running browser in non-headless mode to see what's happening

## 📝 License

This is a private project for jewelry business management.

---

**Ready to start?**

1. Download `cgtrader_scraper.py`
2. Read `SCRAPER_INSTRUCTIONS.md`
3. Run your first scrape!

Your jewelry management system is ready to handle unlimited CGTrader models with full image galleries! 🎉
