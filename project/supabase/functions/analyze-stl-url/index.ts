import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, x-application-name",
};

interface StoneRequirement {
  stone_type: string;
  shape: string;
  quantity: number;
  size?: string;
  position?: string;
  approx_ct?: number;
}

interface AnalysisResult {
  model_number?: string;
  description?: string;
  foto1_url?: string;
  foto2_url?: string;
  foto3_url?: string;
  stl_file_url?: string;
  source_url?: string;
  main_stone_shape?: string;
  main_stone_count?: number;
  main_stone_size?: string;
  main_stone_approx_ct?: number;
  ring_size?: string;
  band_width?: number;
  ceba?: string;
  weight_925_silver?: number;
  weight_10kt_gold?: number;
  weight_14kt_gold?: number;
  weight_18kt_gold?: number;
  stone_requirements?: StoneRequirement[];
}

function extractPublicModelUrl(url: string, html: string): string {
  const cgtraderModelMatch = html.match(/href=["'](https?:\/\/(?:www\.)?cgtrader\.com\/3d-(?:print-)?models\/[^"']+)["']/i);
  if (cgtraderModelMatch) {
    console.log('Found public CGTrader URL:', cgtraderModelMatch[1]);
    return cgtraderModelMatch[1];
  }

  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  if (canonicalMatch && canonicalMatch[1].includes('cgtrader.com/3d')) {
    console.log('Found canonical URL:', canonicalMatch[1]);
    return canonicalMatch[1];
  }

  return url;
}

async function fetchPageContent(url: string): Promise<{ html: string; finalUrl: string }> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    const publicUrl = extractPublicModelUrl(url, html);

    if (publicUrl !== url && publicUrl.includes('cgtrader.com')) {
      console.log('Redirecting to public URL:', publicUrl);
      try {
        const publicResponse = await fetch(publicUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          }
        });

        if (publicResponse.ok) {
          return { html: await publicResponse.text(), finalUrl: publicUrl };
        }
      } catch (err) {
        console.log('Failed to fetch public URL:', err);
      }
    }

    return { html, finalUrl: url };
  } catch (error) {
    console.error('Error fetching page:', error);
    throw new Error(`Failed to fetch page: ${error.message}`);
  }
}

function extractAllImages(html: string, baseUrl: string): string[] {
  const images: string[] = [];
  const seenUrls = new Set<string>();

  const isValidProductImage = (url: string): boolean => {
    const lower = url.toLowerCase();
    return !lower.includes('logo') &&
           !lower.includes('icon') &&
           !lower.includes('avatar') &&
           !lower.includes('blank') &&
           !lower.includes('chat-') &&
           !lower.includes('button') &&
           !lower.includes('badge') &&
           !lower.includes('.svg') &&
           (lower.includes('cloudinary') ||
            lower.includes('cgtrader') ||
            lower.includes('img-new') ||
            lower.includes('media') ||
            lower.includes('product') ||
            lower.match(/\.(jpg|jpeg|png|webp)(\?|$)/i));
  };

  const reactPropsMatch = html.match(/window\.REACT_PROPS\s*=\s*({[\s\S]*?});/);
  if (reactPropsMatch) {
    try {
      const propsData = JSON.parse(reactPropsMatch[1]);
      console.log('Found REACT_PROPS data');

      const extractImagesFromObject = (obj: any) => {
        if (!obj || typeof obj !== 'object') return;

        if (obj.images && Array.isArray(obj.images)) {
          obj.images.forEach((img: any) => {
            const urls = [img.large, img.original, img.url, img.medium, img.thumb].filter(Boolean);
            urls.forEach(url => {
              if (url && !seenUrls.has(url) && isValidProductImage(url)) {
                seenUrls.add(url);
                images.push(url);
                console.log('Added from REACT_PROPS:', url);
              }
            });
          });
        }

        for (const key in obj) {
          if (typeof obj[key] === 'object') {
            extractImagesFromObject(obj[key]);
          }
        }
      };

      extractImagesFromObject(propsData);
    } catch (e) {
      console.log('REACT_PROPS parse failed:', e.message);
    }
  }

  const jsonLdMatches = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of jsonLdMatches) {
    try {
      const data = JSON.parse(match[1]);
      if (data.image) {
        const imageUrls = Array.isArray(data.image) ? data.image : [data.image];
        imageUrls.forEach((img: string) => {
          if (typeof img === 'string' && img.startsWith('http') && !seenUrls.has(img) && isValidProductImage(img)) {
            seenUrls.add(img);
            images.push(img);
          }
        });
      }
    } catch (e) {
      console.log('JSON-LD parse failed');
    }
  }

  const dataImagesMatch = html.match(/data-images=["'](\[.*?\])["']/);
  if (dataImagesMatch) {
    try {
      const imageArray = JSON.parse(dataImagesMatch[1].replace(/&quot;/g, '"'));
      imageArray.forEach((img: any) => {
        const urls = [img.large, img.original, img.url, img.medium, img.thumb].filter(Boolean);
        urls.forEach(url => {
          if (url && !seenUrls.has(url) && isValidProductImage(url)) {
            seenUrls.add(url);
            images.push(url);
          }
        });
      });
    } catch (e) {
      console.log('data-images parse failed');
    }
  }

  const ogImageMatches = html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi);
  for (const match of ogImageMatches) {
    let src = match[1];
    if (src.startsWith('//')) src = 'https:' + src;
    if (!seenUrls.has(src) && isValidProductImage(src)) {
      seenUrls.add(src);
      images.unshift(src);
    }
  }

  const imgMatches = html.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi);
  for (const match of imgMatches) {
    let src = match[1];
    if (src.startsWith('//')) src = 'https:' + src;
    else if (src.startsWith('/')) src = new URL(baseUrl).origin + src;

    if (src.startsWith('http') && !seenUrls.has(src) && isValidProductImage(src)) {
      seenUrls.add(src);
      images.push(src);
    }
  }

  console.log(`Extracted ${images.length} images before filtering`);
  const filtered = images.filter(url => isValidProductImage(url));
  console.log(`${filtered.length} valid product images after filtering`);

  return filtered;
}

