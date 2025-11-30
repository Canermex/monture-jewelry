import * as THREE from 'three';

export interface StonePosition {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  size: number;
  shape: string;
  confidence: number;
  groupId: number;
  curvature: number;
}

export interface StoneGroup {
  id: number;
  type: string;
  positions: StonePosition[];
  avgCurvature: number;
  boundingBox: THREE.Box3;
}

export function analyzeGeometryForStones(geometry: THREE.BufferGeometry): StoneGroup[] {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;

  if (!positions || !normals) {
    console.warn('Geometry missing required attributes');
    return [];
  }

  const cavities = detectCavities(geometry);
  const stoneGroups = groupCavitiesByType(cavities);

  return stoneGroups;
}

interface Cavity {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  depth: number;
  diameter: number;
  curvature: number;
  confidence: number;
}

function detectCavities(geometry: THREE.BufferGeometry): Cavity[] {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const cavities: Cavity[] = [];

  const posArray = positions.array as Float32Array;
  const normArray = normals.array as Float32Array;

  const analysisStep = Math.max(1, Math.floor(positions.count / 10000));

  for (let i = 0; i < positions.count; i += analysisStep) {
    const idx = i * 3;

    const x = posArray[idx];
    const y = posArray[idx + 1];
    const z = posArray[idx + 2];

    const nx = normArray[idx];
    const ny = normArray[idx + 1];
    const nz = normArray[idx + 2];

    const normal = new THREE.Vector3(nx, ny, nz).normalize();
    const upDot = normal.dot(new THREE.Vector3(0, 1, 0));

    if (upDot > 0.7) {
      const localCurvature = calculateLocalCurvature(geometry, i);

      if (localCurvature > 0.3) {
        const nearbyDepth = estimateDepth(geometry, i);

        if (nearbyDepth > 0.5 && nearbyDepth < 5) {
          const diameter = estimateDiameter(geometry, i);

          if (diameter > 0.5 && diameter < 10) {
            cavities.push({
              position: new THREE.Vector3(x, y, z),
              normal: normal,
              depth: nearbyDepth,
              diameter: diameter,
              curvature: localCurvature,
              confidence: calculateConfidence(localCurvature, nearbyDepth, diameter, upDot)
            });
          }
        }
      }
    }
  }

  return filterAndCleanCavities(cavities);
}

