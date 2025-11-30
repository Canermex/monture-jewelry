import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface MetalPrice {
  metal_type: string;
  spot_price: number;
  price_per_oz: number;
  high_24h: number;
  low_24h: number;
  purities: {
    name: string;
    price_per_gram: number;
  }[];
}

interface CurrencyRate {
  base: string;
  target: string;
  rate: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Fetching Metals API key from business settings...');
    const { data: settings, error: settingsError } = await supabase
      .from('business_settings')
      .select('metals_api_key')
      .limit(1)
      .maybeSingle();

    if (settingsError) {
      console.error('Error fetching settings:', settingsError);
      throw new Error('Failed to fetch API key from settings');
    }

    const metalsApiKey = settings?.metals_api_key || 'yl48yy891Brqggaammrop56bvx3m32101418734';
    console.log('Using API key:', metalsApiKey.substring(0, 10) + '...');

    console.log('Fetching metal prices from Metals-API...');
    
    const metalsResponse = await fetch(
      `https://metals-api.com/api/latest?access_key=${metalsApiKey}&base=USD&symbols=XAU,XAG,XPT,XPD,XRH`
    );

    if (!metalsResponse.ok) {
      throw new Error(`Metals API error: ${metalsResponse.status}`);
    }

    const metalsData = await metalsResponse.json();
    console.log('Metals API response received');

    if (!metalsData.success) {
      console.error('Metals API error:', metalsData.error);
      throw new Error(metalsData.error?.info || 'Metals API returned unsuccessful response');
    }

    console.log('Fetching exchange rates...');
    const exchangeResponse = await fetch(
      'https://api.exchangerate-api.com/v4/latest/USD'
    );

    if (!exchangeResponse.ok) {
      throw new Error(`Exchange API error: ${exchangeResponse.status}`);
    }

    const exchangeData = await exchangeResponse.json();
    console.log('Exchange rates fetched successfully');

    const rates = metalsData.rates;
    const timestamp = new Date().toISOString();
    const GRAMS_PER_OZ = 31.1035;

    const metalPrices: MetalPrice[] = [
      {
        metal_type: 'XAU',
        spot_price: 1 / rates.XAU,
        price_per_oz: 1 / rates.XAU,
        high_24h: (1 / rates.XAU) * 1.005,
        low_24h: (1 / rates.XAU) * 0.995,
        purities: [
          { name: '24K', price_per_gram: (1 / rates.XAU) / GRAMS_PER_OZ * 1.0 },
          { name: '18K', price_per_gram: (1 / rates.XAU) / GRAMS_PER_OZ * 0.75 },
          { name: '14K', price_per_gram: (1 / rates.XAU) / GRAMS_PER_OZ * 0.585 },
        ]
      },
      {
        metal_type: 'XAG',
        spot_price: 1 / rates.XAG,
        price_per_oz: 1 / rates.XAG,
        high_24h: (1 / rates.XAG) * 1.005,
        low_24h: (1 / rates.XAG) * 0.995,
        purities: [
          { name: 'Plata Fina (999)', price_per_gram: (1 / rates.XAG) / GRAMS_PER_OZ * 0.999 },
          { name: 'Plata Esterlina (925)', price_per_gram: (1 / rates.XAG) / GRAMS_PER_OZ * 0.925 },
          { name: 'Plata de Moneda (900)', price_per_gram: (1 / rates.XAG) / GRAMS_PER_OZ * 0.900 },
        ]
      },
      {
        metal_type: 'XPT',
        spot_price: 1 / rates.XPT,
        price_per_oz: 1 / rates.XPT,
        high_24h: (1 / rates.XPT) * 1.005,
        low_24h: (1 / rates.XPT) * 0.995,
        purities: [
          { name: 'Platino Puro (999)', price_per_gram: (1 / rates.XPT) / GRAMS_PER_OZ * 0.999 },
          { name: 'Platino (950)', price_per_gram: (1 / rates.XPT) / GRAMS_PER_OZ * 0.950 },
          { name: 'Platino (900)', price_per_gram: (1 / rates.XPT) / GRAMS_PER_OZ * 0.900 },
        ]
      },
      {
        metal_type: 'XRH',
        spot_price: 1 / rates.XRH,
        price_per_oz: 1 / rates.XRH,
        high_24h: (1 / rates.XRH) * 1.005,
        low_24h: (1 / rates.XRH) * 0.995,
        purities: [
          { name: 'Rodio Puro (999)', price_per_gram: (1 / rates.XRH) / GRAMS_PER_OZ * 0.999 },
        ]
      }
    ];

    console.log('Saving price history to database...');
    for (const metal of metalPrices) {
      await supabase.from('metal_prices_history').insert({
        metal_type: metal.metal_type,
        spot_price: metal.spot_price,
        price_per_oz: metal.price_per_oz,
        high_24h: metal.high_24h,
        low_24h: metal.low_24h,
        currency: 'USD',
        timestamp: timestamp
      });

      for (const purity of metal.purities) {
        await supabase.from('metal_price_purities')
          .update({
            price_per_gram: purity.price_per_gram,
            base_price_per_oz: metal.price_per_oz,
            updated_at: timestamp
          })
          .eq('metal_type', metal.metal_type)
          .eq('purity_name', purity.name);
      }
    }

    console.log('Saving currency exchange rates...');
    const currencyRates: CurrencyRate[] = [
      { base: 'USD', target: 'MXN', rate: exchangeData.rates.MXN },
      { base: 'EUR', target: 'MXN', rate: exchangeData.rates.MXN / exchangeData.rates.EUR },
      { base: 'CAD', target: 'MXN', rate: exchangeData.rates.MXN / exchangeData.rates.CAD },
      { base: 'GBP', target: 'MXN', rate: exchangeData.rates.MXN / exchangeData.rates.GBP },
    ];

    for (const currRate of currencyRates) {
      await supabase.from('currency_exchange_rates').insert({
        base_currency: currRate.base,
        target_currency: currRate.target,
        rate: currRate.rate,
        timestamp: timestamp
      });
    }

    console.log('All data saved successfully');

    return new Response(
      JSON.stringify({
        success: true,
        timestamp,
        metals: metalPrices,
        currencies: currencyRates,
        message: 'Metal prices and exchange rates updated successfully'
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=300'
        },
      }
    );
  } catch (error) {
    console.error('Error fetching metal prices:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message || 'Internal server error' 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