function extractBasicInfo(html: string): { title: string; description: string } {
  let title = '';
  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  if (ogTitleMatch) title = ogTitleMatch[1].trim();
  else {
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch) title = titleMatch[1].replace(/\s*\|\s*.*$/, '').trim();
  }

  let description = '';
  const descSectionMatch = html.match(/<div[^>]+class=["'][^"']*description[^"']*["'][^>]*>([\s\S]{0,3000}?)<\/div>/i);
  if (descSectionMatch) {
    description = descSectionMatch[1]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1000);
  } else {
    const ogDescMatch = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
    if (ogDescMatch) description = ogDescMatch[1].trim();
  }

  return { title, description };
}

async function fetchImageAsBase64(imageUrl: string): Promise<{ type: string; data: string } | null> {
  try {
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) return null;

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

    const mediaType = contentType.includes('png') ? 'image/png' :
                      contentType.includes('webp') ? 'image/webp' :
                      contentType.includes('gif') ? 'image/gif' : 'image/jpeg';

    return { type: mediaType, data: base64 };
  } catch (error) {
    console.error(`Failed to fetch image ${imageUrl}:`, error);
    return null;
  }
}

async function analyzeWithAI(title: string, description: string, html: string, images: string[]): Promise<Partial<AnalysisResult>> {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');

  console.log('API Key available:', !!apiKey);

  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY not found in environment');
    return basicPatternExtraction(title, description, html);
  }

  const cleanHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8000);

  const maxImages = Math.min(images.length, 10);
  console.log(`Fetching ${maxImages} images for AI vision analysis...`);

  const imagePromises = images.slice(0, maxImages).map(url => fetchImageAsBase64(url));
  const imageResults = await Promise.all(imagePromises);
  const validImages = imageResults.filter(img => img !== null);

  console.log(`Successfully loaded ${validImages.length} images out of ${maxImages}`);

  const contentBlocks: any[] = [
    {
      type: "text",
      text: `You are analyzing a jewelry product page to extract manufacturing specifications. Study the images and text carefully.

PRODUCT TITLE: ${title}

PRODUCT DESCRIPTION: ${description}

PAGE TEXT CONTENT:
${cleanHtml}

TASK: Extract ALL jewelry manufacturing details with extreme precision:

1. MAIN STONE INFORMATION:
   - Shape (ROUND, OVAL, MARQUISE, PEAR, EMERALD, PRINCESS, CUSHION, RADIANT, ASSCHER, HEART, BAGUETTE, etc.)
   - Count (total number of main/center stones)
   - Size (exact dimensions like "8x6mm" or "5mm")
   - Approximate carat weight

2. ALL STONE REQUIREMENTS (create separate entries for each stone type/position):
   - Stone type (DIAMOND, RUBY, SAPPHIRE, EMERALD, MOISSANITE, etc.)
   - Shape
   - Quantity (exact count)
   - Size/dimensions
   - Position (Center, Halo, Accent, Side, Pave, Channel, etc.)
   - Approximate carat weight per stone or total

3. DIMENSIONS:
   - Ring size (if mentioned)
   - Band width in mm
   - Any CEBA measurements (length x width x height)
   - Overall dimensions

4. METAL WEIGHTS:
   - .925 Silver weight in grams (if mentioned)
   - 10kt gold weight in grams (if mentioned)
   - 14kt gold weight in grams (if mentioned)
   - 18kt gold weight in grams (if mentioned)

5. IDENTIFICATION:
   - Model number or SKU
   - Any barcode

6. DESIGN DETAILS:
   - Setting type (prong, bezel, pave, channel, tension, etc.)
   - Style notes
   - Special features

CRITICAL:
- Look at the IMAGES to understand the stone arrangement
- If you see "1 center stone + 24 accent diamonds", create TWO stone requirement entries
- Count visible stones in images if quantities aren't specified
- Extract EXACT measurements when provided
- If information is not visible/available, use null

Return ONLY valid JSON (no markdown, no explanation):
{
  "model_number": "extracted or null",
  "description": "detailed description",
  "main_stone_shape": "SHAPE or null",
  "main_stone_count": number or null,
  "main_stone_size": "size or null",
  "main_stone_approx_ct": number or null,
  "ring_size": "size or null",
  "band_width": number or null,
  "ceba": "measurements or null",
  "weight_925_silver": number or null,
  "weight_10kt_gold": number or null,
  "weight_14kt_gold": number or null,
  "weight_18kt_gold": number or null,
  "stone_requirements": [
    {
      "stone_type": "DIAMOND",
      "shape": "OVAL",
      "quantity": 1,
      "size": "8x6mm",
      "position": "Center",
      "approx_ct": 1.5
    },
    {
      "stone_type": "DIAMOND",
      "shape": "ROUND",
      "quantity": 24,
      "size": "1.2mm",
      "position": "Halo",
      "approx_ct": 0.24
    }
  ]
}`
    }
  ];

  for (const img of validImages) {
    contentBlocks.push({
      type: "image",
      source: {
        type: "base64",
        media_type: img.type,
        data: img.data
      }
    });
  }

  try {
    console.log('Making Anthropic Vision API call with', validImages.length, 'images...');
    const aiResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 3000,
        messages: [{
          role: 'user',
          content: contentBlocks
        }]
      })
    });

    console.log('AI Response status:', aiResponse.status);

    if (aiResponse.ok) {
      const aiResult = await aiResponse.json();
      console.log('AI Result received, usage:', aiResult.usage);
      const content = aiResult.content[0].text;
      console.log('AI response length:', content.length);
      console.log('AI response preview:', content.substring(0, 800));

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const extracted = JSON.parse(jsonMatch[0]);
          console.log('Successfully extracted fields:', Object.keys(extracted));
          console.log('Stone requirements count:', extracted.stone_requirements?.length || 0);

          const basicData = basicPatternExtraction(title, description, html);
          return {
            ...basicData,
            ...extracted,
            stone_requirements: extracted.stone_requirements || basicData.stone_requirements || []
          };
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          console.error('Failed JSON:', jsonMatch[0].substring(0, 500));
        }
      } else {
        console.error('No JSON found in AI response');
      }
    } else {
      const errorText = await aiResponse.text();
      console.error('AI API error status:', aiResponse.status);
      console.error('AI API error body:', errorText.substring(0, 500));
    }
  } catch (error) {
    console.error('AI analysis failed with exception:', error);
    console.error('Error details:', error.message, error.stack?.substring(0, 500));
  }

  console.log('Falling back to basic pattern extraction');
  return basicPatternExtraction(title, description, html);
}

