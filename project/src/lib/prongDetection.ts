import * as THREE from 'three';

export interface ProngPoint {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  confidence: number;
  clusterSize: number;
  detectionMethod?: string;
}

export interface StonePattern {
  type: 'halo' | 'linear' | 'cluster' | 'single';
  positions: THREE.Vector3[];
  normals: THREE.Vector3[];
  center?: THREE.Vector3;
  radius?: number;
  avgSize: number;
}

export function detectProngTips(geometry: THREE.BufferGeometry): ProngPoint[] {
  console.log('🔍 Starting SMART multi-algorithm prong detection...');

  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;

  if (!positions || !normals) {
    console.warn('Missing geometry attributes');
    return [];
  }

  const boundingBox = new THREE.Box3().setFromBufferAttribute(positions);
  const size = new THREE.Vector3();
  boundingBox.getSize(size);
  const avgDimension = (size.x + size.y + size.z) / 3;
  const prong_tip_threshold = avgDimension * 0.015;

  console.log(`📏 Model size: ${avgDimension.toFixed(2)}mm, Prong threshold: ${prong_tip_threshold.toFixed(3)}mm`);

  const allProngs: ProngPoint[] = [];

  console.log('🎯 Method 1: Upward-facing tips (traditional Matrix settings)...');
  const upwardProngs = detectUpwardFacingTips(geometry, prong_tip_threshold);
  console.log(`   Found ${upwardProngs.length} upward-facing tips`);
  allProngs.push(...upwardProngs.map(p => ({ ...p, detectionMethod: 'upward' })));

  console.log('🎯 Method 2: Vertical cylinders (Matrix Gold thin prongs)...');
  const cylinderProngs = detectVerticalCylinderTips(geometry, prong_tip_threshold);
  console.log(`   Found ${cylinderProngs.length} vertical cylinder tips`);
  allProngs.push(...cylinderProngs.map(p => ({ ...p, detectionMethod: 'cylinder' })));

  console.log('🎯 Method 3: Thin vertical projections (wire prongs)...');
  const thinProngs = detectThinVerticalProjections(geometry, prong_tip_threshold);
  console.log(`   Found ${thinProngs.length} thin projection tips`);
  allProngs.push(...thinProngs.map(p => ({ ...p, detectionMethod: 'thin' })));

  console.log('🎯 Method 4: Y-axis extrema (highest points in grid)...');
  const extremaProngs = detectYAxisExtrema(geometry, prong_tip_threshold);
  console.log(`   Found ${extremaProngs.length} extrema points`);
  allProngs.push(...extremaProngs.map(p => ({ ...p, detectionMethod: 'extrema' })));

  console.log('🎯 Method 5: Simple high points (Matrix Gold fallback)...');
  const simpleHighPoints = detectSimpleHighPoints(geometry, prong_tip_threshold);
  console.log(`   Found ${simpleHighPoints.length} simple high points`);
  allProngs.push(...simpleHighPoints.map(p => ({ ...p, detectionMethod: 'simple' })));

  const filteredProngs = clusterAndFilterProngs(allProngs, prong_tip_threshold * 3);

  console.log(`✅ TOTAL DETECTED: ${filteredProngs.length} prong tips (from ${allProngs.length} candidates)`);

  const methodCounts = filteredProngs.reduce((acc, p) => {
    acc[p.detectionMethod || 'unknown'] = (acc[p.detectionMethod || 'unknown'] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  console.log('📊 Detection methods used:', methodCounts);

  return filteredProngs.sort((a, b) => b.confidence - a.confidence);
}

function detectUpwardFacingTips(geometry: THREE.BufferGeometry, threshold: number): ProngPoint[] {
  const prongs: ProngPoint[] = [];
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const posArray = positions.array as Float32Array;
  const normArray = normals.array as Float32Array;

  const vertexCount = positions.count;
  const sampleRate = Math.max(1, Math.floor(vertexCount / 5000));

  for (let i = 0; i < vertexCount; i += sampleRate) {
    const idx = i * 3;
    const pos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);
    const normal = new THREE.Vector3(normArray[idx], normArray[idx + 1], normArray[idx + 2]).normalize();

    const upDot = Math.abs(normal.dot(new THREE.Vector3(0, 1, 0)));

    if (upDot > 0.85) {
      const localCurvature = calculateVertexCurvature(geometry, i, 3.0);

      if (localCurvature > 0.4) {
        const isExtremePoint = checkIfLocalMaximum(geometry, i, threshold);

        if (isExtremePoint) {
          const clusterSize = measureLocalClusterSize(geometry, i, threshold * 2);
          const confidence = calculateProngConfidence(upDot, localCurvature, clusterSize);

          if (confidence > 50) {
            prongs.push({
              position: pos,
              normal: normal,
              confidence: confidence,
              clusterSize: clusterSize
            });
          }
        }
      }
    }
  }

  return prongs;
}

function detectVerticalCylinderTips(geometry: THREE.BufferGeometry, threshold: number): ProngPoint[] {
  const prongs: ProngPoint[] = [];
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const posArray = positions.array as Float32Array;
  const normArray = normals.array as Float32Array;

  const boundingBox = new THREE.Box3().setFromBufferAttribute(positions);
  const size = new THREE.Vector3();
  boundingBox.getSize(size);
  const center = new THREE.Vector3();
  boundingBox.getCenter(center);

  const yThreshold = boundingBox.min.y + size.y * 0.6;

  const vertexCount = positions.count;
  const sampleRate = Math.max(1, Math.floor(vertexCount / 2000));

  for (let i = 0; i < vertexCount; i += sampleRate) {
    const idx = i * 3;
    const pos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);
    const normal = new THREE.Vector3(normArray[idx], normArray[idx + 1], normArray[idx + 2]).normalize();

    if (pos.y < yThreshold) continue;

    const toCenter = new THREE.Vector3().subVectors(center, pos);
    const horizontalDist = Math.sqrt(toCenter.x * toCenter.x + toCenter.z * toCenter.z);

    if (horizontalDist > size.x * 0.2) {
      toCenter.y = 0;
      toCenter.normalize();

      const radialAlignment = Math.abs(normal.dot(toCenter));

      if (radialAlignment > 0.5) {
        const cylindricity = checkCylindricalNeighborhood(geometry, i, threshold * 6);

        if (cylindricity > 0.3) {
          const isHighPoint = checkIfHighPoint(geometry, i, threshold * 3);

          if (isHighPoint) {
            const confidence = 65 + (cylindricity * 25) + (radialAlignment * 10);

            prongs.push({
              position: pos,
              normal: normal,
              confidence: Math.min(100, confidence),
              clusterSize: 20
            });
          }
        }
      }
    }
  }

  return prongs;
}

function detectThinVerticalProjections(geometry: THREE.BufferGeometry, threshold: number): ProngPoint[] {
  const prongs: ProngPoint[] = [];
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;

  const boundingBox = new THREE.Box3().setFromBufferAttribute(positions);
  const size = new THREE.Vector3();
  boundingBox.getSize(size);

  const yThreshold = boundingBox.min.y + size.y * 0.7;

  const vertexCount = positions.count;
  const sampleRate = Math.max(1, Math.floor(vertexCount / 2000));

  for (let i = 0; i < vertexCount; i += sampleRate) {
    const idx = i * 3;
    const pos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

    if (pos.y > yThreshold) {
      const isolation = checkIsolation(geometry, i, threshold * 5);

      if (isolation > 0.7) {
        const verticalNeighbors = countVerticalNeighbors(geometry, i, threshold * 6);

        if (verticalNeighbors > 5) {
          const confidence = 55 + (isolation * 25) + Math.min(verticalNeighbors / 2, 20);

          prongs.push({
            position: pos,
            normal: new THREE.Vector3(0, 1, 0),
            confidence: Math.min(100, confidence),
            clusterSize: verticalNeighbors
          });
        }
      }
    }
  }

  return prongs;
}

function detectYAxisExtrema(geometry: THREE.BufferGeometry, threshold: number): ProngPoint[] {
  const prongs: ProngPoint[] = [];
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;

  const boundingBox = new THREE.Box3().setFromBufferAttribute(positions);
  const size = new THREE.Vector3();
  boundingBox.getSize(size);
  const center = new THREE.Vector3();
  boundingBox.getCenter(center);

  const yThreshold = boundingBox.min.y + size.y * 0.5;

  const vertexCount = positions.count;
  const gridSize = 30;
  const cellSize = Math.max(size.x, size.z) / gridSize;

  const grid: Map<string, { pos: THREE.Vector3; y: number; index: number }[]> = new Map();

  for (let i = 0; i < vertexCount; i++) {
    const idx = i * 3;
    const pos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

    if (pos.y < yThreshold) continue;

    const distFromCenter = Math.sqrt(
      Math.pow(pos.x - center.x, 2) + Math.pow(pos.z - center.z, 2)
    );

    if (distFromCenter > size.x * 0.15) {
      const gridX = Math.floor(pos.x / cellSize);
      const gridZ = Math.floor(pos.z / cellSize);
      const key = `${gridX},${gridZ}`;

      if (!grid.has(key)) {
        grid.set(key, []);
      }
      grid.get(key)!.push({ pos, y: pos.y, index: i });
    }
  }

  grid.forEach((vertices) => {
    if (vertices.length === 0) return;

    vertices.sort((a, b) => b.y - a.y);
    const highest = vertices[0];

    if (vertices.length > 2) {
      const secondHighest = vertices[1];
      const yDiff = highest.y - secondHighest.y;

      if (yDiff > threshold * 0.3) {
        const isolation = checkIsolation(geometry, highest.index, threshold * 5);
        const confidence = 60 + (yDiff / threshold * 15) + (isolation * 25);

        if (confidence > 50) {
          prongs.push({
            position: highest.pos,
            normal: new THREE.Vector3(0, 1, 0),
            confidence: Math.min(100, confidence),
            clusterSize: 15
          });
        }
      }
    }
  });

  return prongs;
}

function detectSimpleHighPoints(geometry: THREE.BufferGeometry, threshold: number): ProngPoint[] {
  const prongs: ProngPoint[] = [];
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;

  const boundingBox = new THREE.Box3().setFromBufferAttribute(positions);
  const size = new THREE.Vector3();
  boundingBox.getSize(size);
  const center = new THREE.Vector3();
  boundingBox.getCenter(center);

  const vertexCount = positions.count;
  const maxY = boundingBox.max.y;
  const yThreshold = maxY - size.y * 0.3;

  const highPoints: Array<{ pos: THREE.Vector3; index: number }> = [];

  for (let i = 0; i < vertexCount; i++) {
    const idx = i * 3;
    const pos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

    if (pos.y > yThreshold) {
      const horizontalDist = Math.sqrt(
        Math.pow(pos.x - center.x, 2) + Math.pow(pos.z - center.z, 2)
      );

      if (horizontalDist > size.x * 0.15) {
        highPoints.push({ pos, index: i });
      }
    }
  }

  const clusterRadius = threshold * 4;
  const used = new Set<number>();

  for (let i = 0; i < highPoints.length; i++) {
    if (used.has(i)) continue;

    const cluster: number[] = [i];
    used.add(i);

    for (let j = i + 1; j < highPoints.length; j++) {
      if (used.has(j)) continue;

      const dist = highPoints[i].pos.distanceTo(highPoints[j].pos);
      if (dist < clusterRadius) {
        cluster.push(j);
        used.add(j);
      }
    }

    const clusterPoints = cluster.map(idx => highPoints[idx]);
    clusterPoints.sort((a, b) => b.pos.y - a.pos.y);
    const highest = clusterPoints[0];

    prongs.push({
      position: highest.pos,
      normal: new THREE.Vector3(0, 1, 0),
      confidence: 70 + (highest.pos.y / maxY) * 20,
      clusterSize: cluster.length
    });
  }

  return prongs;
}

function checkCylindricalNeighborhood(geometry: THREE.BufferGeometry, vertexIndex: number, radius: number): number {
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;
  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

  let totalAlignment = 0;
  let count = 0;
  const step = Math.max(1, Math.floor(positions.count / 2000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(posArray[testIdx], posArray[testIdx + 1], posArray[testIdx + 2]);

    const dist = centerPos.distanceTo(testPos);
    if (dist > 0.1 && dist < radius) {
      const horizontalDist = Math.sqrt(
        Math.pow(testPos.x - centerPos.x, 2) +
        Math.pow(testPos.z - centerPos.z, 2)
      );
      const verticalDist = Math.abs(testPos.y - centerPos.y);

      if (horizontalDist > 0.01) {
        const ratio = verticalDist / horizontalDist;
        if (ratio > 2) {
          totalAlignment += 1;
        }
        count++;
      }
    }
  }

  return count > 0 ? totalAlignment / count : 0;
}

function checkIfHighPoint(geometry: THREE.BufferGeometry, vertexIndex: number, radius: number): boolean {
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;
  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

  let higherCount = 0;
  let totalCount = 0;
  const step = Math.max(1, Math.floor(positions.count / 2000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(posArray[testIdx], posArray[testIdx + 1], posArray[testIdx + 2]);

    const dist = centerPos.distanceTo(testPos);
    if (dist > 0.1 && dist < radius) {
      if (testPos.y > centerPos.y) {
        higherCount++;
      }
      totalCount++;
    }
  }

  return totalCount > 0 && (higherCount / totalCount) < 0.1;
}

function checkIsolation(geometry: THREE.BufferGeometry, vertexIndex: number, radius: number): number {
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;
  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

  let nearCount = 0;
  const step = Math.max(1, Math.floor(positions.count / 1000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(posArray[testIdx], posArray[testIdx + 1], posArray[testIdx + 2]);

    const dist = centerPos.distanceTo(testPos);
    if (dist > 0.1 && dist < radius) {
      nearCount++;
    }
  }

  const maxExpected = 100;
  return 1 - Math.min(nearCount / maxExpected, 1);
}

function countVerticalNeighbors(geometry: THREE.BufferGeometry, vertexIndex: number, radius: number): number {
  const positions = geometry.attributes.position;
  const posArray = positions.array as Float32Array;
  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(posArray[idx], posArray[idx + 1], posArray[idx + 2]);

  let verticalCount = 0;
  const step = Math.max(1, Math.floor(positions.count / 2000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(posArray[testIdx], posArray[testIdx + 1], posArray[testIdx + 2]);

    const horizontalDist = Math.sqrt(
      Math.pow(testPos.x - centerPos.x, 2) +
      Math.pow(testPos.z - centerPos.z, 2)
    );
    const verticalDist = Math.abs(testPos.y - centerPos.y);

    if (horizontalDist < radius * 0.3 && verticalDist < radius) {
      verticalCount++;
    }
  }

  return verticalCount;
}

function calculateVertexCurvature(geometry: THREE.BufferGeometry, vertexIndex: number, searchRadius: number): number {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;

  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(
    positions.array[idx],
    positions.array[idx + 1],
    positions.array[idx + 2]
  );
  const centerNormal = new THREE.Vector3(
    normals.array[idx],
    normals.array[idx + 1],
    normals.array[idx + 2]
  ).normalize();

  let curvatureSum = 0;
  let count = 0;
  const step = Math.max(1, Math.floor(positions.count / 2000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(
      positions.array[testIdx],
      positions.array[testIdx + 1],
      positions.array[testIdx + 2]
    );

    const dist = centerPos.distanceTo(testPos);
    if (dist > 0.01 && dist < searchRadius) {
      const testNormal = new THREE.Vector3(
        normals.array[testIdx],
        normals.array[testIdx + 1],
        normals.array[testIdx + 2]
      ).normalize();

      const angleDiff = Math.acos(Math.max(-1, Math.min(1, centerNormal.dot(testNormal))));
      curvatureSum += angleDiff / dist;
      count++;
    }
  }

  return count > 0 ? curvatureSum / count : 0;
}

function checkIfLocalMaximum(geometry: THREE.BufferGeometry, vertexIndex: number, radius: number): boolean {
  const positions = geometry.attributes.position;
  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(
    positions.array[idx],
    positions.array[idx + 1],
    positions.array[idx + 2]
  );
  const centerY = centerPos.y;

  const step = Math.max(1, Math.floor(positions.count / 3000));
  let higherCount = 0;

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(
      positions.array[testIdx],
      positions.array[testIdx + 1],
      positions.array[testIdx + 2]
    );

    const dist = centerPos.distanceTo(testPos);
    if (dist > 0.01 && dist < radius) {
      if (testPos.y > centerY + 0.1) {
        higherCount++;
      }
    }
  }

  return higherCount < 3;
}

function measureLocalClusterSize(geometry: THREE.BufferGeometry, vertexIndex: number, radius: number): number {
  const positions = geometry.attributes.position;
  const idx = vertexIndex * 3;
  const centerPos = new THREE.Vector3(
    positions.array[idx],
    positions.array[idx + 1],
    positions.array[idx + 2]
  );

  let count = 0;
  const step = Math.max(1, Math.floor(positions.count / 2000));

  for (let i = 0; i < positions.count; i += step) {
    const testIdx = i * 3;
    const testPos = new THREE.Vector3(
      positions.array[testIdx],
      positions.array[testIdx + 1],
      positions.array[testIdx + 2]
    );

    if (centerPos.distanceTo(testPos) < radius) {
      count++;
    }
  }

  return count;
}

function calculateProngConfidence(upAlignment: number, curvature: number, clusterSize: number): number {
  let score = 0;

  score += (upAlignment - 0.85) * 200;
  score += Math.min(curvature * 40, 40);
  score += Math.min(clusterSize / 5, 25);

  return Math.max(0, Math.min(100, score));
}

function clusterAndFilterProngs(prongs: ProngPoint[], mergeDistance: number): ProngPoint[] {
  if (prongs.length === 0) return [];

  const clusters: ProngPoint[][] = [];
  const used = new Set<number>();

  for (let i = 0; i < prongs.length; i++) {
    if (used.has(i)) continue;

    const cluster: ProngPoint[] = [prongs[i]];
    used.add(i);

    for (let j = i + 1; j < prongs.length; j++) {
      if (used.has(j)) continue;

      const dist = prongs[i].position.distanceTo(prongs[j].position);
      if (dist < mergeDistance) {
        cluster.push(prongs[j]);
        used.add(j);
      }
    }

    clusters.push(cluster);
  }

  const merged: ProngPoint[] = [];

  for (const cluster of clusters) {
    const bestProng = cluster.reduce((best, current) =>
      current.confidence > best.confidence ? current : best
    );

    const avgPos = new THREE.Vector3();
    const avgNormal = new THREE.Vector3();

    cluster.forEach(p => {
      avgPos.add(p.position);
      avgNormal.add(p.normal);
    });

    avgPos.divideScalar(cluster.length);
    avgNormal.normalize();

    merged.push({
      position: avgPos,
      normal: avgNormal,
      confidence: bestProng.confidence,
      clusterSize: bestProng.clusterSize,
      detectionMethod: bestProng.detectionMethod
    });
  }

  return merged;
}

export function identifyStonePatterns(prongs: ProngPoint[]): StonePattern[] {
  console.log(`🔎 Analyzing ${prongs.length} prongs for patterns...`);

  if (prongs.length === 0) return [];

  const patterns: StonePattern[] = [];

  const haloPattern = detectHaloPattern(prongs);
  if (haloPattern) {
    patterns.push(haloPattern);
  }

  const linearPatterns = detectLinearPatterns(prongs);
  patterns.push(...linearPatterns);

  const clusterPatterns = detectClusterPatterns(prongs);
  patterns.push(...clusterPatterns);

  console.log(`✅ Found ${patterns.length} stone patterns`);

  return patterns;
}

function detectHaloPattern(prongs: ProngPoint[]): StonePattern | null {
  if (prongs.length < 8) return null;

  const center = new THREE.Vector3();
  prongs.forEach(p => center.add(p.position));
  center.divideScalar(prongs.length);

  const distances = prongs.map(p => p.position.distanceTo(center));
  const avgDist = distances.reduce((a, b) => a + b, 0) / distances.length;
  const variance = distances.reduce((sum, d) => sum + Math.pow(d - avgDist, 2), 0) / distances.length;
  const stdDev = Math.sqrt(variance);

  const isCircular = stdDev / avgDist < 0.15;

  if (isCircular) {
    console.log(`⭕ Detected HALO pattern with ${prongs.length} stones`);

    return {
      type: 'halo',
      positions: prongs.map(p => p.position),
      normals: prongs.map(p => p.normal),
      center: center,
      radius: avgDist,
      avgSize: estimateStoneSize(prongs, 'halo')
    };
  }

  return null;
}

function detectLinearPatterns(prongs: ProngPoint[]): StonePattern[] {
  const patterns: StonePattern[] = [];
  const used = new Set<number>();

  for (let i = 0; i < prongs.length; i++) {
    if (used.has(i)) continue;

    const linearGroup: number[] = [i];
    used.add(i);

    for (let j = 0; j < prongs.length; j++) {
      if (used.has(j) || i === j) continue;

      const isAligned = checkLinearAlignment(
        prongs[i].position,
        prongs[j].position,
        prongs.filter((_, idx) => linearGroup.includes(idx)).map(p => p.position)
      );

      if (isAligned) {
        linearGroup.push(j);
        used.add(j);
      }
    }

    if (linearGroup.length >= 3) {
      const groupProngs = linearGroup.map(idx => prongs[idx]);
      console.log(`➖ Detected LINEAR pattern with ${linearGroup.length} stones`);

      patterns.push({
        type: 'linear',
        positions: groupProngs.map(p => p.position),
        normals: groupProngs.map(p => p.normal),
        avgSize: estimateStoneSize(groupProngs, 'linear')
      });
    }
  }

  return patterns;
}

function checkLinearAlignment(pos1: THREE.Vector3, pos2: THREE.Vector3, existingPositions: THREE.Vector3[]): boolean {
  if (existingPositions.length < 2) return true;

  const dir1 = pos2.clone().sub(pos1).normalize();

  for (let i = 1; i < existingPositions.length; i++) {
    const dir2 = existingPositions[i].clone().sub(existingPositions[i - 1]).normalize();
    const alignment = Math.abs(dir1.dot(dir2));

    if (alignment < 0.9) return false;
  }

  return true;
}

function detectClusterPatterns(prongs: ProngPoint[]): StonePattern[] {
  const patterns: StonePattern[] = [];
  const used = new Set<number>();

  for (let i = 0; i < prongs.length; i++) {
    if (used.has(i)) continue;

    const cluster: number[] = [i];
    used.add(i);

    const clusterRadius = 5.0;

    for (let j = 0; j < prongs.length; j++) {
      if (used.has(j)) continue;

      const dist = prongs[i].position.distanceTo(prongs[j].position);
      if (dist < clusterRadius) {
        cluster.push(j);
        used.add(j);
      }
    }

    if (cluster.length >= 2) {
      const groupProngs = cluster.map(idx => prongs[idx]);
      console.log(`🔷 Detected CLUSTER pattern with ${cluster.length} stones`);

      patterns.push({
        type: 'cluster',
        positions: groupProngs.map(p => p.position),
        normals: groupProngs.map(p => p.normal),
        avgSize: estimateStoneSize(groupProngs, 'cluster')
      });
    }
  }

  return patterns;
}

function estimateStoneSize(prongs: ProngPoint[], patternType: string): number {
  if (prongs.length < 2) return 1.0;

  const distances: number[] = [];

  for (let i = 0; i < Math.min(prongs.length, 10); i++) {
    for (let j = i + 1; j < Math.min(prongs.length, 10); j++) {
      distances.push(prongs[i].position.distanceTo(prongs[j].position));
    }
  }

  distances.sort((a, b) => a - b);
  const minDist = distances[0] || 2.0;

  switch (patternType) {
    case 'halo':
      return minDist * 0.6;
    case 'linear':
      return minDist * 0.7;
    case 'cluster':
      return minDist * 0.65;
    default:
      return 1.0;
  }
}
