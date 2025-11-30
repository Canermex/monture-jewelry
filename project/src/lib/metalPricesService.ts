import { supabase } from './supabase';

export interface MetalPurity {
  name: string;
  price_per_gram: number;
}

export interface MetalPrice {
  metal_type: 'XAU' | 'XAG' | 'XPT' | 'XPD' | 'XRH';
  spot_price: number;
  price_per_oz: number;
  high_24h: number;
  low_24h: number;
  purities: MetalPurity[];
}

export interface CurrencyRate {
  base: string;
  target: string;
  rate: number;
}

export interface MetalPricesData {
  metals: MetalPrice[];
  currencies: CurrencyRate[];
  timestamp: string;
}

const CACHE_KEY = 'metal_prices_cache';
const CACHE_DURATION = 5 * 60 * 1000;

export async function fetchLatestMetalPrices(): Promise<MetalPricesData> {
  try {
    const cached = getCachedPrices();
    if (cached) {
      console.log('Using cached metal prices');
      return cached;
    }

    console.log('Fetching fresh metal prices from edge function...');
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fetch-metal-prices`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      console.warn('Edge function failed, trying database fallback...');
      return await fetchFromDatabase();
    }

    const data = await response.json();

    if (data.success) {
      const result: MetalPricesData = {
        metals: data.metals,
        currencies: data.currencies,
        timestamp: data.timestamp
      };

      setCachedPrices(result);
      return result;
    }

    throw new Error('API returned unsuccessful response');
  } catch (error) {
    console.error('Error fetching metal prices:', error);
    return await fetchFromDatabase();
  }
}

async function fetchFromDatabase(): Promise<MetalPricesData> {
  console.log('Fetching prices from database...');

  const { data: priceHistory, error: priceError } = await supabase
    .from('metal_prices_history')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(3);

  if (priceError) throw priceError;

  const { data: purities, error: purityError } = await supabase
    .from('metal_price_purities')
    .select('*');

  if (purityError) throw purityError;

  const { data: currencies, error: currError } = await supabase
    .from('currency_exchange_rates')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(3);

  if (currError) throw currError;

  const metals: MetalPrice[] = [];
  const metalTypes = ['XAU', 'XAG', 'XPT', 'XRH'] as const;

  for (const metalType of metalTypes) {
    const latest = priceHistory?.find(p => p.metal_type === metalType);
    if (!latest) continue;

    const metalPurities = purities
      ?.filter(p => p.metal_type === metalType)
      .map(p => ({
        name: p.purity_name,
        price_per_gram: Number(p.price_per_gram) || 0
      })) || [];

    metals.push({
      metal_type: metalType,
      spot_price: Number(latest.spot_price),
      price_per_oz: Number(latest.price_per_oz),
      high_24h: Number(latest.high_24h) || Number(latest.spot_price) * 1.005,
      low_24h: Number(latest.low_24h) || Number(latest.spot_price) * 0.995,
      purities: metalPurities
    });
  }

  const currencyRates: CurrencyRate[] = [];
  const pairs = [
    { base: 'USD', target: 'MXN' },
    { base: 'EUR', target: 'MXN' },
    { base: 'CAD', target: 'MXN' },
    { base: 'GBP', target: 'MXN' }
  ];

  for (const pair of pairs) {
    const rate = currencies?.find(
      c => c.base_currency === pair.base && c.target_currency === pair.target
    );

    if (rate) {
      currencyRates.push({
        base: rate.base_currency,
        target: rate.target_currency,
        rate: Number(rate.rate)
      });
    }
  }

  return {
    metals,
    currencies: currencyRates,
    timestamp: priceHistory?.[0]?.timestamp || new Date().toISOString()
  };
}

function getCachedPrices(): MetalPricesData | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;

    const { data, timestamp } = JSON.parse(cached);
    const age = Date.now() - new Date(timestamp).getTime();

    if (age < CACHE_DURATION) {
      return data;
    }

    localStorage.removeItem(CACHE_KEY);
    return null;
  } catch {
    return null;
  }
}

function setCachedPrices(data: MetalPricesData): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      data,
      timestamp: new Date().toISOString()
    }));
  } catch (error) {
    console.warn('Failed to cache prices:', error);
  }
}

export function clearPriceCache(): void {
  localStorage.removeItem(CACHE_KEY);
}

export function formatPrice(price: number, decimals: number = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(price);
}

export function formatPriceMXN(price: number, decimals: number = 2): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(price);
}
