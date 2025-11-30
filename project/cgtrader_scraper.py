"""
CGTrader Jewelry Scraper with Supabase Integration
Run this script locally on your computer to scrape CGTrader models
and upload them directly to your Bolt.new Supabase database.

Installation:
pip install selenium webdriver-manager supabase pillow requests beautifulsoup4

Usage:
python cgtrader_scraper.py
"""

import os
import time
import json
import re
from typing import List, Dict, Optional
from datetime import datetime
from urllib.parse import urlparse

# Selenium for browser automation
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager

# Supabase client
from supabase import create_client, Client

# Image processing
from PIL import Image
import requests
from io import BytesIO

# HTML parsing
from bs4 import BeautifulSoup


class CGTraderScraperWithSupabase:
    """Scraper that extracts ALL data from CGTrader and uploads to Supabase"""

    def __init__(self, supabase_url: str, supabase_key: str):
        """Initialize scraper with Supabase credentials"""

        print("🔧 Initializing CGTrader Scraper...")

        # Supabase client
        self.supabase: Client = create_client(supabase_url, supabase_key)
        print("✅ Connected to Supabase")

        # Setup Selenium
        self.driver = self._setup_driver()
        print("✅ Browser initialized")

    def _setup_driver(self) -> webdriver.Chrome:
        """Setup Chrome driver with proper options"""

        chrome_options = Options()
        chrome_options.add_argument('--headless')  # Run in background
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--disable-blink-features=AutomationControlled')
        chrome_options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')

        service = Service(ChromeDriverManager().install())
        driver = webdriver.Chrome(service=service, options=chrome_options)
        driver.set_window_size(1920, 1080)

        return driver

    def scrape_model(self, url: str) -> Dict:
        """
        Scrape a CGTrader model page and upload to Supabase

        Args:
            url: CGTrader model URL

        Returns:
            Dictionary with scraping results and database ID
        """

        print(f"\n{'='*80}")
        print(f"🔍 SCRAPING: {url}")
        print(f"{'='*80}\n")

        try:
            # Load page
            print("📥 Loading page...")
            self.driver.get(url)

            # Wait for page to load
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.TAG_NAME, "body"))
            )

            # Wait for images to load
            time.sleep(3)

            # Extract data
            print("📊 Extracting model information...")
            model_data = self._extract_model_data()

            print("🖼️  Extracting ALL images...")
            images = self._extract_all_images()
            model_data['images'] = images

            print(f"✅ Found {len(images)} images")

            print("📝 Extracting description and specs...")
            description_data = self._extract_description()
            model_data.update(description_data)

            print("💎 Analyzing stone requirements...")
            stone_data = self._analyze_for_stones(model_data)

            # Upload to Supabase
            print("\n📤 Uploading to Supabase database...")
            db_result = self._upload_to_supabase(model_data, stone_data)

            print("\n" + "="*80)
            print("✅ SUCCESS!")
            print(f"   Database ID: {db_result['stl_id']}")
            print(f"   Images saved: {len(images)}")
            print(f"   Stone requirements: {len(stone_data)}")
            print("="*80 + "\n")

            return {
                'success': True,
                'database_id': db_result['stl_id'],
                'model_data': model_data,
                'stones': stone_data
            }

        except Exception as e:
            print(f"\n❌ ERROR: {str(e)}")
            import traceback
            traceback.print_exc()
            return {'success': False, 'error': str(e)}

    def _extract_model_data(self) -> Dict:
        """Extract basic model information"""

        data = {
            'url': self.driver.current_url,
            'scraped_at': datetime.now().isoformat()
        }

        # Title
        try:
            title_elem = self.driver.find_element(By.CSS_SELECTOR, "h1, .product-title, [class*='title']")
            data['title'] = title_elem.text.strip()
        except:
            data['title'] = "Unknown Model"

        # Extract unique model number from URL
        # CGTrader URLs end with either the model name or a unique ID
        # Example: /rings/emerald-gemstone-men-ring or /rings/diamond-ring-adb481a9-ba44-4de7-8514-83ac396fa7b4
        try:
            url_parts = self.driver.current_url.rstrip('/').split('/')
            if url_parts:
                # Get the last part of the URL which should be unique
                model_slug = url_parts[-1]

                # Check if there's a UUID in the slug (contains hex patterns)
                # If so, use the last portion (last 12 chars of UUID) to ensure uniqueness
                if len(model_slug) > 36 and any(c in model_slug for c in ['0','1','2','3','4','5','6','7','8','9','a','b','c','d','e','f']):
                    # Extract the UUID portion (last 12 chars) and prepend with readable name
                    uuid_part = model_slug[-12:]  # Get last 12 chars of UUID
                    name_part = model_slug[:-13].replace('-', ' ').title()  # Get name without UUID
                    # Limit name to 35 chars to leave room for UUID
                    data['model_number'] = f"{name_part[:35]}-{uuid_part}"
                else:
                    # No UUID, use full slug (this should be unique per CGTrader model)
                    data['model_number'] = model_slug.replace('-', ' ').title()[:100]
            else:
                # Fallback to timestamp-based unique ID
                data['model_number'] = f"MODEL-{int(time.time())}"
        except:
            # Final fallback
            data['model_number'] = f"MODEL-{int(time.time())}"

        # Author
        try:
            author_elem = self.driver.find_element(By.CSS_SELECTOR, "[class*='author'], [class*='designer']")
            data['author'] = author_elem.text.strip()
        except:
            data['author'] = "Unknown"

        # Price
        try:
            price_elem = self.driver.find_element(By.CSS_SELECTOR, "[class*='price']")
            data['price'] = price_elem.text.strip()
        except:
            data['price'] = None

        # Extract jewelry type from URL and title
        jewelry_types = ['ring', 'pendant', 'earring', 'bracelet', 'necklace', 'brooch']
        text_to_check = f"{data['title']} {self.driver.current_url}".lower()
        for jtype in jewelry_types:
            if jtype in text_to_check:
                data['jewelry_type'] = jtype.capitalize()
                break

        return data

    def _extract_all_images(self) -> List[str]:
        """Extract ALL images including carousel thumbnails"""

        all_images = set()

        # Method 1: Find thumbnail carousel
        try:
            thumbnails = self.driver.find_elements(By.CSS_SELECTOR,
                "img[src*='cgtrader'], img[src*='cloudinary'], [class*='thumbnail'] img, [class*='gallery'] img")

            for thumb in thumbnails:
                src = thumb.get_attribute('src')
                if src and self._is_valid_image_url(src):
                    # Try to get high-res version
                    high_res = src.replace('/thumb/', '/large/').replace('/small/', '/large/')
                    all_images.add(high_res)
        except Exception as e:
            print(f"   Warning: Could not extract thumbnails: {e}")

        # Method 2: Find all img tags
        try:
            all_imgs = self.driver.find_elements(By.TAG_NAME, "img")
            for img in all_imgs:
                src = img.get_attribute('src')
                if src and self._is_valid_image_url(src):
                    all_images.add(src)
        except Exception as e:
            print(f"   Warning: Could not extract all images: {e}")

        # Method 3: Parse page source for image URLs
        try:
            page_source = self.driver.page_source
            soup = BeautifulSoup(page_source, 'html.parser')

            # Find all image URLs in the HTML
            img_pattern = re.compile(r'https?://[^\s"\']+?(?:cgtrader|cloudinary)[^\s"\']*?\.(?:jpg|jpeg|png|webp)', re.IGNORECASE)
            found_urls = img_pattern.findall(page_source)

            for url in found_urls:
                if self._is_valid_image_url(url):
                    all_images.add(url)
        except Exception as e:
            print(f"   Warning: Could not parse page source: {e}")

        # Method 4: Execute JavaScript to find image data
        try:
            js_images = self.driver.execute_script("""
                let images = [];

                // Check for React props
                if (window.REACT_PROPS) {
                    const findImages = (obj) => {
                        if (!obj || typeof obj !== 'object') return;
                        if (obj.images && Array.isArray(obj.images)) {
                            obj.images.forEach(img => {
                                if (img.large) images.push(img.large);
                                if (img.original) images.push(img.original);
                                if (img.url) images.push(img.url);
                            });
                        }
                        for (let key in obj) {
                            if (typeof obj[key] === 'object') {
                                findImages(obj[key]);
                            }
                        }
                    };
                    findImages(window.REACT_PROPS);
                }

                // Get all img elements
                document.querySelectorAll('img').forEach(img => {
                    if (img.src && (img.src.includes('cgtrader') || img.src.includes('cloudinary'))) {
                        images.push(img.src);
                        if (img.srcset) {
                            img.srcset.split(',').forEach(src => {
                                images.push(src.trim().split(' ')[0]);
                            });
                        }
                    }
                });

                return [...new Set(images)];
            """)

            for img_url in js_images:
                if self._is_valid_image_url(img_url):
                    all_images.add(img_url)
        except Exception as e:
            print(f"   Warning: JavaScript extraction failed: {e}")

        # Filter and sort
        valid_images = [img for img in all_images if self._is_valid_image_url(img)]

        # Remove duplicates with different sizes, keep largest
        unique_images = self._deduplicate_images(valid_images)

        return list(unique_images)

    def _is_valid_image_url(self, url: str) -> bool:
        """Check if URL is a valid product image"""

        if not url or not isinstance(url, str):
            return False

        url_lower = url.lower()

        # Must be an image
        if not any(ext in url_lower for ext in ['.jpg', '.jpeg', '.png', '.webp']):
            return False

        # Must be from CGTrader or Cloudinary
        if not any(domain in url_lower for domain in ['cgtrader.com', 'cloudinary.com']):
            return False

        # Exclude UI elements, ads, and unrelated images
        exclude_terms = [
            'logo', 'icon', 'avatar', 'button', 'badge', 'no_image',
            'profile', 'user', 'banner', 'ad', 'promo',
            'thumbnail_small', 'icon_', 'ui_', 'sprite',
            '/categories/', '/category/'
        ]
        if any(term in url_lower for term in exclude_terms):
            return False

        # Exclude very small images (likely UI elements)
        if any(size in url_lower for size in ['32x32', '64x64', '48x48', '16x16']):
            return False

        return True

    def _deduplicate_images(self, images: List[str]) -> List[str]:
        """Remove duplicate images, keeping highest quality"""

        # Group by base filename
        groups = {}
        for img in images:
            # Extract base filename without size suffix
            base = re.sub(r'/(thumb|small|medium|large|original)/', '/', img)
            base = re.sub(r'\d+x\d+/', '', base)

            if base not in groups:
                groups[base] = []
            groups[base].append(img)

        # For each group, prefer 'large' or 'original'
        result = []
        for base, variants in groups.items():
            # Sort by priority
            priority_order = ['original', 'large', 'medium', 'small', 'thumb']

            best = variants[0]
            for priority in priority_order:
                for variant in variants:
                    if priority in variant.lower():
                        best = variant
                        break
                if priority in best.lower():
                    break

            result.append(best)

        return result

    def _extract_with_patterns(self, text: str, patterns: List[str], data_type: str = 'str'):
        """
        Try multiple regex patterns and return the first match

        Args:
            text: Text to search in
            patterns: List of regex patterns to try
            data_type: 'str', 'float', or 'int' - how to convert the result

        Returns:
            Matched value converted to appropriate type, or None
        """
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                value = match.group(1)
                try:
                    if data_type == 'float':
                        return float(value)
                    elif data_type == 'int':
                        return int(value)
                    else:
                        return value
                except:
                    continue
        return None

    def _extract_description(self) -> Dict:
        """Extract description and specifications with detailed parsing"""

        data = {}

        # Description
        try:
            desc_elem = self.driver.find_element(By.CSS_SELECTOR, "[class*='description'], .product-description")
            data['description'] = desc_elem.text.strip()
        except:
            data['description'] = ""

        # Get full text for comprehensive parsing
        full_text = self.driver.page_source.lower()
        desc_text = data['description'].lower()
        combined_text = f"{full_text} {desc_text}"

        # Ring Size - Multiple format variations
        ring_size_patterns = [
            r'ring\s+size[:\s-]+(?:US\s+)?(\d+)',  # "Ring size :- US 7" or "Ring size: 7"
            r'size[:\s]+(?:US\s+)?(\d+)',  # "size: US 7"
            r'us\s+size[:\s]+(\d+)',  # "US size: 7"
            r'internal\s+diameter\s+(?:is\s+)?(\d+\.?\d*)\s*mm',  # "internal diameter 16.5 mm"
            r'ring\s+(\d+\.?\d*)\s*(?:mm|size)',  # "ring 7" or "ring 16.5mm"
        ]
        ring_size = self._extract_with_patterns(combined_text, ring_size_patterns, 'str')
        if ring_size:
            data['ring_size'] = ring_size

        # Band Width - Multiple format variations
        width_patterns = [
            r'width[:\s-]+(\d+\.?\d*)\s*mm',  # "width :- 9.20 mm"
            r'band\s+width[:\s-]+(\d+\.?\d*)\s*mm',  # "band width: 9.20 mm"
            r'width[:\s]+(\d+\.?\d*)',  # "width: 9.20"
            r'band[:\s]+(\d+\.?\d*)\s*mm',  # "band: 9.20 mm"
        ]
        band_width = self._extract_with_patterns(combined_text, width_patterns, 'float')
        if band_width:
            data['band_width'] = band_width

        # Total Volume - Multiple format variations
        volume_patterns = [
            r'total\s+volume[:\s-]+(\d+\.?\d*)\s*mm3',  # "total volume: 123.45 mm3"
            r'volume[:\s-]+(\d+\.?\d*)\s*mm3',  # "volume: 123.45 mm3"
            r'stl\s+volume[:\s-]+(\d+\.?\d*)\s*mm3',  # "STL volume: 123.45 mm3"
        ]
        volume = self._extract_with_patterns(combined_text, volume_patterns, 'str')
        if volume:
            data['total_volume'] = volume

        # Metal Weights - Multiple format variations
        # 18kt Gold
        weight_18kt_patterns = [
            r'18\s*kt[^0-9]+(\d+\.?\d*)\s*gm',  # "18 Kt - 4.70 gm"
            r'18\s*kt[^0-9]+(\d+\.?\d*)\s*g\b',  # "18kt: 4.70 g"
            r'18\s*k[^0-9]+(\d+\.?\d*)\s*g',  # "18k - 4.70g"
            r'18ky[:\s]+(\d+\.?\d*)',  # "18KY 4.70"
            r'18kt[:\s]+(\d+\.?\d*)',  # "18kt: 4.70"
            r'gold\s+18kt[^0-9]+(\d+\.?\d*)',  # "gold 18kt - 4.70"
        ]
        weight_18kt = self._extract_with_patterns(combined_text, weight_18kt_patterns, 'float')
        if weight_18kt:
            data['weight_18kt_gold'] = weight_18kt

        # 14kt Gold
        weight_14kt_patterns = [
            r'14\s*kt[^0-9]+(\d+\.?\d*)\s*gm',  # "14 Kt - 4.20 gm"
            r'14\s*kt[^0-9]+(\d+\.?\d*)\s*g\b',  # "14kt: 4.20 g"
            r'14\s*k[^0-9]+(\d+\.?\d*)\s*g',  # "14k - 4.20g"
            r'14ky[:\s]+(\d+\.?\d*)',  # "14KY 4.20"
            r'14kt[:\s]+(\d+\.?\d*)',  # "14kt: 4.20"
            r'gold\s+14kt[^0-9]+(\d+\.?\d*)',  # "gold 14kt - 4.20"
        ]
        weight_14kt = self._extract_with_patterns(combined_text, weight_14kt_patterns, 'float')
        if weight_14kt:
            data['weight_14kt_gold'] = weight_14kt

        # 10kt Gold
        weight_10kt_patterns = [
            r'10\s*kt[^0-9]+(\d+\.?\d*)\s*gm',  # "10 Kt - 3.70 gm"
            r'10\s*kt[^0-9]+(\d+\.?\d*)\s*g\b',  # "10kt: 3.70 g"
            r'10\s*k[^0-9]+(\d+\.?\d*)\s*g',  # "10k - 3.70g"
            r'10ky[:\s]+(\d+\.?\d*)',  # "10KY 3.70"
            r'10kt[:\s]+(\d+\.?\d*)',  # "10kt: 3.70"
            r'gold\s+10kt[^0-9]+(\d+\.?\d*)',  # "gold 10kt - 3.70"
        ]
        weight_10kt = self._extract_with_patterns(combined_text, weight_10kt_patterns, 'float')
        if weight_10kt:
            data['weight_10kt_gold'] = weight_10kt

        # Silver Weight (.925)
        weight_silver_patterns = [
            r'silver[^0-9]+(\d+\.?\d*)\s*gm',  # "Silver - 3.50 gm"
            r'silver[^0-9]+(\d+\.?\d*)\s*g\b',  # "Silver: 3.50 g"
            r'\.925[^0-9]+(\d+\.?\d*)\s*g',  # ".925 - 3.50g"
            r'925\s+silver[^0-9]+(\d+\.?\d*)',  # "925 silver - 3.50"
            r'sterling[^0-9]+(\d+\.?\d*)\s*g',  # "sterling - 3.50g"
        ]
        weight_silver = self._extract_with_patterns(combined_text, weight_silver_patterns, 'float')
        if weight_silver:
            data['weight_925_silver'] = weight_silver

        # Diamond/Stone Weight in Carats - Multiple format variations
        diamond_weight_patterns = [
            r'diamond\s+weight[:\s-]+(\d+\.?\d*)\s*ct',  # "Diamond weight :- 0.80 Ct"
            r'stone\s+weight[:\s-]+(\d+\.?\d*)\s*ct',  # "stone weight: 0.80 ct"
            r'total\s+carat\s+weight[:\s-]+(\d+\.?\d*)',  # "Total carat weight: 0.80"
            r'tcw[:\s]+(\d+\.?\d*)',  # "TCW: 0.80"
            r'carat[:\s]+(\d+\.?\d*)',  # "carat: 0.80"
            r'(\d+\.?\d*)\s*ct\s+(?:diamond|stone)',  # "0.80 ct diamond"
        ]
        diamond_weight = self._extract_with_patterns(combined_text, diamond_weight_patterns, 'float')
        if diamond_weight:
            data['diamond_weight_ct'] = diamond_weight

        # Mesh/geometry info (store in notes)
        mesh_info_parts = []
        if 'vertices' in combined_text:
            vertices_match = re.search(r'(\d+)\s+vertices', combined_text, re.IGNORECASE)
            if vertices_match:
                mesh_info_parts.append(f"Vertices: {vertices_match.group(1)}")

        if 'polygons' in combined_text:
            polygons_match = re.search(r'(\d+)\s+polygons', combined_text, re.IGNORECASE)
            if polygons_match:
                mesh_info_parts.append(f"Polygons: {polygons_match.group(1)}")

        if mesh_info_parts:
            data['mesh_info'] = ', '.join(mesh_info_parts)

        return data

    def _analyze_for_stones(self, model_data: Dict) -> List[Dict]:
        """Analyze text for detailed stone information with advanced parsing"""

        text = f"{model_data.get('title', '')} {model_data.get('description', '')}".lower()
        detected_stones = []

        # PATTERN 0: CGTrader "Pic" format - Multiple variations
        # Examples: "1.60 mm - 24 Pic", "1.60mm-24Pic", "1.60 mm: 24 pieces", "1.60mm 24pcs"
        pic_patterns = [
            r'(\d+\.?\d*)\s*mm\s*[-:]\s*(\d+)\s*pic',  # "1.60 mm - 24 Pic"
            r'(\d+\.?\d*)\s*mm\s*[-:]\s*(\d+)\s*pcs',  # "1.60 mm - 24 pcs"
            r'(\d+\.?\d*)\s*mm\s*[-:]\s*(\d+)\s*piece',  # "1.60 mm - 24 pieces"
            r'(\d+\.?\d*)\s*mm\s*[-:]\s*(\d+)\s*pc',  # "1.60 mm - 24 pc"
            r'(\d+\.?\d*)\s*mm\s+(\d+)\s*pic',  # "1.60 mm 24 Pic"
            r'(\d+\.?\d*)\s*mm\s+(\d+)\s*pcs',  # "1.60 mm 24 pcs"
        ]

        for pattern in pic_patterns:
            found_stones = re.findall(pattern, text, re.IGNORECASE)
            if found_stones:
                for size_mm, quantity in found_stones:
                    detected_stones.append({
                        'stone_type': 'DIAMOND',
                        'quantity': int(quantity),
                        'position': 'Accent' if int(quantity) > 5 else 'Center',
                        'shape': 'ROUND',
                        'size': f"{size_mm}mm"
                    })
                # If we found this pattern, return early as it's the most reliable
                if detected_stones:
                    return detected_stones
                break  # Found a matching pattern, don't try others

        # CRITICAL: Look for the complete pattern first
        # "The ring has 260 brilliant cut stones, each with a diameter of 1 mm and an oval cut stone of 10 x 6 x 3.8 mm"

        # Pattern 1: Multiple stones with "and" separator
        # "260 brilliant cut stones ... and an oval cut stone"
        complex_pattern = re.search(
            r'(\d+)\s+(brilliant\s+cut|round)?\s*(stones?|diamonds?)[,\s]+(?:each\s+)?(?:with\s+)?(?:a\s+)?(?:diameter\s+(?:of\s+)?)?(\d+\.?\d*)\s*mm\s+and\s+(?:an?|one)\s+(oval|round|pear|marquise|princess|emerald)\s+cut\s+(stone|diamond)\s+of\s+(\d+\.?\d*)\s*x\s*(\d+\.?\d*)\s*x\s*(\d+\.?\d*)\s*mm',
            text, re.IGNORECASE
        )

        if complex_pattern:
            # First set (accent stones)
            accent_qty = int(complex_pattern.group(1))
            accent_shape = complex_pattern.group(2) if complex_pattern.group(2) else 'brilliant'
            accent_size = f"{complex_pattern.group(4)}mm"

            detected_stones.append({
                'stone_type': 'DIAMOND',
                'quantity': accent_qty,
                'position': 'Accent',
                'shape': accent_shape.upper().replace(' CUT', '').replace(' ', '_'),
                'size': accent_size
            })

            # Second set (center stone)
            center_shape = complex_pattern.group(5)
            center_size_x = complex_pattern.group(7)
            center_size_y = complex_pattern.group(8)
            center_size_z = complex_pattern.group(9)

            detected_stones.append({
                'stone_type': 'DIAMOND',
                'quantity': 1,
                'position': 'Center',
                'shape': center_shape.upper(),
                'size': f"{center_size_x}x{center_size_y}x{center_size_z}mm"
            })

            return detected_stones

        # Pattern 2: "260 brilliant cut stones, each with a diameter of 1 mm" (standalone)
        pattern1 = re.search(
            r'(\d+)\s+(brilliant\s+cut|round|oval|pear|marquise|princess|emerald\s+cut)?\s*(stones?|diamonds?|gems?)[,\s]+(?:each\s+)?(?:with\s+)?(?:a\s+)?(?:diameter\s+(?:of\s+)?)?(\d+\.?\d*)\s*(?:x\s*(\d+\.?\d*))?\s*(?:x\s*(\d+\.?\d*))?\s*mm',
            text, re.IGNORECASE
        )
        if pattern1:
            quantity = int(pattern1.group(1))
            shape = pattern1.group(2) if pattern1.group(2) else 'round'
            stone_type = pattern1.group(3)
            size_x = pattern1.group(4)
            size_y = pattern1.group(5) if pattern1.group(5) else None
            size_z = pattern1.group(6) if pattern1.group(6) else None

            size_str = f"{size_x}mm"
            if size_y:
                size_str = f"{size_x}x{size_y}mm"
            if size_z:
                size_str = f"{size_x}x{size_y}x{size_z}mm"

            detected_stones.append({
                'stone_type': 'DIAMOND' if 'diamond' in stone_type else 'STONE',
                'quantity': quantity,
                'position': 'Accent' if quantity > 1 else 'Center',
                'shape': shape.upper().replace(' CUT', '').replace(' ', '_'),
                'size': size_str
            })

        # Pattern 3: "an oval cut stone of 10 x 6 x 3.8 mm" (standalone)
        pattern2 = re.search(
            r'(?:an?|one|1)\s+(oval|round|pear|marquise|princess|emerald)\s+cut\s+(stone|diamond|gem)\s+(?:of\s+)?(\d+\.?\d*)\s*x\s*(\d+\.?\d*)\s*x\s*(\d+\.?\d*)\s*mm',
            text, re.IGNORECASE
        )
        if pattern2:
            shape = pattern2.group(1)
            stone_type = pattern2.group(2)
            size_x = pattern2.group(3)
            size_y = pattern2.group(4)
            size_z = pattern2.group(5)

            # Check if not already added
            already_exists = any(
                s['position'] == 'Center' and s['shape'] == shape.upper()
                for s in detected_stones
            )

            if not already_exists:
                detected_stones.append({
                    'stone_type': 'DIAMOND' if 'diamond' in stone_type else 'STONE',
                    'quantity': 1,
                    'position': 'Center',
                    'shape': shape.upper(),
                    'size': f"{size_x}x{size_y}x{size_z}mm"
                })

        # Pattern 3: Generic "X stones" patterns
        generic_patterns = [
            r'(\d+)\s+(brilliant\s+cut|round|oval)\s+(stones?|diamonds?)',
            r'(\d+)\s+(stones?|diamonds?)',
        ]

        for pattern in generic_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                quantity = int(match[0])
                shape = 'ROUND'
                if len(match) > 2:
                    shape = match[1].upper().replace(' CUT', '').replace(' ', '_')

                # Check if we already added this
                already_exists = any(
                    s['quantity'] == quantity and s.get('shape') == shape
                    for s in detected_stones
                )
                if not already_exists:
                    detected_stones.append({
                        'stone_type': 'DIAMOND',
                        'quantity': quantity,
                        'position': 'Accent' if quantity > 1 else 'Center',
                        'shape': shape
                    })

        # Pattern 4: Size patterns "1mm diameter" or "10x6x3.8mm"
        size_pattern = re.search(r'(\d+\.?\d*)\s*(?:x\s*(\d+\.?\d*))?\s*(?:x\s*(\d+\.?\d*))?\s*mm', text)
        if size_pattern and detected_stones:
            size_parts = [size_pattern.group(1)]
            if size_pattern.group(2):
                size_parts.append(size_pattern.group(2))
            if size_pattern.group(3):
                size_parts.append(size_pattern.group(3))

            size_str = 'x'.join(size_parts) + 'mm'

            # Apply to the first stone that doesn't have a size
            for stone in detected_stones:
                if 'size' not in stone:
                    stone['size'] = size_str
                    break

        # If no stones found at all, try basic inference
        if not detected_stones:
            for stone_type in stone_types:
                if stone_type in text:
                    qty_match = re.search(rf'(\d+)\s*\w*\s*{stone_type}', text, re.IGNORECASE)
                    quantity = int(qty_match.group(1)) if qty_match else 1

                    detected_stones.append({
                        'stone_type': stone_type.upper() if stone_type != 'brilliant' else 'DIAMOND',
                        'quantity': quantity,
                        'position': 'Main',
                        'shape': 'ROUND'
                    })
                    break

        return detected_stones

    def _upload_to_supabase(self, model_data: Dict, stone_data: List[Dict]) -> Dict:
        """Upload extracted data to Supabase using UPSERT for duplicate handling"""

        # Build notes with mesh info and metadata
        notes_parts = []
        if model_data.get('mesh_info'):
            notes_parts.append(f"Mesh: {model_data['mesh_info']}")
        if model_data.get('total_volume'):
            notes_parts.append(f"Volume: {model_data['total_volume']} mm³")
        if model_data.get('author'):
            notes_parts.append(f"Designer: {model_data['author']}")

        notes = ' | '.join(notes_parts) if notes_parts else None

        # Extract main stone info from stone data
        main_stone_shape = None
        main_stone_count = None
        main_stone_size = None

        # Find the center/main stone
        for stone in stone_data:
            if stone.get('position', '').lower() in ['center', 'main']:
                main_stone_shape = stone.get('shape')
                main_stone_count = stone.get('quantity')
                main_stone_size = stone.get('size')
                break

        # If no center stone, use first stone
        if not main_stone_shape and stone_data:
            main_stone_shape = stone_data[0].get('shape')
            main_stone_count = stone_data[0].get('quantity')
            main_stone_size = stone_data[0].get('size')

        # Prepare STL file record
        stl_record = {
            'model_number': model_data.get('model_number'),
            'description': model_data.get('description', ''),
            'stl_file_url': model_data.get('url'),
            'foto1_url': model_data['images'][0] if len(model_data['images']) > 0 else None,
            'foto2_url': model_data['images'][1] if len(model_data['images']) > 1 else None,
            'foto3_url': model_data['images'][2] if len(model_data['images']) > 2 else None,
            'ring_size': model_data.get('ring_size'),
            'band_width': model_data.get('band_width'),
            'weight_925_silver': model_data.get('weight_925_silver'),
            'weight_10kt_gold': model_data.get('weight_10kt_gold'),
            'weight_14kt_gold': model_data.get('weight_14kt_gold'),
            'weight_18kt_gold': model_data.get('weight_18kt_gold'),
            'main_stone_shape': main_stone_shape,
            'main_stone_count': main_stone_count,
            'main_stone_size': main_stone_size,
            'notes': notes,
            'photos': model_data['images']  # Store ALL images in JSONB array
        }

        # Use UPSERT to handle duplicates atomically
        # PostgreSQL's ON CONFLICT requires us to use upsert() method in Supabase
        model_number = model_data.get('model_number')

        try:
            # Try to use upsert which handles INSERT or UPDATE automatically
            result = self.supabase.table('stl_files').upsert(
                stl_record,
                on_conflict='model_number'
            ).execute()

            stl_id = result.data[0]['id']

            # Check if this was an update or insert by looking for existing record
            existing = self.supabase.table('stl_files').select('created_at, updated_at').eq('id', stl_id).single().execute()
            if existing.data and existing.data['created_at'] != existing.data['updated_at']:
                print(f"   ✅ Updated existing STL record: {stl_id}")
                is_update = True
            else:
                print(f"   ✅ Created new STL record: {stl_id}")
                is_update = False

        except Exception as e:
            # If upsert fails, fall back to manual check and update
            print(f"   ⚠️  Upsert failed, trying manual update: {e}")

            existing = self.supabase.table('stl_files').select('id').eq('model_number', model_number).execute()

            if existing.data:
                # Update existing record
                stl_id = existing.data[0]['id']
                result = self.supabase.table('stl_files').update(stl_record).eq('id', stl_id).execute()
                print(f"   ✅ Updated existing STL record: {stl_id}")
                is_update = True
            else:
                # Insert new record
                result = self.supabase.table('stl_files').insert(stl_record).execute()
                stl_id = result.data[0]['id']
                print(f"   ✅ Created new STL record: {stl_id}")
                is_update = False

        # Handle stone requirements
        # Always delete and re-insert to ensure data consistency
        try:
            delete_result = self.supabase.table('stl_stone_requirements').delete().eq('stl_file_id', stl_id).execute()
            if is_update:
                print(f"   🗑️  Deleted old stone requirements")
        except Exception as e:
            print(f"   ⚠️  Could not delete old stone requirements: {e}")

        # Insert new stone requirements
        if stone_data:
            stone_records = []
            for stone in stone_data:
                # Ensure required fields have valid values
                stone_type = stone.get('stone_type') or 'DIAMOND'  # Default to DIAMOND
                quantity = stone.get('quantity') or 1  # Default to 1

                # Validate that we have minimum required data
                if not stone_type or quantity < 1:
                    print(f"   ⚠️  Skipping invalid stone record: {stone}")
                    continue

                stone_record = {
                    'stl_file_id': stl_id,
                    'stone_type': stone_type,
                    'shape': stone.get('shape'),  # Now nullable in DB
                    'quantity': quantity,
                    'position': stone.get('position'),
                    'size': stone.get('size')  # Add size field
                }

                stone_records.append(stone_record)

            if stone_records:
                try:
                    self.supabase.table('stl_stone_requirements').insert(stone_records).execute()
                    print(f"   ✅ Created {len(stone_records)} stone requirements")
                except Exception as e:
                    print(f"   ❌ Failed to insert stone requirements: {e}")
            else:
                print(f"   ⚠️  No valid stone requirements to insert")

        return {'stl_id': stl_id}

    def close(self):
        """Clean up resources"""
        if self.driver:
            self.driver.quit()
            print("🔒 Browser closed")


