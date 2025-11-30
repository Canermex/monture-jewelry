import { parseJewelryDescription, calculateTotalStones, type ParsedDescription } from './descriptionParser';

export interface MultiSourceAnalysisRequest {
  images: string[];
  description?: string;
  stlUrl?: string;
  modelNumber: string;
}

export interface MultiSourceAnalysisResult {
  success: boolean;
  overallConfidence: number;
  requiresManualReview: boolean;
  sources: {
    description?: DescriptionAnalysis;
    images?: ImageAnalysis;
    stlGeometry?: STLAnalysis;
  };
  finalData: FinalAnalysisData;
  discrepancies: Discrepancy[];
  recommendations: string[];
  warnings: string[];
  processingTime: number;
}

export interface DescriptionAnalysis {
  parsed: ParsedDescription;
  totalStones: number;
  confidence: number;
  method: 'REGEX_PARSING';
}

export interface ImageAnalysis {
  totalStones: number;
  stoneGroups: any[];
  extractedData: any;
  settingStyle: string;
  analysis: string;
  confidence: number;
  imagesAnalyzed: number;
  modelUsed: string;
  method: 'AI_VISION';
}

export interface STLAnalysis {
  cavityCount: number;
  cavities: any[];
  boundingBox: any;
  volume: number;
  surfaceArea: number;
  confidence: number;
  method: '3D_GEOMETRY';
}

export interface FinalAnalysisData {
  totalStones: number;
  stoneGroups: any[];
  metalWeights: any;
  specifications: any;
  settingStyle?: string;
  source: 'description' | 'images' | 'stl' | 'consensus';
}

export interface Discrepancy {
  field: string;
  descriptionValue?: any;
  imageValue?: any;
  stlValue?: any;
  severity: 'low' | 'medium' | 'high';
  explanation: string;
}

