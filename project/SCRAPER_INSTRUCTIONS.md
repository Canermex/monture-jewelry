# CGTrader Scraper - Local Installation Guide

This guide will help you set up and run the Python scraper on your local machine to extract ALL images from CGTrader and upload them to your Bolt.new Supabase database.

## Prerequisites

- Python 3.8 or higher
- Google Chrome browser installed
- Your Supabase credentials from this project

## Step 1: Install Python (if needed)

### Windows:
1. Download Python from https://www.python.org/downloads/
2. Run installer and **CHECK** "Add Python to PATH"
3. Verify: Open Command Prompt and type `python --version`

### Mac:
```bash
# Using Homebrew
brew install python3

# Verify
python3 --version
```

### Linux:
```bash
sudo apt update
sudo apt install python3 python3-pip
```

## Step 2: Download the Scraper Script

1. Download `cgtrader_scraper.py` from this project
2. Save it to a folder on your computer (e.g., `C:\CGTraderScraper` or `~/cgtrader-scraper`)

## Step 3: Install Required Python Packages

Open Terminal/Command Prompt in the folder where you saved the script:

```bash
# Install all required packages
pip install selenium webdriver-manager supabase pillow requests beautifulsoup4

# Or using pip3 on Mac/Linux
pip3 install selenium webdriver-manager supabase pillow requests beautifulsoup4
```

**This will install:**
- `selenium` - Browser automation
- `webdriver-manager` - Automatic Chrome driver setup
- `supabase` - Database connection
- `pillow` - Image processing
- `requests` - HTTP requests
- `beautifulsoup4` - HTML parsing

## Step 4: Get Your Supabase Credentials

Your credentials are already in this project. You can find them in the `.env` file or use these:

**Supabase URL:**
```
[Check your project's .env file for VITE_SUPABASE_URL]
```

**Supabase Anon Key:**
```
[Check your project's .env file for VITE_SUPABASE_ANON_KEY]
```

## Step 5: Run the Scraper

### Option A: Set Environment Variables (Recommended)

**Windows (Command Prompt):**
```cmd
set VITE_SUPABASE_URL=your_url_here
set VITE_SUPABASE_ANON_KEY=your_key_here
python cgtrader_scraper.py
```

**Windows (PowerShell):**
```powershell
$env:VITE_SUPABASE_URL="your_url_here"
$env:VITE_SUPABASE_ANON_KEY="your_key_here"
python cgtrader_scraper.py
```

**Mac/Linux:**
```bash
export VITE_SUPABASE_URL="your_url_here"
export VITE_SUPABASE_ANON_KEY="your_key_here"
python3 cgtrader_scraper.py
```

### Option B: Enter Credentials When Prompted

Simply run:
```bash
python cgtrader_scraper.py
```

The script will ask for your credentials.

## Step 6: Scrape a Model

When the script runs, it will ask for a CGTrader URL:

```
Enter CGTrader model URL: https://www.cgtrader.com/3d-print-models/jewelry/rings/cocktail-ring-...
```

Paste the full URL and press Enter.

## What the Scraper Does

1. ✅ Opens Chrome browser in headless mode (invisible)
2. ✅ Loads the CGTrader page
3. ✅ Waits for JavaScript to execute
4. ✅ Extracts ALL images (including carousel thumbnails)
5. ✅ Extracts title, description, specifications
6. ✅ Analyzes for stone requirements
7. ✅ Checks if model already exists in database
8. ✅ Creates new record OR updates existing record (upsert)
9. ✅ Displays the database ID

## Expected Output

```
================================================================================
CGTRADER JEWELRY SCRAPER WITH SUPABASE INTEGRATION
================================================================================

🔧 Initializing CGTrader Scraper...
✅ Connected to Supabase
✅ Browser initialized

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
   ✅ Created new STL record: 123
   ✅ Created 3 stone requirements

OR if model already exists:

📤 Uploading to Supabase database...
   ✅ Updated existing STL record: 123
   🗑️  Deleted old stone requirements
   ✅ Created 3 stone requirements

================================================================================
✅ SUCCESS!
   Database ID: 123
   Images saved: 12
   Stone requirements: 3
================================================================================

🔒 Browser closed
```

## Viewing the Data

After scraping:

1. The data is automatically in your Bolt.new app's database
2. Go to your web app
3. Navigate to "STL Files Manager"
4. Find the model by ID or name
5. You'll see ALL 12+ images!

## Troubleshooting

### Error: "Chrome driver not found"
**Solution:** The script downloads it automatically. If it fails:
```bash
pip install --upgrade webdriver-manager
```

### Error: "ModuleNotFoundError"
**Solution:** Install missing package:
```bash
pip install [missing_package_name]
```

### Error: "Connection refused"
**Solution:** Check your Supabase credentials are correct

### Error: "duplicate key value violates unique constraint"
**Solution:** The model already exists in the database. The scraper will now automatically UPDATE the existing record instead of failing.
**Status:** ✅ Fixed - Scraper now uses upsert logic (insert or update)

### Only 2 images extracted instead of 12
**Possible causes:**
1. CGTrader changed their page structure
2. JavaScript didn't load completely
3. Images are loaded on user interaction

**Solution:** Try:
```python
# In the script, increase wait time
time.sleep(5)  # Instead of time.sleep(3)
```

### Script runs but nothing uploads
**Check:**
1. Your Supabase URL is correct
2. Your Supabase key has insert permissions
3. Check database tables exist (stl_files, stl_stone_requirements)

## Advanced Usage

### Scrape Multiple URLs

Create a file `urls.txt` with one URL per line, then modify the script:

```python
with open('urls.txt', 'r') as f:
    urls = f.read().splitlines()

for url in urls:
    result = scraper.scrape_model(url)
    time.sleep(5)  # Be nice to the server
```

### Change Chrome Options

To see the browser while scraping (for debugging):

```python
# In _setup_driver method, remove this line:
# chrome_options.add_argument('--headless')
```

### Save Images Locally

Add to `_extract_all_images` method:

```python
for i, img_url in enumerate(all_images):
    response = requests.get(img_url)
    with open(f'image_{i}.jpg', 'wb') as f:
        f.write(response.content)
```

## Next Steps

After running the scraper:

1. ✅ Data is in Supabase
2. ✅ View in your Bolt.new web app
3. ✅ All 12+ images are saved in the `photos` JSONB array
4. ✅ Use the web app to manage and view models

## Support

If you encounter issues:
1. Check the error message carefully
2. Verify Supabase credentials
3. Make sure Chrome is installed
4. Try running with `--headless` removed to see what's happening

## Summary

**Simple version:**
1. Install Python
2. Install packages: `pip install selenium webdriver-manager supabase pillow requests beautifulsoup4`
3. Run: `python cgtrader_scraper.py`
4. Enter Supabase credentials
5. Paste CGTrader URL
6. Wait for scraping to complete
7. View in your Bolt.new app!
