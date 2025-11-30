import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, x-application-name",
};

async function fetchPageContent(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.text();
  } catch (error) {
    console.error('Error fetching page:', error);
    throw new Error(`Failed to fetch page: ${error.message}`);
  }
}

function extractImages(html: string, baseUrl: string): string[] {
  const images: string[] = [];
  const seenUrls = new Set<string>();
  
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  
  while ((match = imgRegex.exec(html)) !== null) {
    let imgUrl = match[1];
    
    if (imgUrl.startsWith('//')) {
      imgUrl = 'https:' + imgUrl;
    } else if (imgUrl.startsWith('/')) {
      const urlObj = new URL(baseUrl);
      imgUrl = `${urlObj.protocol}//${urlObj.host}${imgUrl}`;
    } else if (!imgUrl.startsWith('http')) {
      continue;
    }
    
    if (!seenUrls.has(imgUrl) && 
        !imgUrl.includes('logo') && 
        !imgUrl.includes('icon') &&
        !imgUrl.includes('badge') &&
        (imgUrl.includes('.jpg') || imgUrl.includes('.jpeg') || imgUrl.includes('.png') || imgUrl.includes('.webp'))) {
      seenUrls.add(imgUrl);
      images.push(imgUrl);
    }
  }
  
  console.log(`Extracted ${images.length} images`);
  return images.slice(0, 20);
}

function extractTitle(html: string): string {
  const patterns = [
    /<title[^>]*>([^<]+)<\/title>/i,
    /<h1[^>]*>([^<]+)<\/h1>/i,
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']title["'][^>]+content=["']([^"']+)["']/i,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      let title = match[1].trim();
      title = title.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      if (title.length > 5) {
        console.log('Extracted title:', title);
        return title;
      }
    }
  }

  return 'Untitled Item';
}

function extractDescription(html: string): string {
  const patterns = [
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<div[^>]*class="[^"]*description[^"]*"[^>]*>([\s\S]{50,500}?)<\/div>/i,
    /<p[^>]*>([\s\S]{50,500}?)<\/p>/i,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      let desc = match[1];
      desc = desc.replace(/<[^>]+>/g, ' ');
      desc = desc.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      desc = desc.replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      desc = desc.replace(/\s+/g, ' ').trim();
      if (desc.length > 20) {
        console.log('Extracted description:', desc.substring(0, 100));
        return desc;
      }
    }
  }

  return '';
}

function extractPrice(html: string): { price: string; currency: string } {
  const pricePatterns = [
    /([\$£€¥])\s*([\d,]+\.?\d*)/,
    /([\d,]+\.?\d*)\s*([\$£€¥])/,
    /price["']?\s*:\s*["']?([\d,]+\.?\d*)/i,
    /<span[^>]*class="[^"]*price[^"]*"[^>]*>\s*[\$£€¥]?\s*([\d,]+\.?\d*)/i,
  ];

  for (const pattern of pricePatterns) {
    const match = html.match(pattern);
    if (match) {
      const price = match[1].includes('.') || match[1].includes(',') ? match[1] : match[2] || match[1];
      let currency = 'USD';
      if (html.includes('£') || html.includes('GBP')) currency = 'GBP';
      else if (html.includes('€') || html.includes('EUR')) currency = 'EUR';
      else if (html.includes('¥') || html.includes('JPY')) currency = 'JPY';
      return { price: price.replace(/,/g, ''), currency };
    }
  }

  return { price: '', currency: 'USD' };
}

function detectPieceType(title: string, description: string): string {
  const combined = `${title} ${description}`.toLowerCase();

  if (combined.includes('earring')) return 'Earrings';
  if (combined.includes('pendant') || combined.includes('necklace charm')) return 'Pendant';
  if (combined.includes('necklace') || combined.includes('chain')) return 'Necklace';
  if (combined.includes('bracelet') || combined.includes('bangle')) return 'Bracelet';
  if (combined.includes('brooch') || combined.includes('pin')) return 'Brooch';
  if (combined.includes('ring') || combined.includes('band')) return 'Ring';

  return 'Ring';
}

function extractStoneInfo(html: string, title: string): any {
  const combined = `${title} ${html}`.toLowerCase();
  const info: any = {};

  const stoneTypes = [
    'diamond', 'sapphire', 'ruby', 'emerald', 'tanzanite', 'opal', 'topaz',
    'amethyst', 'aquamarine', 'garnet', 'peridot', 'citrine', 'tourmaline',
    'spinel', 'alexandrite', 'morganite', 'kunzite', 'iolite', 'pearl'
  ];

  for (const stone of stoneTypes) {
    if (combined.includes(stone)) {
      info.stone_type = stone.charAt(0).toUpperCase() + stone.slice(1);
      break;
    }
  }

  const shapes = ['round', 'oval', 'cushion', 'emerald', 'princess', 'pear', 'marquise', 'heart', 'radiant', 'asscher', 'baguette'];
  for (const shape of shapes) {
    if (combined.includes(shape)) {
      info.shape = shape.charAt(0).toUpperCase() + shape.slice(1);
      break;
    }
  }

  const caratMatch = combined.match(/([\d\.]+)\s*(?:ct|carat|carats)/i);
  if (caratMatch) {
    info.carat_weight = parseFloat(caratMatch[1]);
  }

  const sizeMatch = combined.match(/([\d\.]+)\s*x\s*([\d\.]+)(?:\s*x\s*([\d\.]+))?\s*mm/i);
  if (sizeMatch) {
    info.size = `${sizeMatch[1]}x${sizeMatch[2]}mm`;
  }

  return info;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { url } = await req.json();

    if (!url || !url.startsWith('http')) {
      return new Response(
        JSON.stringify({ error: 'Invalid URL - must start with http:// or https://' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Fetching page:', url);
    const html = await fetchPageContent(url);

    const title = extractTitle(html);
    const description = extractDescription(html);
    const images = extractImages(html, url);
    const { price, currency } = extractPrice(html);
    const stoneInfo = extractStoneInfo(html, title);
    const pieceType = detectPieceType(title, description);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const hostname = new URL(url).hostname.replace('www.', '').toUpperCase();
    const modelNumber = `${hostname}-${Date.now()}`;
    
    const photosJsonb = images.map((url, idx) => ({
      url,
      order: idx + 1,
      source: 'web'
    }));

    const notes = [
      `Title: ${title}`,
      `Scraped from: ${url}`,
      price ? `Price: ${price} ${currency}` : null,
    ].filter(Boolean).join('\n\n');

    const { data: savedModel, error: dbError } = await supabase
      .from('stl_files')
      .insert({
        model_number: modelNumber,
        piece_type: pieceType,
        description: description || title,
        notes,
        foto1_url: images[0] || null,
        foto2_url: images[1] || null,
        foto3_url: images[2] || null,
        photos: photosJsonb,
        images_filtered: false,
        main_stone_shape: stoneInfo.shape || null,
        main_stone_count: stoneInfo.stone_type ? 1 : null,
        main_stone_size: stoneInfo.size || null,
        main_stone_approx_ct: stoneInfo.carat_weight || null,
        source_url: url,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      return new Response(
        JSON.stringify({ error: 'Failed to save to database', details: dbError.message }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Successfully saved model:', modelNumber);

    return new Response(
      JSON.stringify({
        success: true,
        model_id: savedModel.id,
        model_number: modelNumber,
        data: {
          title,
          description,
          piece_type: pieceType,
          images_count: images.length,
          price,
          currency,
          stone_info: stoneInfo,
        }
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