export async function performMultiSourceAnalysis(
  request: MultiSourceAnalysisRequest
): Promise<MultiSourceAnalysisResult> {
  const startTime = Date.now();

  const sources: MultiSourceAnalysisResult['sources'] = {};
  const discrepancies: Discrepancy[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];

  // Stage 1: Parse Description (if provided)
  let descriptionAnalysis: DescriptionAnalysis | undefined;
  if (request.description) {
    const parsed = parseJewelryDescription(request.description);
    const totalStones = calculateTotalStones(parsed);

    descriptionAnalysis = {
      parsed,
      totalStones,
      confidence: parsed.parsingConfidence,
      method: 'REGEX_PARSING',
    };

    sources.description = descriptionAnalysis;

    if (parsed.parsingConfidence < 0.5) {
      warnings.push('Description parsing confidence is low. Some data may be missing.');
    }

    if (totalStones > 0) {
      recommendations.push(`Description indicates ${totalStones} total stones in ${parsed.stoneGroups.length} groups`);
    }
  }

  // Stage 2: AI Vision Analysis (if images provided)
  let imageAnalysis: ImageAnalysis | undefined;
  if (request.images && request.images.length > 0) {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-jewelry-images`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
        body: JSON.stringify({
          images: request.images,
          description: request.description,
          modelNumber: request.modelNumber,
        }),
      });

      if (response.ok) {
        const result = await response.json();

        if (result.success && result.data) {
          const avgConfidence = result.data.stoneGroups?.length > 0
            ? result.data.stoneGroups.reduce((sum: number, g: any) => sum + (g.confidence || 0), 0) / result.data.stoneGroups.length
            : 0.5;

          imageAnalysis = {
            totalStones: result.data.totalStones || 0,
            stoneGroups: result.data.stoneGroups || [],
            extractedData: result.data.extractedData || {},
            settingStyle: result.data.settingStyle || 'Unknown',
            analysis: result.data.analysis || '',
            confidence: avgConfidence,
            imagesAnalyzed: result.imagesAnalyzed || 0,
            modelUsed: result.modelUsed || 'claude-3-5-sonnet',
            method: 'AI_VISION',
          };

          sources.images = imageAnalysis;

          if (avgConfidence < 0.7) {
            warnings.push('AI vision confidence is below 70%. Manual verification recommended.');
          }
        }
      } else {
        warnings.push('AI vision analysis failed. Relying on description data only.');
      }
    } catch (error) {
      warnings.push(`Image analysis error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Stage 3: STL Geometry Analysis (if STL URL provided)
  let stlAnalysis: STLAnalysis | undefined;
  if (request.stlUrl) {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-stl-geometry`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stlUrl: request.stlUrl,
          modelNumber: request.modelNumber,
        }),
      });

      if (response.ok) {
        const result = await response.json();

        if (result.success && result.geometryAnalysis) {
          const geo = result.geometryAnalysis;

          stlAnalysis = {
            cavityCount: geo.detectedCavities || 0,
            cavities: geo.cavities || [],
            boundingBox: geo.boundingBox,
            volume: geo.volume || 0,
            surfaceArea: geo.surfaceArea || 0,
            confidence: result.confidence || 0.85,
            method: '3D_GEOMETRY',
          };

          sources.stlGeometry = stlAnalysis;

          recommendations.push(`STL geometry detected ${stlAnalysis.cavityCount} mounting cavities`);
        }
      } else {
        warnings.push('STL geometry analysis unavailable');
      }
    } catch (error) {
      warnings.push(`STL analysis error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Stage 4: Cross-Validation and Discrepancy Detection
  if (descriptionAnalysis && imageAnalysis) {
    const descTotal = descriptionAnalysis.totalStones;
    const imgTotal = imageAnalysis.totalStones;

    if (descTotal !== imgTotal) {
      const diff = Math.abs(descTotal - imgTotal);
      const percentDiff = (diff / Math.max(descTotal, imgTotal)) * 100;

      discrepancies.push({
        field: 'totalStones',
        descriptionValue: descTotal,
        imageValue: imgTotal,
        severity: percentDiff > 20 ? 'high' : percentDiff > 10 ? 'medium' : 'low',
        explanation: `Description says ${descTotal} stones, but AI vision detected ${imgTotal} stones (${percentDiff.toFixed(0)}% difference)`,
      });
    }
  }

  if (descriptionAnalysis && stlAnalysis) {
    const descTotal = descriptionAnalysis.totalStones;
    const stlTotal = stlAnalysis.cavityCount;

    if (Math.abs(descTotal - stlTotal) > 5) {
      discrepancies.push({
        field: 'stoneCount_vs_cavities',
        descriptionValue: descTotal,
        stlValue: stlTotal,
        severity: 'medium',
        explanation: `Description indicates ${descTotal} stones, but STL shows ${stlTotal} mounting cavities`,
      });
    }
  }

  // Stage 5: Determine Final Data and Confidence
  const finalData = determineFinalData(sources);
  const overallConfidence = calculateOverallConfidence(sources, discrepancies);
  const requiresManualReview = overallConfidence < 85 || discrepancies.some(d => d.severity === 'high');

  if (requiresManualReview) {
    recommendations.push('⚠️ Manual review recommended due to low confidence or discrepancies');
  }

  if (discrepancies.length > 0) {
    recommendations.push(`Found ${discrepancies.length} discrepancy(ies) between data sources`);
  }

  const processingTime = Date.now() - startTime;

  return {
    success: true,
    overallConfidence,
    requiresManualReview,
    sources,
    finalData,
    discrepancies,
    recommendations,
    warnings,
    processingTime,
  };
}

function determineFinalData(sources: MultiSourceAnalysisResult['sources']): FinalAnalysisData {
  if (sources.description && sources.description.confidence > 0.8) {
    const desc = sources.description;
    return {
      totalStones: desc.totalStones,
      stoneGroups: desc.parsed.stoneGroups.map((g, i) => ({
        type: `Group ${i + 1}`,
        stoneType: 'DIAMOND',
        shape: 'ROUND',
        count: g.count,
        estimatedSize: g.size,
        position: g.count > 50 ? 'Pave' : g.count > 10 ? 'Accent' : 'Center',
        confidence: 1.0,
        notes: `From description: ${g.rawText}`,
      })),
      metalWeights: desc.parsed.metalWeights,
      specifications: desc.parsed.specifications,
      source: 'description',
    };
  }

  if (sources.images && sources.images.confidence > 0.7) {
    const img = sources.images;
    return {
      totalStones: img.totalStones,
      stoneGroups: img.stoneGroups,
      metalWeights: img.extractedData || {},
      specifications: img.extractedData || {},
      settingStyle: img.settingStyle,
      source: 'images',
    };
  }

  if (sources.stlGeometry) {
    const stl = sources.stlGeometry;
    return {
      totalStones: stl.cavityCount,
      stoneGroups: [{
        type: 'Detected from STL',
        count: stl.cavityCount,
        confidence: stl.confidence,
        notes: 'Counted from 3D geometry mounting cavities',
      }],
      metalWeights: {},
      specifications: {},
      source: 'stl',
    };
  }

  return {
    totalStones: 0,
    stoneGroups: [],
    metalWeights: {},
    specifications: {},
    source: 'consensus',
  };
}

function calculateOverallConfidence(
  sources: MultiSourceAnalysisResult['sources'],
  discrepancies: Discrepancy[]
): number {
  let totalConfidence = 0;
  let sourceCount = 0;

  if (sources.description) {
    totalConfidence += sources.description.confidence * 0.4;
    sourceCount++;
  }

  if (sources.images) {
    totalConfidence += sources.images.confidence * 0.4;
    sourceCount++;
  }

  if (sources.stlGeometry) {
    totalConfidence += sources.stlGeometry.confidence * 0.2;
    sourceCount++;
  }

  let baseConfidence = sourceCount > 0 ? (totalConfidence / sourceCount) * 100 : 0;

  const highSeverityCount = discrepancies.filter(d => d.severity === 'high').length;
  const mediumSeverityCount = discrepancies.filter(d => d.severity === 'medium').length;

  baseConfidence -= (highSeverityCount * 15);
  baseConfidence -= (mediumSeverityCount * 5);

  return Math.max(0, Math.min(100, Math.round(baseConfidence)));
}
