import type { MetalPricesData } from './metalPricesService';
import type { StlFile } from './database.types';

export interface CostBreakdown {
  // Metal costs
  metalType: string;
  metalWeight: number;
  metalPricePerGram: number;
  metalCost: number;

  // Stone costs
  stonesCost: number;
  stonesCount: number;

  // Labor costs
  laborCost: number;

  // Totals
  totalCost: number;
  profitMargin: number;
  profitPercentage: number;
  suggestedPrice: number;
  finalPrice: number;
}

/**
 * Calculate metal price per gram based on karat/purity
 */
export function getMetalPricePerGram(
  metalPrices: MetalPricesData,
  metalKarat: string
): number {
  // Map karat/purity to metal type and purity name
  const metalMap: Record<string, { type: 'XAU' | 'XAG' | 'XPT', purity: string }> = {
    '10kt': { type: 'XAU', purity: '10K' },
    '14kt': { type: 'XAU', purity: '14K' },
    '18kt': { type: 'XAU', purity: '18K' },
    '22kt': { type: 'XAU', purity: '22K' },
    '925 Silver': { type: 'XAG', purity: '925' },
    'Platinum': { type: 'XPT', purity: '950' },
  };

  const metalInfo = metalMap[metalKarat];
  if (!metalInfo) {
    console.warn(`Unknown metal karat: ${metalKarat}`);
    return 0;
  }

  const metal = metalPrices.metals.find(m => m.metal_type === metalInfo.type);
  if (!metal) {
    console.warn(`Metal type not found: ${metalInfo.type}`);
    return 0;
  }

  // Try to find exact purity match
  const purity = metal.purities.find(p =>
    p.name.includes(metalInfo.purity) || p.name.includes(metalKarat)
  );

  if (purity) {
    return purity.price_per_gram;
  }

  // Fallback: calculate from spot price
  // Convert price per oz to price per gram (1 oz = 31.1035 grams)
  const spotPricePerGram = metal.price_per_oz / 31.1035;

  // Apply purity factor
  const purityFactors: Record<string, number> = {
    '10K': 0.4167, // 10/24
    '14K': 0.5833, // 14/24
    '18K': 0.75,   // 18/24
    '22K': 0.9167, // 22/24
    '925': 0.925,  // 92.5%
    '950': 0.95,   // 95%
  };

  const factor = purityFactors[metalInfo.purity] || 1;
  return spotPricePerGram * factor * 1.15; // Add 15% markup for fabrication
}

/**
 * Get estimated metal weight for a model based on karat
 */
export function getEstimatedWeight(file: StlFile, metalKarat: string): number {
  const weightMap: Record<string, keyof StlFile> = {
    '10kt': 'weight_10kt_gold',
    '14kt': 'weight_14kt_gold',
    '18kt': 'weight_18kt_gold',
    '925 Silver': 'weight_925_silver',
  };

  const weightField = weightMap[metalKarat];
  if (weightField && file[weightField]) {
    return Number(file[weightField]);
  }

  // Fallback: try to estimate from other weights if available
  if (file.weight_14kt_gold) {
    const baseWeight = Number(file.weight_14kt_gold);
    // Adjust based on density differences
    if (metalKarat === '10kt') return baseWeight * 0.95;
    if (metalKarat === '18kt') return baseWeight * 1.05;
    if (metalKarat === '925 Silver') return baseWeight * 0.50; // Silver is less dense
  }

  return 0;
}

/**
 * Calculate comprehensive cost breakdown for an order item
 */
export function calculateItemCost(
  file: StlFile,
  metalKarat: string,
  quantity: number,
  metalPrices: MetalPricesData,
  assignedStones: any[] = [],
  customLaborCost?: number
): CostBreakdown {
  // Calculate metal cost
  const metalWeight = getEstimatedWeight(file, metalKarat);
  const metalPricePerGram = getMetalPricePerGram(metalPrices, metalKarat);
  const metalCost = metalWeight * metalPricePerGram * quantity;

  // Calculate stones cost
  let stonesCost = 0;
  let stonesCount = 0;

  assignedStones.forEach(stone => {
    // You can add stone pricing logic here
    // For now, we'll use a simple estimation
    stonesCount += stone.quantity || 1;
    // Add actual stone pricing when available
  });

  // Calculate labor cost
  // Base labor cost depends on complexity and metal type
  let baseLaborCost = customLaborCost || 0;

  if (!customLaborCost) {
    // Estimate based on weight and complexity
    if (metalWeight < 2) {
      baseLaborCost = 50; // Small piece
    } else if (metalWeight < 5) {
      baseLaborCost = 100; // Medium piece
    } else if (metalWeight < 10) {
      baseLaborCost = 200; // Large piece
    } else {
      baseLaborCost = 300; // Very large piece
    }

    // Add cost for stone setting
    if (stonesCount > 0) {
      baseLaborCost += stonesCount * 10; // $10 per stone setting
    }
  }

  const laborCost = baseLaborCost * quantity;

  // Calculate totals
  const totalCost = metalCost + stonesCost + laborCost;

  // Suggested pricing with profit margins
  const profitPercentage = 40; // 40% profit margin
  const profitMargin = totalCost * (profitPercentage / 100);
  const suggestedPrice = totalCost + profitMargin;

  return {
    metalType: metalKarat,
    metalWeight,
    metalPricePerGram,
    metalCost,
    stonesCost,
    stonesCount,
    laborCost,
    totalCost,
    profitMargin,
    profitPercentage,
    suggestedPrice,
    finalPrice: suggestedPrice,
  };
}

/**
 * Calculate total cost for multiple order items
 */
export function calculateTotalOrderCost(
  items: Array<{
    file: StlFile;
    metalKarat: string;
    quantity: number;
    assignedStones?: any[];
    customLaborCost?: number;
  }>,
  metalPrices: MetalPricesData
): {
  items: CostBreakdown[];
  totalMetalCost: number;
  totalStonesCost: number;
  totalLaborCost: number;
  grandTotal: number;
  totalProfit: number;
  suggestedTotal: number;
} {
  const itemBreakdowns = items.map(item =>
    calculateItemCost(
      item.file,
      item.metalKarat,
      item.quantity,
      metalPrices,
      item.assignedStones,
      item.customLaborCost
    )
  );

  const totalMetalCost = itemBreakdowns.reduce((sum, item) => sum + item.metalCost, 0);
  const totalStonesCost = itemBreakdowns.reduce((sum, item) => sum + item.stonesCost, 0);
  const totalLaborCost = itemBreakdowns.reduce((sum, item) => sum + item.laborCost, 0);
  const grandTotal = itemBreakdowns.reduce((sum, item) => sum + item.totalCost, 0);
  const totalProfit = itemBreakdowns.reduce((sum, item) => sum + item.profitMargin, 0);
  const suggestedTotal = itemBreakdowns.reduce((sum, item) => sum + item.suggestedPrice, 0);

  return {
    items: itemBreakdowns,
    totalMetalCost,
    totalStonesCost,
    totalLaborCost,
    grandTotal,
    totalProfit,
    suggestedTotal,
  };
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number, currency: 'USD' | 'MXN' = 'USD'): string {
  return new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
