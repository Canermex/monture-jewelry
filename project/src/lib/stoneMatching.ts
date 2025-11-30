import type { LooseStone, StlStoneRequirement } from './database.types';

export interface StoneMatch {
  requirement: StlStoneRequirement;
  matchedStones: LooseStone[];
  isFullyMatched: boolean;
  remainingQuantity: number;
}

export interface MatchResult {
  matches: StoneMatch[];
  isComplete: boolean;
  totalCost: number;
}

function normalizeStoneType(type: string): string {
  return type.toUpperCase().trim();
}

function normalizeShape(shape: string): string {
  return shape.toUpperCase().trim();
}

function parseSizeString(size: string | null): { length?: number; width?: number; height?: number } | null {
  if (!size) return null;

  const cleaned = size.replace(/[^\d.*x]/gi, '');
  const parts = cleaned.split(/[*x]/i).map(p => parseFloat(p)).filter(n => !isNaN(n));

  if (parts.length === 0) return null;
  if (parts.length === 1) return { length: parts[0] };
  if (parts.length === 2) return { length: parts[0], width: parts[1] };
  if (parts.length >= 3) return { length: parts[0], width: parts[1], height: parts[2] };

  return null;
}

function sizesMatch(reqSize: string | null, stoneSize: string | null, tolerance: number = 0.1): boolean {
  if (!reqSize && !stoneSize) return true;
  if (!reqSize || !stoneSize) return false;

  const req = parseSizeString(reqSize);
  const stone = parseSizeString(stoneSize);

  if (!req || !stone) return false;

  const checkDimension = (reqDim?: number, stoneDim?: number): boolean => {
    if (!reqDim && !stoneDim) return true;
    if (!reqDim || !stoneDim) return false;
    return Math.abs(reqDim - stoneDim) <= tolerance;
  };

  return checkDimension(req.length, stone.length) &&
         checkDimension(req.width, stone.width) &&
         checkDimension(req.height, stone.height);
}

function caratMatches(reqCarat: number | null, stoneCarat: number | null, tolerance: number = 0.05): boolean {
  if (!reqCarat && !stoneCarat) return true;
  if (!reqCarat || !stoneCarat) return false;
  return Math.abs(reqCarat - stoneCarat) <= tolerance;
}

export function findMatchingStones(
  requirement: StlStoneRequirement,
  availableStones: LooseStone[]
): LooseStone[] {
  const reqType = normalizeStoneType(requirement.stone_type);
  const reqShape = normalizeShape(requirement.shape);

  const matches = availableStones.filter(stone => {
    if (stone.status !== 'AVAILABLE') return false;
    if (stone.quantity <= 0) return false;

    const stoneType = normalizeStoneType(stone.stone_type);
    const stoneShape = normalizeShape(stone.shape);

    if (stoneType !== reqType) return false;
    if (stoneShape !== reqShape) return false;

    if (!sizesMatch(requirement.size, stone.size)) return false;

    if (!caratMatches(requirement.carat_weight, stone.carat_weight)) return false;

    return true;
  });

  matches.sort((a, b) => {
    const aPriority = (a.price_per_ct || 0) + (a.carat_weight || 0) * 0.1;
    const bPriority = (b.price_per_ct || 0) + (b.carat_weight || 0) * 0.1;
    return aPriority - bPriority;
  });

  return matches;
}

export function matchStonesForOrder(
  requirements: StlStoneRequirement[],
  availableStones: LooseStone[]
): MatchResult {
  const matches: StoneMatch[] = [];
  let totalCost = 0;

  for (const requirement of requirements) {
    const matchedStones = findMatchingStones(requirement, availableStones);

    let remainingQuantity = requirement.quantity;
    const selectedStones: LooseStone[] = [];

    for (const stone of matchedStones) {
      if (remainingQuantity <= 0) break;

      const quantityToUse = Math.min(stone.quantity, remainingQuantity);
      selectedStones.push(stone);
      remainingQuantity -= quantityToUse;

      const stoneCost = (stone.price_per_ct || 0) * (stone.carat_weight || 0) * quantityToUse;
      totalCost += stoneCost;
    }

    matches.push({
      requirement,
      matchedStones: selectedStones,
      isFullyMatched: remainingQuantity === 0,
      remainingQuantity
    });
  }

  const isComplete = matches.every(m => m.isFullyMatched);

  return {
    matches,
    isComplete,
    totalCost
  };
}

export function calculateOrderCost(orderStones: { stone: LooseStone; quantity: number }[]): number {
  return orderStones.reduce((total, { stone, quantity }) => {
    const cost = (stone.price_per_ct || 0) * (stone.carat_weight || 0) * quantity;
    return total + cost;
  }, 0);
}