def main():
    """Main execution function"""

    print("\n" + "="*80)
    print("CGTRADER JEWELRY SCRAPER WITH SUPABASE INTEGRATION")
    print("="*80 + "\n")

    # Get Supabase credentials from environment or user input
    supabase_url = os.getenv('VITE_SUPABASE_URL') or input("Enter your Supabase URL: ").strip()
    supabase_key = os.getenv('VITE_SUPABASE_ANON_KEY') or input("Enter your Supabase Anon Key: ").strip()

    if not supabase_url or not supabase_key:
        print("❌ Error: Supabase credentials are required")
        return

    # Initialize scraper
    scraper = CGTraderScraperWithSupabase(supabase_url, supabase_key)

    try:
        # Get URL to scrape
        url = input("\nEnter CGTrader model URL: ").strip()

        if not url:
            url = "https://www.cgtrader.com/3d-print-models/jewelry/rings/cocktail-ring-d94b732e-c669-4658-a039-8d104e5a4c10"
            print(f"Using example URL: {url}")

        # Scrape and upload
        result = scraper.scrape_model(url)

        if result['success']:
            print(f"\n✅ Successfully scraped and uploaded to database!")
            print(f"\n🔗 View in your app using ID: {result['database_id']}")
        else:
            print(f"\n❌ Scraping failed: {result.get('error')}")

    finally:
        scraper.close()


if __name__ == "__main__":
    main()
