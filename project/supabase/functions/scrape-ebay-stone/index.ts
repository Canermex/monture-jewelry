import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, x-application-name",
};

interface EbayStoneData {
  stone_type: string;
  shape?: string;
  carat_weight?: number;
  size_length?: number;
  size_width?: number;
  size_depth?: number;
  color?: string;
  clarity?: string;
  treatment?: string;
  origin?: string;
  certificate?: string;
  certificate_number?: string;
  price_per_ct?: number;
  total_price?: number;
  notes?: string;
  photo1_url?: string;
  photo2_url?: string;
  photo3_url?: string;
  photo4_url?: string;
  source_url?: string;
}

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
    throw new Error(`Failed to fetch eBay page: ${error.message}`);
  }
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

function extractImages(html: string): string[] {
  const images: string[] = [];
  const seenUrls = new Set<string>();

  const imgRegex = /https?:\/\/[^"'\s]+\.ebayimg\.com[^"'\s]+/gi;
  const matches = html.match(imgRegex) || [];

  for (const url of matches) {
    const cleanUrl = url.split(/[<>"\s]/)[0];
    if (cleanUrl &&
        !seenUrls.has(cleanUrl) &&
        !cleanUrl.includes('logo') &&
        !cleanUrl.includes('icon') &&
        !cleanUrl.includes('badge') &&
        (cleanUrl.includes('/s-l') || cleanUrl.includes('/00/s/') || cleanUrl.includes('$_'))) {

      let imageUrl = cleanUrl;
      if (cleanUrl.includes('s-l64') || cleanUrl.includes('s-l140')) {
        imageUrl = cleanUrl.replace(/s-l\d+/, 's-l1600');
      }

      seenUrls.add(imageUrl);
      images.push(imageUrl);
    }
  }

  console.log(`Extracted ${images.length} eBay images`);
  return images.slice(0, 20);
}

function extractTitle(html: string): string | null {
  const patterns = [
    /<h1[^>]*class="[^"]*x-item-title[^"]*"[^>]*>([^<]+)<\/h1>/i,
    /<span[^>]*class="[^"]*ux-textspans[^"]*"[^>]*itemprop="name"[^>]*>([^<]+)<\/span>/i,
    /<h1[^>]*>([^<]+)<\/h1>/i,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      let title = match[1].trim();
      title = title.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      console.log('Extracted title:', title);
      return title;
    }
  }

  console.log('No title found');
  return null;
}

function extractPrice(html: string): { price: string; currency: string } {
  const pricePatterns = [
    /"price"\s*:\s*"([^"]+)"/i,
    /"currentPrice"\s*:\s*"([^"]+)"/i,
    /class="[^"]*x-price-primary[^"]*"[^>]*>\s*<span[^>]*>([^<]+)<\/span>/i,
    /itemprop="price"[^>]*content="([^"]+)"/i,
  ];

  for (const pattern of pricePatterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      const priceStr = match[1].trim();
      const currencyMatch = priceStr.match(/([A-Z$£€¥]+)\s*([\d,\.]+)/);
      if (currencyMatch) {
        return { price: currencyMatch[2], currency: currencyMatch[1] };
      }
      const priceOnlyMatch = priceStr.match(/([\d,\.]+)/);
      if (priceOnlyMatch) {
        return { price: priceOnlyMatch[1], currency: 'USD' };
      }
    }
  }

  console.log('No price found');
  return { price: '', currency: 'USD' };
}

function extractDescription(html: string): string | null {
  const patterns = [
    /<div[^>]*id="ds_div"[^>]*>([\s\S]*?)<\/div>/i,
    /<div[^>]*class="[^"]*item-description[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      let desc = match[1];
      desc = desc.replace(/<[^>]+>/g, ' ');
      desc = desc.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      desc = desc.replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      desc = desc.replace(/\s+/g, ' ').trim();
      if (desc.length > 50) {
        console.log('Extracted description:', desc.substring(0, 100) + '...');
        return desc;
      }
    }
  }

  console.log('No description found');
  return null;
}

