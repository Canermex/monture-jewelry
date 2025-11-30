import * as THREE from 'three';

export interface GemCut {
  id: string;
  name: string;
  category: 'brilliant' | 'step' | 'mixed' | 'fancy' | 'rose';
  description: string;
  commonSizes: string[];
  aspectRatio: number;
  depthPercentage: number;
  tablePercentage: number;
  facetCount: number;
  priceMultiplier: number;
}

export const GEM_CUTS_CATALOG: Record<string, GemCut> = {
  ROUND: {
    id: 'ROUND',
    name: 'Round Brilliant',
    category: 'brilliant',
    description: 'The most popular diamond cut with 57-58 facets for maximum brilliance',
    commonSizes: ['0.5mm', '1.0mm', '1.25mm', '1.5mm', '1.75mm', '2.0mm', '2.5mm', '3.0mm', '4.0mm', '5.0mm', '6.0mm', '6.5mm', '7.0mm', '8.0mm'],
    aspectRatio: 1.0,
    depthPercentage: 61.5,
    tablePercentage: 57,
    facetCount: 58,
    priceMultiplier: 1.0
  },
  PRINCESS: {
    id: 'PRINCESS',
    name: 'Princess Cut',
    category: 'brilliant',
    description: 'Square brilliant cut with pointed corners, 58+ facets',
    commonSizes: ['1.5mm', '2.0mm', '2.5mm', '3.0mm', '3.5mm', '4.0mm', '5.0mm', '6.0mm', '7.0mm'],
    aspectRatio: 1.0,
    depthPercentage: 68,
    tablePercentage: 65,
    facetCount: 76,
    priceMultiplier: 0.85
  },
  CUSHION: {
    id: 'CUSHION',
    name: 'Cushion Cut',
    category: 'brilliant',
    description: 'Square/rectangular with rounded corners and larger facets',
    commonSizes: ['2.0mm', '2.5mm', '3.0mm', '4.0mm', '5.0mm', '6.0mm', '7.0mm', '8.0mm'],
    aspectRatio: 1.05,
    depthPercentage: 66,
    tablePercentage: 61,
    facetCount: 64,
    priceMultiplier: 0.95
  },
  EMERALD: {
    id: 'EMERALD',
    name: 'Emerald Cut',
    category: 'step',
    description: 'Rectangular step cut with beveled corners and hall-of-mirrors effect',
    commonSizes: ['3x2mm', '4x3mm', '5x3mm', '6x4mm', '7x5mm', '8x6mm', '9x7mm', '10x8mm'],
    aspectRatio: 1.4,
    depthPercentage: 65,
    tablePercentage: 65,
    facetCount: 50,
    priceMultiplier: 0.80
  },
  ASSCHER: {
    id: 'ASSCHER',
    name: 'Asscher Cut',
    category: 'step',
    description: 'Square emerald cut with step facets and cropped corners',
    commonSizes: ['2.5mm', '3.0mm', '4.0mm', '5.0mm', '6.0mm', '7.0mm'],
    aspectRatio: 1.0,
    depthPercentage: 67,
    tablePercentage: 62,
    facetCount: 58,
    priceMultiplier: 0.85
  },
  OVAL: {
    id: 'OVAL',
    name: 'Oval Brilliant',
    category: 'brilliant',
    description: 'Elongated brilliant cut with similar fire to round',
    commonSizes: ['3x2mm', '4x3mm', '5x3mm', '6x4mm', '7x5mm', '8x6mm', '9x7mm', '10x8mm'],
    aspectRatio: 1.45,
    depthPercentage: 62,
    tablePercentage: 58,
    facetCount: 56,
    priceMultiplier: 0.90
  },
  PEAR: {
    id: 'PEAR',
    name: 'Pear Shape',
    category: 'brilliant',
    description: 'Teardrop shape combining round and marquise',
    commonSizes: ['3x2mm', '4x3mm', '5x3mm', '6x4mm', '7x5mm', '8x6mm', '9x7mm', '10x7mm'],
    aspectRatio: 1.5,
    depthPercentage: 62,
    tablePercentage: 58,
    facetCount: 58,
    priceMultiplier: 0.85
  },
  MARQUISE: {
    id: 'MARQUISE',
    name: 'Marquise Cut',
    category: 'brilliant',
    description: 'Elongated shape with pointed ends, maximizes carat weight',
    commonSizes: ['4x2mm', '5x2.5mm', '6x3mm', '7x3.5mm', '8x4mm', '10x5mm', '12x6mm'],
    aspectRatio: 2.0,
    depthPercentage: 60,
    tablePercentage: 58,
    facetCount: 56,
    priceMultiplier: 0.75
  },
  HEART: {
    id: 'HEART',
    name: 'Heart Shape',
    category: 'brilliant',
    description: 'Heart-shaped brilliant cut, symbol of love',
    commonSizes: ['3mm', '4mm', '5mm', '6mm', '7mm', '8mm'],
    aspectRatio: 1.0,
    depthPercentage: 60,
    tablePercentage: 56,
    facetCount: 59,
    priceMultiplier: 0.80
  },
  RADIANT: {
    id: 'RADIANT',
    name: 'Radiant Cut',
    category: 'mixed',
    description: 'Rectangular/square with cropped corners combining brilliance and clarity',
    commonSizes: ['3x2mm', '4x3mm', '5x3mm', '6x4mm', '7x5mm', '8x6mm'],
    aspectRatio: 1.3,
    depthPercentage: 66,
    tablePercentage: 65,
    facetCount: 70,
    priceMultiplier: 0.85
  },
  BAGUETTE: {
    id: 'BAGUETTE',
    name: 'Baguette Cut',
    category: 'step',
    description: 'Long rectangular step cut, often used for side stones',
    commonSizes: ['2x1mm', '3x1.5mm', '4x2mm', '5x2.5mm', '6x2mm', '7x3mm'],
    aspectRatio: 2.5,
    depthPercentage: 70,
    tablePercentage: 72,
    facetCount: 24,
    priceMultiplier: 0.60
  },
  TRILLION: {
    id: 'TRILLION',
    name: 'Trillion Cut',
    category: 'brilliant',
    description: 'Triangular brilliant cut with exceptional fire',
    commonSizes: ['3mm', '4mm', '5mm', '6mm', '7mm'],
    aspectRatio: 1.0,
    depthPercentage: 45,
    tablePercentage: 60,
    facetCount: 50,
    priceMultiplier: 0.70
  },
  ROSE: {
    id: 'ROSE',
    name: 'Rose Cut',
    category: 'rose',
    description: 'Vintage flat-bottom dome cut with triangular facets',
    commonSizes: ['2mm', '3mm', '4mm', '5mm', '6mm', '7mm', '8mm'],
    aspectRatio: 1.0,
    depthPercentage: 40,
    tablePercentage: 0,
    facetCount: 24,
    priceMultiplier: 0.50
  },
  BRIOLETTE: {
    id: 'BRIOLETTE',
    name: 'Briolette Cut',
    category: 'fancy',
    description: 'Elongated teardrop fully faceted, no table',
    commonSizes: ['4x2mm', '6x3mm', '8x4mm', '10x5mm'],
    aspectRatio: 2.0,
    depthPercentage: 100,
    tablePercentage: 0,
    facetCount: 84,
    priceMultiplier: 0.75
  },
  HALF_MOON: {
    id: 'HALF_MOON',
    name: 'Half Moon',
    category: 'mixed',
    description: 'Semicircular shape, popular for side stones',
    commonSizes: ['3x1.5mm', '4x2mm', '5x2.5mm', '6x3mm'],
    aspectRatio: 2.0,
    depthPercentage: 55,
    tablePercentage: 60,
    facetCount: 42,
    priceMultiplier: 0.65
  },
  KITE: {
    id: 'KITE',
    name: 'Kite Cut',
    category: 'fancy',
    description: 'Quadrilateral shape resembling a kite',
    commonSizes: ['3x2mm', '4x3mm', '5x3mm', '6x4mm'],
    aspectRatio: 1.3,
    depthPercentage: 60,
    tablePercentage: 55,
    facetCount: 40,
    priceMultiplier: 0.70
  },
  OCTAGON: {
    id: 'OCTAGON',
    name: 'Octagon Cut',
    category: 'step',
    description: 'Eight-sided step cut similar to emerald',
    commonSizes: ['3mm', '4mm', '5mm', '6mm', '7mm'],
    aspectRatio: 1.0,
    depthPercentage: 65,
    tablePercentage: 65,
    facetCount: 48,
    priceMultiplier: 0.75
  }
};

