import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, Cache-Control",
};

interface AnalysisRequest {
  images: string[];
  description?: string;
  modelNumber: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { images, description, modelNumber }: AnalysisRequest = await req.json();

    if (!images || images.length === 0) {
      return new Response(
        JSON.stringify({ error: "No images provided" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const anthropicApiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!anthropicApiKey) {
      return new Response(
        JSON.stringify({ 
          error: "ANTHROPIC_API_KEY not configured",
          details: "Please configure ANTHROPIC_API_KEY in Supabase Edge Functions Secrets: https://supabase.com/dashboard/project/kmwsauzwbzlwlbcvmidy/settings/functions"
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const imageContent = await Promise.all(
      images.slice(0, 5).map(async (imageUrl) => {
        try {
          const imageResponse = await fetch(imageUrl);
          
          if (!imageResponse.ok) {
            return null;
          }

          const imageBuffer = await imageResponse.arrayBuffer();
          const base64Image = btoa(
            String.fromCharCode(...new Uint8Array(imageBuffer))
          );

          const contentType = imageResponse.headers.get("content-type") || "image/jpeg";
          const mediaType = contentType.includes("png") ? "image/png" :
                           contentType.includes("webp") ? "image/webp" :
                           "image/jpeg";

          return {
            type: "image" as const,
            source: {
              type: "base64" as const,
              media_type: mediaType,
              data: base64Image,
            },
          };
        } catch (error) {
          console.error("Failed to fetch image:", error);
          return null;
        }
      })
    );

    const validImages = imageContent.filter((img) => img !== null);

    if (validImages.length === 0) {
      return new Response(
        JSON.stringify({ 
          error: "Could not load any images",
          details: "All images failed to load. Please check image URLs."
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const analysisPrompt = `You are an ULTRA-PRECISE jewelry analyzer powered by Claude Opus 4 - the most advanced vision AI model.

🎯 CRITICAL ACCURACY REQUIREMENTS:
- You MUST be CONSERVATIVE in your counts - undercount rather than overcount
- If you cannot see a stone CLEARLY, DO NOT count it
- ONLY count stones you can VERIFY across multiple image angles
- If images are unclear or ambiguous, provide a RANGE (e.g., "18-24 stones")
- ALWAYS include detailed warnings about uncertainty

🚫 FORBIDDEN: Making up numbers, guessing, or providing inaccurate counts

${description ? `
🔴🔴🔴 CRITICAL - READ THIS DESCRIPTION FIRST 🔴🔴🔴

DESCRIPTION TEXT:
"${description}"

⚠️ MANDATORY DESCRIPTION PARSING INSTRUCTIONS - DO THIS FIRST:

1. **FIND THE "Diamond :- X mm - Y Pic" PATTERN**
   Example: "Diamond :- 1.60 mm - 24 Pic, 1.20 mm - 36 Pic"
   - "1.60 mm - 24 Pic" = 24 stones of 1.60mm diameter
   - "1.20 mm - 36 Pic" = 36 stones of 1.20mm diameter
   - TOTAL = 24 + 36 = 60 stones

2. **EXTRACT ALL STONE COUNTS FROM DESCRIPTION**
   - Look for patterns: "X mm - Y Pic" means Y pieces of size X mm
   - Look for patterns: "X stones", "Y diamonds", "Z pieces"
   - ADD ALL NUMBERS TOGETHER for total count

3. **EXTRACT METAL WEIGHTS FROM DESCRIPTION**
   - Look for: "18 Kt - X gm" or "18Kt-Xgm" format
   - Extract: 10kt, 14kt, 18kt gold weights AND silver weight

4. **EXTRACT OTHER DATA**
   - Diamond weight in carats ("0.80 Ct")
   - Ring size ("US 7")
   - Width ("9.20 mm")

🔴 THE DESCRIPTION IS THE TRUTH - Images are SECONDARY verification only!

` : `
⚠️ WARNING: NO DESCRIPTION PROVIDED - Using visual analysis only

ULTRA-CONSERVATIVE MODE ACTIVATED:
- Count ONLY stones you can CLEARLY see and verify
- Provide RANGES instead of exact counts (e.g., "15-20 stones")
- Include HIGH confidence warnings about uncertainty
- Check for specification tables/text in images - they are MORE accurate than visual counting
- If you see ANY specification table with stone counts, USE THAT NUMBER

`}

YOU MUST EXAMINE ALL ${validImages.length} images CAREFULLY.

⚠️ CRITICAL STONE COUNTING RULES - FOLLOW EXACTLY:

1. **EXAMINE EVERY SINGLE IMAGE THOROUGHLY**
   - Look at EACH image from DIFFERENT angles to see ALL stones
   - Stones visible in one image may NOT be visible in others
   - COUNT stones from MULTIPLE views to get the COMPLETE count
   - COMBINE counts from all angles - don't just use one image

2. **READ TEXT/TABLES FIRST - THEY ARE THE MOST ACCURATE**
   - If ANY image shows specification tables with stone counts, USE THAT NUMBER
   - Tables show: "Diamond Qty", "Colour Stone Qty", stone sizes, CEBA dimensions
   - Table data includes: Metal weights (.925, 10kt, 14kt, 18kt gold in grams)
   - Extract: STL volume (mm³), ring sizes, band widths, ALL specifications
   - **TABLES ARE TRUTH - Use table numbers over visual estimates**

3. **VISUAL STONE COUNTING METHODOLOGY**
   - Count EVERY visible stone in EACH image separately
   - Look for stones in: Center, Halo rings, Pave bands, Side positions, Hidden areas
   - Check ALL surfaces: Top, sides, shank, gallery, underneath
   - Count stones by TYPE: Main stones vs accent stones vs pave stones
   - For pave/micro-pave: Estimate total based on visible area and density
   - VERY SMALL STONES count too - don't ignore tiny accent stones

4. **COMBINE ALL DATA SOURCES**
   - If table says "260 stones" but you see 9 large stones, the table is counting ALL stones including tiny pave
   - Separate by stone groups: Main/Center stones, Halo stones, Pave/Accent stones
   - Each group needs: exact count, stone type, shape, size, position

5. **STONE IDENTIFICATION**
   - Stone types: DIAMOND, RUBY, SAPPHIRE, EMERALD, AMETHYST, etc.
   - Stone shapes: ROUND, OVAL, PEAR, MARQUISE, PRINCESS, EMERALD_CUT, CUSHION, BAGUETTE, etc.
   - Setting types: PRONG, PAVE, BEZEL, CHANNEL, TENSION, etc.

Return EXACT JSON format:
{
  "totalStones": <TOTAL from description - MANDATORY if description provided>,
  "stoneGroups": [
    {
      "type": "Group 1" | "Group 2" | etc (from description: "1.60mm - 24 Pic" is Group 1),
      "stoneType": "DIAMOND" | "RUBY" | "SAPPHIRE" | etc,
      "shape": "ROUND" (usually round unless specified),
      "count": <EXACT number from description - e.g., 24 or 36>,
      "estimatedSize": "exact mm from description - e.g., '1.60mm' or '1.20mm'",
      "position": "Accent" | "Pave" | "Center" (based on size/quantity),
      "confidence": 1.0 (if from description),
      "notes": "Extracted from description: 1.60 mm - 24 Pic"
    }
  ],
  "extractedData": {
    "diamond_weight_ct": <carats from description>,
    "weight_925_silver": <grams - extract from "Silver - X gm">,
    "weight_10kt_gold": <grams - extract from "10 Kt - X gm">,
    "weight_14kt_gold": <grams - extract from "14 Kt - X gm">,
    "weight_18kt_gold": <grams - extract from "18 Kt - X gm">,
    "ring_size": "extract from description like 'US 7'",
    "band_width": <mm - extract from "width :- X mm">
  },
  "settingStyle": "based on images and description",
  "analysis": "🔴 MUST START WITH: 'From description: Found X stones in Y groups...' then explain your parsing",
  "recommendations": ["suggestions"],
  "warnings": ["If description parsing failed, describe why"]
}

🔴 CRITICAL EXAMPLE - If description says "Diamond :- 1.60 mm - 24 Pic, 1.20 mm - 36 Pic":
{
  "totalStones": 60,
  "stoneGroups": [
    {
      "type": "Group 1 - Smaller stones",
      "stoneType": "DIAMOND",
      "shape": "ROUND",
      "count": 36,
      "estimatedSize": "1.20mm",
      "position": "Pave/Accent",
      "confidence": 1.0,
      "notes": "From description: 1.20 mm - 36 Pic"
    },
    {
      "type": "Group 2 - Larger stones",
      "stoneType": "DIAMOND",
      "shape": "ROUND",
      "count": 24,
      "estimatedSize": "1.60mm",
      "position": "Accent",
      "confidence": 1.0,
      "notes": "From description: 1.60 mm - 24 Pic"
    }
  ],
  "extractedData": {
    "diamond_weight_ct": 0.80,
    "weight_925_silver": 3.50,
    "weight_10kt_gold": 3.70,
    "weight_14kt_gold": 4.20,
    "weight_18kt_gold": 4.70,
    "ring_size": "US 7",
    "band_width": 9.20
  }
}

🔴 CRITICAL: If you can't see ALL stones clearly, if counts don't match between images/tables, or if you're unsure - PUT DETAILED WARNINGS!`;

    const modelToUse = "claude-opus-4-20250514";
    const maxTokens = 16384;

    const requestBody = {
      model: modelToUse,
      max_tokens: maxTokens,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: analysisPrompt,
            },
            ...validImages,
          ],
        },
      ],
    };

    let claudeResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicApiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(requestBody),
    });

    // DO NOT FALLBACK TO WEAKER MODELS - Opus 4 only for accuracy

    if (!claudeResponse.ok) {
      const errorText = await claudeResponse.text();
      let errorObj;
      try {
        errorObj = JSON.parse(errorText);
      } catch {
        errorObj = { error: errorText };
      }

      console.error("Claude API Error Response:", JSON.stringify(errorObj, null, 2));
      console.error("Status:", claudeResponse.status);

      if (errorObj.error && errorObj.error.type === "not_found_error" && errorObj.error.message.includes("model:")) {
        return new Response(
          JSON.stringify({
            error: "API Key Issue",
            details: "Your Anthropic API key doesn't have access to Claude Opus 4 model.\n\nTo fix this:\n1. Go to https://supabase.com/dashboard/project/kmwsauzwbzlwlbcvmidy/settings/functions\n2. Click 'Secrets' or 'Environment Variables'\n3. Add secret: ANTHROPIC_API_KEY = your-api-key\n4. Get API key from https://console.anthropic.com/\n5. Ensure billing is enabled on your Anthropic account\n6. Ensure your account has access to Claude Opus 4"
          }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const errorDetails = errorObj.error?.message
        ? `${errorObj.error.type || 'Error'}: ${errorObj.error.message}`
        : (typeof errorObj.error === 'string' ? errorObj.error : errorText);

      return new Response(
        JSON.stringify({
          error: "Claude API Error",
          details: errorDetails,
          fullErrorType: errorObj.error?.type,
          statusCode: claudeResponse.status
        }),
        {
          status: claudeResponse.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const claudeData = await claudeResponse.json();
    const analysisText = claudeData.content[0].text;

    let analysisResult;
    try {
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0]);
      } else {
        analysisResult = {
          totalStones: 0,
          stoneGroups: [],
          extractedData: {},
          settingStyle: "Unknown",
          analysis: analysisText,
          recommendations: ["Manual verification recommended"],
          warnings: ["Could not parse structured data from analysis"],
        };
      }
    } catch (parseError) {
      analysisResult = {
        totalStones: 0,
        stoneGroups: [],
        extractedData: {},
        settingStyle: "Unknown",
        analysis: analysisText,
        recommendations: ["Manual verification recommended"],
        warnings: ["Response parsing error"],
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: analysisResult,
        imagesAnalyzed: validImages.length,
        modelUsed: modelToUse,
        analysisVersion: 3
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Analysis failed:", error);
    return new Response(
      JSON.stringify({
        error: "Analysis failed",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});