function parseEbayData(html: string, title: string): EbayStoneData {
  const combined = `${title} ${html}`.toLowerCase();
  const data: EbayStoneData = {
    stone_type: 'Unknown'
  };

  const stoneTypes = [
    'diamond', 'sapphire', 'ruby', 'emerald', 'tanzanite', 'opal', 'topaz',
    'amethyst', 'aquamarine', 'garnet', 'peridot', 'citrine', 'tourmaline',
    'spinel', 'alexandrite', 'morganite', 'kunzite', 'iolite'
  ];

  for (const stone of stoneTypes) {
    if (combined.includes(stone)) {
      data.stone_type = stone.charAt(0).toUpperCase() + stone.slice(1);
      break;
    }
  }

  const shapes = ['round', 'oval', 'cushion', 'emerald', 'princess', 'pear', 'marquise', 'heart', 'radiant', 'asscher', 'baguette'];
  for (const shape of shapes) {
    if (combined.includes(shape)) {
      data.shape = shape.charAt(0).toUpperCase() + shape.slice(1);
      break;
    }
  }

  const caratMatch = combined.match(/([\d\.]+)\s*(?:ct|carat|carats)/i);
  if (caratMatch) {
    data.carat_weight = parseFloat(caratMatch[1]);
  }

  const sizeMatch = combined.match(/([\d\.]+)\s*x\s*([\d\.]+)(?:\s*x\s*([\d\.]+))?\s*mm/i);
  if (sizeMatch) {
    data.size_length = parseFloat(sizeMatch[1]);
    data.size_width = parseFloat(sizeMatch[2]);
    if (sizeMatch[3]) {
      data.size_depth = parseFloat(sizeMatch[3]);
    }
  }

  const colors = ['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'white', 'black', 'brown'];
  for (const color of colors) {
    if (combined.includes(color)) {
      data.color = color.charAt(0).toUpperCase() + color.slice(1);
      break;
    }
  }

  const clarities = ['fl', 'if', 'vvs1', 'vvs2', 'vs1', 'vs2', 'si1', 'si2', 'i1', 'i2', 'i3'];
  for (const clarity of clarities) {
    if (combined.includes(clarity)) {
      data.clarity = clarity.toUpperCase();
      break;
    }
  }

  const treatments = ['heated', 'unheated', 'natural', 'treated', 'enhanced', 'untreated'];
  for (const treatment of treatments) {
    if (combined.includes(treatment)) {
      data.treatment = treatment.charAt(0).toUpperCase() + treatment.slice(1);
      break;
    }
  }

  const origins = ['burma', 'myanmar', 'kashmir', 'ceylon', 'sri lanka', 'madagascar', 'mozambique', 'thailand', 'australia', 'brazil', 'colombia', 'zambia'];
  for (const origin of origins) {
    if (combined.includes(origin)) {
      data.origin = origin.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      break;
    }
  }

  if (combined.includes('gia') || combined.includes('g.i.a')) {
    data.certificate = 'GIA';
  } else if (combined.includes('ags')) {
    data.certificate = 'AGS';
  } else if (combined.includes('igl')) {
    data.certificate = 'IGL';
  } else if (combined.includes('egl')) {
    data.certificate = 'EGL';
  }

  if (data.certificate) {
    const certMatch = combined.match(new RegExp(`${data.certificate.toLowerCase()}[\\s#:-]*([\\d]+)`, 'i'));
    if (certMatch) {
      data.certificate_number = certMatch[1];
    }
  }

  return data;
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

    if (!url || !url.includes('ebay.')) {
      return new Response(
        JSON.stringify({ error: 'Invalid eBay URL' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Fetching eBay page:', url);
    const html = await fetchPageContent(url);

    const title = extractTitle(html);
    if (!title) {
      return new Response(
        JSON.stringify({ error: 'Could not extract title from eBay page' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const images = extractImages(html);
    const { price, currency } = extractPrice(html);
    const description = extractDescription(html);
    const stoneData = parseEbayData(html, title);

    const result = {
      success: true,
      data: {
        title,
        description,
        images,
        price,
        currency,
        stoneData,
        url
      }
    };

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Saving to 3D Models library (stl_files)...');

    const modelNumber = `EBAY-${Date.now()}`;
    const photosJsonb = images.map((url, idx) => ({
      url,
      order: idx + 1,
      source: 'ebay'
    }));

    const pieceType = detectPieceType(title, description || '');

    const { data: savedModel, error: dbError } = await supabase
      .from('stl_files')
      .insert({
        model_number: modelNumber,
        piece_type: pieceType,
        description: description || title,
        notes: `Title: ${title}\n\nScraped from eBay: ${url}\nPrice: ${price} ${currency}`,
        foto1_url: images[0] || null,
        foto2_url: images[1] || null,
        foto3_url: images[2] || null,
        photos: photosJsonb,
        images_filtered: false,
        main_stone_shape: stoneData.shape,
        main_stone_count: 1,
        main_stone_size: stoneData.size_length && stoneData.size_width
          ? `${stoneData.size_length}x${stoneData.size_width}mm`
          : null,
        main_stone_approx_ct: stoneData.carat_weight,
        source_url: url,
        ai_analysis_confirmed: !!Deno.env.get('ANTHROPIC_API_KEY'),
        analysis_report: {
          stone_type: stoneData.stone_type,
          color: stoneData.color,
          clarity: stoneData.clarity,
          treatment: stoneData.treatment,
          origin: stoneData.origin,
          certificate: stoneData.certificate,
          certificate_number: stoneData.certificate_number,
          dimensions: {
            length: stoneData.size_length,
            width: stoneData.size_width,
            depth: stoneData.size_depth
          },
          pricing: {
            total: price,
            currency,
            per_carat: stoneData.price_per_ct
          }
        }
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
        ...result,
        model_id: savedModel.id,
        model_number: modelNumber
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