export function getGemCut(cutId: string): GemCut | null {
  return GEM_CUTS_CATALOG[cutId.toUpperCase()] || null;
}

export function getAllGemCuts(): GemCut[] {
  return Object.values(GEM_CUTS_CATALOG);
}

export function getGemCutsByCategory(category: string): GemCut[] {
  return Object.values(GEM_CUTS_CATALOG).filter(cut => cut.category === category);
}

export function createGemGeometry(cut: GemCut, size: number): THREE.BufferGeometry {
  const segments = 32;

  switch (cut.id) {
    case 'ROUND':
      return createRoundBrilliant(size, segments);

    case 'PRINCESS':
      return createPrincessCut(size, segments);

    case 'CUSHION':
      return createCushionCut(size, segments);

    case 'EMERALD':
      return createEmeraldCut(size, cut.aspectRatio, segments);

    case 'ASSCHER':
      return createAsscherCut(size, segments);

    case 'OVAL':
      return createOvalCut(size, cut.aspectRatio, segments);

    case 'PEAR':
      return createPearCut(size, cut.aspectRatio, segments);

    case 'MARQUISE':
      return createMarquiseCut(size, cut.aspectRatio, segments);

    case 'HEART':
      return createHeartCut(size, segments);

    case 'RADIANT':
      return createRadiantCut(size, cut.aspectRatio, segments);

    case 'BAGUETTE':
      return createBaguetteCut(size, cut.aspectRatio, segments);

    case 'TRILLION':
      return createTrillionCut(size, segments);

    case 'ROSE':
      return createRoseCut(size, segments);

    default:
      return new THREE.SphereGeometry(size, segments, segments);
  }
}

