import type { StlStoneRequirement } from './database.types';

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

function parseSizeToMM(sizeStr: string | null): number {
  if (!sizeStr) return 1.0;

  const match = sizeStr.match(/(\d+\.?\d*)/);
  if (match) {
    return parseFloat(match[1]);
  }
  return 1.0;
}

function getColorForShape(shape: string): string {
  const colorMap: Record<string, string> = {
    'ROUND': '#FFFFFF',
    'PRINCESS': '#E8F5FF',
    'EMERALD': '#50C878',
    'OVAL': '#FFF5E1',
    'MARQUISE': '#FFE4E1',
    'PEAR': '#F0E68C',
    'CUSHION': '#E6E6FA',
    'RADIANT': '#FFFACD',
    'ASSCHER': '#F5F5DC',
    'HEART': '#FFB6C1',
  };

  return colorMap[shape.toUpperCase()] || '#FFFFFF';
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
    const isCenterStone = position.toLowerCase().includes('center');

    const stones: StoneWithPosition[] = [];

    if (isCenterStone) {
      stones.push({
        position: { x: 0, y: 2, z: 0 },
        size: sizeMM / 2,
        color: getColorForShape(shape),
        shape: shape
      });
    } else {
      const radius = 8;
      const angleStep = (Math.PI * 2) / count;

      for (let i = 0; i < count; i++) {
        const angle = i * angleStep;
        stones.push({
          position: {
            x: Math.cos(angle) * radius,
            y: 0,
            z: Math.sin(angle) * radius
          },
          size: sizeMM / 2,
          color: getColorForShape(shape),
          shape: shape
        });
      }
    }

    groups.push({
      type: position,
      stoneType: req.stone_type || 'DIAMOND',
      shape: shape,
      count: count,
      estimatedSize: req.size || `${sizeMM}mm`,
      position: position,
      confidence: 1.0,
      color: getColorForShape(shape),
      stones: stones
    });
  });

  return groups;
}

export function generateStonesFromRequirements(
  requirements: StlStoneRequirement[]
): StoneWithPosition[] {
  const allStones: StoneWithPosition[] = [];

  requirements.forEach((req) => {
    const sizeMM = parseSizeToMM(req.size);
    const count = req.quantity;
    const shape = req.shape || 'ROUND';
    const position = req.position || 'Unknown';
    const isCenterStone = position.toLowerCase().includes('center');

    if (isCenterStone) {
      allStones.push({
        position: { x: 0, y: 2, z: 0 },
        size: sizeMM / 2,
        color: getColorForShape(shape),
        shape: shape
      });
    } else {
      const radius = 8;
      const angleStep = (Math.PI * 2) / count;

      for (let i = 0; i < count; i++) {
        const angle = i * angleStep;
        allStones.push({
          position: {
            x: Math.cos(angle) * radius,
            y: 0,
            z: Math.sin(angle) * radius
          },
          size: sizeMM / 2,
          color: getColorForShape(shape),
          shape: shape
        });
      }
    }
  });

  return allStones;
}