function basicPatternExtraction(title: string, description: string, html: string): Partial<AnalysisResult> {
  const result: Partial<AnalysisResult> = {};
  const text = `${title} ${description}`.toLowerCase();
  const fullText = `${text} ${html.toLowerCase()}`;

  const shapePatterns = {
    'OVAL': /\boval\b/i,
    'ROUND': /\b(round|brilliant)\b/i,
    'MARQUISE': /\bmarquise\b/i,
    'PEAR': /\bpear\b/i,
    'EMERALD': /\bemerald[\s-]cut\b/i,
    'PRINCESS': /\bprincess\b/i,
    'CUSHION': /\bcushion\b/i,
    'RADIANT': /\bradiant\b/i,
    'ASSCHER': /\basscher\b/i,
    'HEART': /\bheart\b/i,
    'BAGUETTE': /\bbaguette\b/i,
  };

  for (const [shape, pattern] of Object.entries(shapePatterns)) {
    if (pattern.test(text)) {
      result.main_stone_shape = shape;
      break;
    }
  }

  const countMatch = text.match(/(\d+)\s*(?:stone|diamond|carat|ct)/i);
  if (countMatch) {
    const count = parseInt(countMatch[1]);
    if (count > 0 && count < 500) {
      result.main_stone_count = count;
    }
  }

  const sizeMatch = text.match(/(\d+\.?\d*)\s*x\s*(\d+\.?\d*)\s*mm/i);
  if (sizeMatch) {
    result.main_stone_size = `${sizeMatch[1]}x${sizeMatch[2]}mm`;
  }

  const ctMatch = text.match(/(\d+\.?\d*)\s*(?:ct|carat)/i);
  if (ctMatch) {
    result.main_stone_approx_ct = parseFloat(ctMatch[1]);
  }

  const widthMatch = fullText.match(/(?:width|band)[:s]+(\d+\.?\d*)\s*mm/i);
  if (widthMatch) {
    result.band_width = parseFloat(widthMatch[1]);
  }

  const ringMatch = fullText.match(/(?:size|ring\s+size)[:s]+(\d+\.?\d*)/i);
  if (ringMatch) {
    result.ring_size = ringMatch[1];
  }

  if (result.main_stone_shape && result.main_stone_count) {
    result.stone_requirements = [{
      stone_type: 'DIAMOND',
      shape: result.main_stone_shape,
      quantity: result.main_stone_count,
      size: result.main_stone_size,
      position: 'Main',
      approx_ct: result.main_stone_approx_ct
    }];
  }

  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { url } = await req.json();
    if (!url) throw new Error('URL is required');

    console.log('Analyzing:', url);

    const { html, finalUrl } = await fetchPageContent(url);
    const { title, description } = extractBasicInfo(html);
    const images = extractAllImages(html, finalUrl);

    console.log('Basic extraction complete');
    console.log('Images found:', images.length);
    console.log('Title:', title);

    const aiAnalysis = await analyzeWithAI(title, description, html, images);

    const modelName = title.split(/[\s-]+/)[0] || 'MODEL-' + Date.now();

    const result: AnalysisResult = {
      model_number: modelName,
      description: description || title,
      foto1_url: images[0] || null,
      foto2_url: images[1] || null,
      foto3_url: images[2] || null,
      stl_file_url: null,
      source_url: finalUrl,
      ...aiAnalysis,
    };

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Saving to database...');

    let uniqueModelNumber = result.model_number;
    let attempt = 1;
    while (true) {
      const { data: existing } = await supabase
        .from('stl_files')
        .select('model_number')
        .eq('model_number', uniqueModelNumber)
        .maybeSingle();

      if (!existing) break;

      uniqueModelNumber = `${result.model_number}-${attempt}`;
      attempt++;
      if (attempt > 100) {
        uniqueModelNumber = `${result.model_number}-${Date.now()}`;
        break;
      }
    }

    console.log('Using model number:', uniqueModelNumber);

    const { data: stlFile, error: dbError } = await supabase
      .from('stl_files')
      .insert({
        model_number: uniqueModelNumber,
        description: result.description,
        foto1_url: result.foto1_url,
        foto2_url: result.foto2_url,
        foto3_url: result.foto3_url,
        stl_file_url: result.stl_file_url,
        source_url: result.source_url,
        main_stone_shape: result.main_stone_shape,
        main_stone_count: result.main_stone_count,
        main_stone_size: result.main_stone_size,
        main_stone_approx_ct: result.main_stone_approx_ct,
        ring_size: result.ring_size,
        band_width: result.band_width,
        ceba: result.ceba,
        weight_925_silver: result.weight_925_silver,
        weight_10kt_gold: result.weight_10kt_gold,
        weight_14kt_gold: result.weight_14kt_gold,
        weight_18kt_gold: result.weight_18kt_gold,
        photos: images
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      throw new Error(`Failed to save to database: ${dbError.message}`);
    }

    console.log('STL file saved:', stlFile.id);

    if (result.stone_requirements && result.stone_requirements.length > 0 && stlFile) {
      const stoneReqs = result.stone_requirements.map(req => ({
        stl_file_id: stlFile.id,
        stone_type: req.stone_type,
        shape: req.shape,
        quantity: req.quantity,
        size: req.size,
        carat_weight: req.approx_ct,
        position: req.position
      }));

      const { error: reqError } = await supabase
        .from('stl_stone_requirements')
        .insert(stoneReqs);

      if (reqError) {
        console.error('Stone requirements error:', reqError);
      } else {
        console.log(`Saved ${stoneReqs.length} stone requirements`);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      data: result,
      savedId: stlFile.id,
      debug: {
        title,
        imageCount: images.length,
        allImages: images,
        validImageUrls: images.slice(0, 10),
        finalUrl,
        aiUsed: !!aiAnalysis.stone_requirements && aiAnalysis.stone_requirements.length > 0,
        hasApiKey: !!Deno.env.get('ANTHROPIC_API_KEY'),
        extractedFields: Object.keys(aiAnalysis),
        stoneReqCount: aiAnalysis.stone_requirements?.length || 0
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