function createRoundBrilliant(size: number, segments: number): THREE.BufferGeometry {
  const geometry = new THREE.ConeGeometry(size, size * 1.2, segments);
  geometry.rotateX(Math.PI);
  return geometry;
}

function createPrincessCut(size: number, segments: number): THREE.BufferGeometry {
  const width = size * 2;
  const height = size * 1.4;
  const geometry = new THREE.BoxGeometry(width, height, width);
  return geometry;
}

function createCushionCut(size: number, segments: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const radius = size * 0.3;
  const width = size * 2;

  shape.moveTo(-width/2 + radius, -width/2);
  shape.lineTo(width/2 - radius, -width/2);
  shape.quadraticCurveTo(width/2, -width/2, width/2, -width/2 + radius);
  shape.lineTo(width/2, width/2 - radius);
  shape.quadraticCurveTo(width/2, width/2, width/2 - radius, width/2);
  shape.lineTo(-width/2 + radius, width/2);
  shape.quadraticCurveTo(-width/2, width/2, -width/2, width/2 - radius);
  shape.lineTo(-width/2, -width/2 + radius);
  shape.quadraticCurveTo(-width/2, -width/2, -width/2 + radius, -width/2);

  const extrudeSettings = {
    depth: size * 1.3,
    bevelEnabled: true,
    bevelThickness: size * 0.2,
    bevelSize: size * 0.1,
    bevelSegments: 3
  };

  return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

function createEmeraldCut(size: number, aspectRatio: number, segments: number): THREE.BufferGeometry {
  const width = size * 2;
  const length = width * aspectRatio;
  const height = size * 1.3;
  const geometry = new THREE.BoxGeometry(length, height, width);
  return geometry;
}

function createAsscherCut(size: number, segments: number): THREE.BufferGeometry {
  const width = size * 2;
  const height = size * 1.4;
  const geometry = new THREE.BoxGeometry(width, height, width);
  return geometry;
}

function createOvalCut(size: number, aspectRatio: number, segments: number): THREE.BufferGeometry {
  const radiusX = size * aspectRatio;
  const radiusY = size;
  const height = size * 1.2;

  const shape = new THREE.Shape();
  shape.ellipse(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0);

  const extrudeSettings = {
    depth: height,
    bevelEnabled: true,
    bevelThickness: size * 0.3,
    bevelSize: size * 0.2,
    bevelSegments: 3
  };

  return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

function createPearCut(size: number, aspectRatio: number, segments: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(size, segments, segments);
  geometry.scale(1, aspectRatio, 1);
  return geometry;
}

function createMarquiseCut(size: number, aspectRatio: number, segments: number): THREE.BufferGeometry {
  const length = size * 2 * aspectRatio;
  const width = size * 2;

  const shape = new THREE.Shape();
  shape.moveTo(0, length/2);
  shape.quadraticCurveTo(width/2, 0, 0, -length/2);
  shape.quadraticCurveTo(-width/2, 0, 0, length/2);

  const extrudeSettings = {
    depth: size * 1.2,
    bevelEnabled: true,
    bevelThickness: size * 0.3,
    bevelSize: size * 0.2,
    bevelSegments: 3
  };

  return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

function createHeartCut(size: number, segments: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const width = size * 2;

  shape.moveTo(0, -width/2);
  shape.bezierCurveTo(-width/2, -width/2, -width/2, 0, 0, width/2);
  shape.bezierCurveTo(width/2, 0, width/2, -width/2, 0, -width/2);

  const extrudeSettings = {
    depth: size * 1.2,
    bevelEnabled: true,
    bevelThickness: size * 0.3,
    bevelSize: size * 0.2,
    bevelSegments: 3
  };

  return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

function createRadiantCut(size: number, aspectRatio: number, segments: number): THREE.BufferGeometry {
  const width = size * 2;
  const length = width * aspectRatio;
  const height = size * 1.3;
  const geometry = new THREE.BoxGeometry(length, height, width);
  return geometry;
}

function createBaguetteCut(size: number, aspectRatio: number, segments: number): THREE.BufferGeometry {
  const width = size * 2;
  const length = width * aspectRatio;
  const height = size * 1.4;
  const geometry = new THREE.BoxGeometry(length, height, width);
  return geometry;
}

function createTrillionCut(size: number, segments: number): THREE.BufferGeometry {
  const width = size * 2;
  const height = size * 0.9;

  const shape = new THREE.Shape();
  shape.moveTo(0, width * 0.577);
  shape.lineTo(-width/2, -width * 0.289);
  shape.lineTo(width/2, -width * 0.289);
  shape.lineTo(0, width * 0.577);

  const extrudeSettings = {
    depth: height,
    bevelEnabled: true,
    bevelThickness: size * 0.2,
    bevelSize: size * 0.1,
    bevelSegments: 2
  };

  return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

function createRoseCut(size: number, segments: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(size, segments, segments, 0, Math.PI * 2, 0, Math.PI / 2);
  return geometry;
}

export function parseSizeString(sizeStr: string): { width: number; length?: number; unit: string } {
  if (!sizeStr) return { width: 1.5, unit: 'mm' };

  const match = sizeStr.match(/([\d.]+)(?:x([\d.]+))?\s*(mm|ct)?/i);

  if (match) {
    const width = parseFloat(match[1]);
    const length = match[2] ? parseFloat(match[2]) : undefined;
    const unit = match[3] || 'mm';

    return { width, length, unit };
  }

  return { width: 1.5, unit: 'mm' };
}

export function getSizeInMM(sizeStr: string): number {
  const parsed = parseSizeString(sizeStr);

  if (parsed.unit === 'ct') {
    return caratToMM(parsed.width);
  }

  return parsed.width;
}

function caratToMM(carats: number): number {
  return Math.pow(carats / 0.0061, 1/3) * 2;
}