function calculateLocalCurvature(geometry: THREE.BufferGeometry, vertexIndex: number): number {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;

  const idx = vertexIndex * 3;
  const centerNormal = new THREE.Vector3(
    normals.array[idx],
    normals.array[idx + 1],
    normals.array[idx + 2]
  );

  const searchRadius = 2.0;
  const centerPos = new THREE.Vector3(
    positions.array[idx],
    positions.array[idx + 1],
    positions.array[idx + 2]
  );

  let curvatureSum = 0;
  let count = 0;

  const step = Math.max(1, Math.floor(positions.count / 1000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(
      positions.array[testIdx],
      positions.array[testIdx + 1],
      positions.array[testIdx + 2]
    );

    if (centerPos.distanceTo(testPos) < searchRadius) {
      const testNormal = new THREE.Vector3(
        normals.array[testIdx],
        normals.array[testIdx + 1],
        normals.array[testIdx + 2]
      );

      const angleDiff = 1 - centerNormal.dot(testNormal);
      curvatureSum += angleDiff;
      count++;
    }
  }

  return count > 0 ? curvatureSum / count : 0;
}

function estimateDepth(geometry: THREE.BufferGeometry, vertexIndex: number): number {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;

  const idx = vertexIndex * 3;
  const surfacePos = new THREE.Vector3(
    positions.array[idx],
    positions.array[idx + 1],
    positions.array[idx + 2]
  );
  const surfaceNormal = new THREE.Vector3(
    normals.array[idx],
    normals.array[idx + 1],
    normals.array[idx + 2]
  ).normalize();

  let minDistInDirection = Infinity;

  const searchDir = surfaceNormal.clone().multiplyScalar(-1);
  const rayOrigin = surfacePos.clone().add(searchDir.clone().multiplyScalar(0.1));

  const step = Math.max(1, Math.floor(positions.count / 2000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(
      positions.array[testIdx],
      positions.array[testIdx + 1],
      positions.array[testIdx + 2]
    );

    const toTest = testPos.clone().sub(rayOrigin);
    const dist = toTest.length();

    if (dist < 10) {
      const alignment = toTest.normalize().dot(searchDir);
      if (alignment > 0.8) {
        minDistInDirection = Math.min(minDistInDirection, dist);
      }
    }
  }

  return minDistInDirection === Infinity ? 0 : minDistInDirection;
}

function estimateDiameter(geometry: THREE.BufferGeometry, vertexIndex: number): number {
  const positions = geometry.attributes.position;

  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(
    positions.array[idx],
    positions.array[idx + 1],
    positions.array[idx + 2]
  );

  let maxDist = 0;
  const searchRadius = 5.0;

  const step = Math.max(1, Math.floor(positions.count / 1000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(
      positions.array[testIdx],
      positions.array[testIdx + 1],
      positions.array[testIdx + 2]
    );

    const dist = centerPos.distanceTo(testPos);
    if (dist < searchRadius && dist > maxDist) {
      maxDist = dist;
    }
  }

  return maxDist * 2;
}

function calculateConfidence(
  curvature: number,
  depth: number,
  diameter: number,
  normalAlignment: number
): number {
  let confidence = 0;

  confidence += Math.min(curvature * 30, 30);

  if (depth > 0.8 && depth < 3) {
    confidence += 25;
  } else if (depth > 0.5 && depth < 5) {
    confidence += 15;
  }

  if (diameter > 1 && diameter < 6) {
    confidence += 25;
  } else if (diameter > 0.5 && diameter < 8) {
    confidence += 15;
  }

  confidence += (normalAlignment - 0.7) * 60;

  return Math.max(0, Math.min(100, confidence));
}

function filterAndCleanCavities(cavities: Cavity[]): Cavity[] {
  const filtered = cavities.filter(c => c.confidence > 40);

  const merged: Cavity[] = [];
  const mergeDistance = 2.0;

  for (const cavity of filtered) {
    let foundMerge = false;

    for (const existing of merged) {
      if (cavity.position.distanceTo(existing.position) < mergeDistance) {
        if (cavity.confidence > existing.confidence) {
          Object.assign(existing, cavity);
        }
        foundMerge = true;
        break;
      }
    }

    if (!foundMerge) {
      merged.push(cavity);
    }
  }

  return merged.sort((a, b) => b.confidence - a.confidence);
}

function groupCavitiesByType(cavities: Cavity[]): StoneGroup[] {
  if (cavities.length === 0) return [];

  const groups: StoneGroup[] = [];

  const centerStones = cavities.filter(c => c.diameter > 4 && c.confidence > 60).slice(0, 5);

  if (centerStones.length > 0) {
    const centerGroup: StoneGroup = {
      id: 0,
      type: 'Center Stone',
      positions: centerStones.map((c, idx) => ({
        position: c.position,
        normal: c.normal,
        size: c.diameter / 2,
        shape: determineBestShape(c),
        confidence: c.confidence,
        groupId: 0,
        curvature: c.curvature
      })),
      avgCurvature: centerStones.reduce((sum, c) => sum + c.curvature, 0) / centerStones.length,
      boundingBox: calculateBoundingBox(centerStones.map(c => c.position))
    };
    groups.push(centerGroup);
  }

  const accentStones = cavities.filter(c =>
    c.diameter >= 1 && c.diameter <= 4 &&
    c.confidence > 50 &&
    !centerStones.includes(c)
  );

  if (accentStones.length > 0) {
    const accentGroup: StoneGroup = {
      id: 1,
      type: 'Accent Stones',
      positions: accentStones.map((c, idx) => ({
        position: c.position,
        normal: c.normal,
        size: c.diameter / 2,
        shape: determineBestShape(c),
        confidence: c.confidence,
        groupId: 1,
        curvature: c.curvature
      })),
      avgCurvature: accentStones.reduce((sum, c) => sum + c.curvature, 0) / accentStones.length,
      boundingBox: calculateBoundingBox(accentStones.map(c => c.position))
    };
    groups.push(accentGroup);
  }

  const paveStones = cavities.filter(c =>
    c.diameter < 1 &&
    c.confidence > 45 &&
    !centerStones.includes(c) &&
    !accentStones.includes(c)
  );

  if (paveStones.length > 5) {
    const paveGroup: StoneGroup = {
      id: 2,
      type: 'Pave Stones',
      positions: paveStones.map((c, idx) => ({
        position: c.position,
        normal: c.normal,
        size: c.diameter / 2,
        shape: 'ROUND',
        confidence: c.confidence,
        groupId: 2,
        curvature: c.curvature
      })),
      avgCurvature: paveStones.reduce((sum, c) => sum + c.curvature, 0) / paveStones.length,
      boundingBox: calculateBoundingBox(paveStones.map(c => c.position))
    };
    groups.push(paveGroup);
  }

  return groups;
}

function determineBestShape(cavity: Cavity): string {
  const aspectRatio = cavity.diameter / cavity.depth;

  if (aspectRatio > 1.8) return 'OVAL';
  if (aspectRatio < 0.8) return 'EMERALD';
  if (cavity.curvature > 0.6) return 'ROUND';
  if (cavity.curvature < 0.3) return 'PRINCESS';

  return 'ROUND';
}

function calculateBoundingBox(positions: THREE.Vector3[]): THREE.Box3 {
  const box = new THREE.Box3();
  positions.forEach(pos => box.expandByPoint(pos));
  return box;
}

export function matchStonesToRequirements(
  detectedGroups: StoneGroup[],
  requirements: Array<{
    stone_type: string;
    shape: string;
    quantity: number;
    size?: string;
    position?: string;
  }>
): Map<number, number> {
  const matches = new Map<number, number>();

  for (let i = 0; i < requirements.length; i++) {
    const req = requirements[i];
    const quantity = req.quantity;

    const bestMatch = detectedGroups.find(group => {
      const posCount = group.positions.length;
      return posCount >= quantity * 0.8 && posCount <= quantity * 1.2;
    });

    if (bestMatch) {
      matches.set(i, bestMatch.id);
    }
  }

  return matches;
}
