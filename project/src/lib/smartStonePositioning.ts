import type { StlStoneRequirement } from './database.types';
import * as THREE from 'three';

interface StoneWithPosition {
  position: { x: number; y: number; z: number };
  size: number;
  color: string;
  shape: string;
}

interface StoneGroup {
  type: string;
  stoneType: string;
  shape: string;
  count: number;
  estimatedSize: string;
  position: string;
  confidence: number;
  color?: string;
  stones: StoneWithPosition[];
}

function getColorForStoneType(stoneType: string): string {
  const colorMap: Record<string, string> = {
    'DIAMOND': '#E8F4F8',
    'EMERALD': '#50C878',
    'RUBY': '#E0115F',
    'SAPPHIRE': '#0F52BA',
    'AMETHYST': '#9966CC',
    'TOPAZ': '#FFD700',
    'AQUAMARINE': '#7FFFD4',
    'PINK_SAPPHIRE': '#FF69B4',
    'CITRINE': '#FFA500',
    'PERIDOT': '#9ACD32',
  };
  return colorMap[stoneType.toUpperCase()] || '#FFFFFF';
}

function parseSizeToMM(sizeStr: string | null): number {
  if (!sizeStr) return 1.5;

  if (sizeStr.toLowerCase().includes('micro') || sizeStr.toLowerCase().includes('pave')) {
    return 0.8;
  }

  const match = sizeStr.match(/(\d+\.?\d*)/);
  if (match) {
    return parseFloat(match[1]);
  }

  return 1.5;
}

function generateCenterStone(size: number, color: string, shape: string): StoneWithPosition[] {
  return [{
    position: { x: 0, y: 0, z: 0 },
    size: size * 0.5,
    color: color,
    shape: shape
  }];
}

function generateHaloStones(count: number, size: number, color: string, shape: string): StoneWithPosition[] {
  const stones: StoneWithPosition[] = [];
  const radius = 4;
  const angleStep = (Math.PI * 2) / count;

  for (let i = 0; i < count; i++) {
    const angle = i * angleStep;
    stones.push({
      position: {
        x: Math.cos(angle) * radius,
        y: 0,
        z: Math.sin(angle) * radius
      },
      size: size * 0.4,
      color: color,
      shape: shape
    });
  }

  return stones;
}

function generatePaveStones(count: number, size: number, color: string, shape: string): StoneWithPosition[] {
  const stones: StoneWithPosition[] = [];
  const radius = 7;
  const angleStep = (Math.PI * 2) / count;

  for (let i = 0; i < count; i++) {
    const angle = i * angleStep;
    const r = radius + (Math.random() * 0.5 - 0.25);
    stones.push({
      position: {
        x: Math.cos(angle) * r,
        y: Math.random() * 0.5 - 0.25,
        z: Math.sin(angle) * r
      },
      size: size * 0.3,
      color: color,
      shape: shape
    });
  }

  return stones;
}

function generateSideStones(count: number, size: number, color: string, shape: string): StoneWithPosition[] {
  const stones: StoneWithPosition[] = [];
  const spacing = 2;
  const startX = -(count - 1) * spacing / 2;

  for (let i = 0; i < count; i++) {
    stones.push({
      position: {
        x: startX + (i * spacing),
        y: 0,
        z: 5
      },
      size: size * 0.4,
      color: color,
      shape: shape
    });
  }

  return stones;
}

function generateAccentStones(count: number, size: number, color: string, shape: string): StoneWithPosition[] {
  const stones: StoneWithPosition[] = [];
  const positions = [
    { x: -6, y: 0, z: 2 },
    { x: 6, y: 0, z: 2 },
    { x: -6, y: 0, z: -2 },
    { x: 6, y: 0, z: -2 },
    { x: 0, y: 0, z: 6 },
    { x: 0, y: 0, z: -6 },
  ];

  for (let i = 0; i < Math.min(count, positions.length); i++) {
    stones.push({
      position: positions[i],
      size: size * 0.35,
      color: color,
      shape: shape
    });
  }

  const remaining = count - positions.length;
  if (remaining > 0) {
    const extraRadius = 8;
    const angleStep = (Math.PI * 2) / remaining;
    for (let i = 0; i < remaining; i++) {
      const angle = i * angleStep;
      stones.push({
        position: {
          x: Math.cos(angle) * extraRadius,
          y: 0,
          z: Math.sin(angle) * extraRadius
        },
        size: size * 0.35,
        color: color,
        shape: shape
      });
    }
  }

  return stones;
}

export function convertRequirementsToStoneGroups(
  requirements: StlStoneRequirement[]
): StoneGroup[] {
  const groups: StoneGroup[] = [];

  requirements.forEach((req) => {
    const sizeMM = parseSizeToMM(req.size);
    const count = req.quantity;
    const shape = req.shape || 'ROUND';
    const position = req.position || 'Unknown';
    const stoneType = req.stone_type || 'DIAMOND';
    const color = getColorForStoneType(stoneType);

    let stones: StoneWithPosition[] = [];

    const posLower = position.toLowerCase();

    if (posLower.includes('center') || posLower.includes('main') || posLower.includes('solitaire')) {
      stones = generateCenterStone(sizeMM, color, shape);
    } else if (posLower.includes('halo')) {
      stones = generateHaloStones(count, sizeMM, color, shape);
    } else if (posLower.includes('pave') || posLower.includes('pavé')) {
      stones = generatePaveStones(count, sizeMM, color, shape);
    } else if (posLower.includes('side') || posLower.includes('shoulder')) {
      stones = generateSideStones(count, sizeMM, color, shape);
    } else if (posLower.includes('accent') || posLower.includes('cluster')) {
      stones = generateAccentStones(count, sizeMM, color, shape);
    } else {
      const radius = 6;
      const angleStep = (Math.PI * 2) / count;
      for (let i = 0; i < count; i++) {
        const angle = i * angleStep;
        stones.push({
          position: {
            x: Math.cos(angle) * radius,
            y: 0,
            z: Math.sin(angle) * radius
          },
          size: sizeMM * 0.4,
          color: color,
          shape: shape
        });
      }
    }

    groups.push({
      type: position,
      stoneType: stoneType,
      shape: shape,
      count: count,
      estimatedSize: req.size || `${sizeMM}mm`,
      position: position,
      confidence: 1.0,
      color: color,
      stones: stones
    });
  });

  return groups;
}
