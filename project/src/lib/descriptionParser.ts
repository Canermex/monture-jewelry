export interface ParsedDescription {
  stoneGroups: StoneGroup[];
  metalWeights: MetalWeights;
  specifications: Specifications;
  rawMatches: RawMatches;
  parsingConfidence: number;
}

export interface StoneGroup {
  size: string;
  count: number;
  unit: string;
  rawText: string;
}

export interface MetalWeights {
  silver_925?: number;
  gold_10kt?: number;
  gold_14kt?: number;
  gold_18kt?: number;
  gold_4k?: number;
  gold_8k?: number;
}

export interface Specifications {
  diamondWeightCt?: number;
  ringSize?: string;
  bandWidth?: number;
  ceba?: string;
  stlVolume?: number;
}

export interface RawMatches {
  stoneMatches: RegExpMatchArray[];
  metalMatches: RegExpMatchArray[];
  specMatches: RegExpMatchArray[];
}

export function parseJewelryDescription(description: string): ParsedDescription {
  if (!description) {
    return {
      stoneGroups: [],
      metalWeights: {},
      specifications: {},
      rawMatches: { stoneMatches: [], metalMatches: [], specMatches: [] },
      parsingConfidence: 0,
    };
  }

  const stoneGroups: StoneGroup[] = [];
  const metalWeights: MetalWeights = {};
  const specifications: Specifications = {};
  const rawMatches: RawMatches = {
    stoneMatches: [],
    metalMatches: [],
    specMatches: [],
  };

  let successfulExtractions = 0;
  let totalAttempts = 0;

  // Pattern 1: "1.60 mm - 24 Pic" or "1.60mm - 24Pic"
  const stonePattern1 = /(\d+\.?\d*)\s*mm\s*-\s*(\d+)\s*Pic/gi;
  let match;
  while ((match = stonePattern1.exec(description)) !== null) {
    stoneGroups.push({
      size: `${match[1]}mm`,
      count: parseInt(match[2]),
      unit: 'mm',
      rawText: match[0],
    });
    rawMatches.stoneMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // Pattern 2: "Diamond :- 1.60 mm" (size without count)
  const stonePattern2 = /Diamond\s*:-\s*(\d+\.?\d*)\s*mm/gi;
  while ((match = stonePattern2.exec(description)) !== null) {
    if (!stoneGroups.some(g => g.size === `${match[1]}mm`)) {
      rawMatches.specMatches.push(match);
    }
  }

  // Pattern 3: "260 brilliant cut stones, each with a diameter of 1 mm"
  const stonePattern3 = /(\d+)\s*(brilliant|briliant|round)\s*cut\s*stones?,?\s*each\s*with\s*a\s*diameter\s*of\s*(\d+\.?\d*)\s*mm/gi;
  while ((match = stonePattern3.exec(description)) !== null) {
    stoneGroups.push({
      size: `${match[3]}mm`,
      count: parseInt(match[1]),
      unit: 'mm',
      rawText: match[0],
    });
    rawMatches.stoneMatches.push(match);
    successfulExtractions++;
  }

  // Pattern 4: "oval cut stone of 10 x 6 x 3.8 mm"
  const stonePattern4 = /(oval|round|emerald|princess|cushion|pear|marquise)\s*cut\s*stone\s*of\s*([\d.]+)\s*x\s*([\d.]+)(?:\s*x\s*([\d.]+))?\s*mm/gi;
  while ((match = stonePattern4.exec(description)) !== null) {
    const sizeStr = match[4] ? `${match[2]}×${match[3]}×${match[4]}mm` : `${match[2]}×${match[3]}mm`;
    stoneGroups.push({
      size: sizeStr,
      count: 1,
      unit: 'mm',
      rawText: match[0],
    });
    rawMatches.stoneMatches.push(match);
    successfulExtractions++;
  }

  // Pattern 5: Natural language - "6.2×4.21mm oval stone (approximately 0.45 carats)"
  const stonePattern5 = /([\d.]+)\s*[×x]\s*([\d.]+)\s*mm\s*(oval|round|emerald|princess|cushion|pear|marquise|square|heart|trillion|baguette)\s*(?:stone|gemstone|diamond)?[s]?\s*\(approximately\s*([\d.]+)\s*carats?\)/gi;
  while ((match = stonePattern5.exec(description)) !== null) {
    const sizeStr = `${match[1]}×${match[2]}mm`;
    stoneGroups.push({
      size: sizeStr,
      count: 1,
      unit: 'mm',
      rawText: match[0],
    });
    rawMatches.stoneMatches.push(match);
    successfulExtractions++;
  }

  // Pattern 6: Natural language - "three oval gemstones" or "two 4.01×3mm oval"
  const stonePattern6 = /(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s*(oval|round|emerald|princess|cushion|pear|marquise|square|heart|trillion|baguette)\s*(?:gemstone|diamond|stone)[s]?/gi;
  while ((match = stonePattern6.exec(description)) !== null) {
    const countWord = match[1].toLowerCase();
    const countMap: { [key: string]: number } = {
      'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
      'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10
    };
    const count = countMap[countWord] || parseInt(match[1]);

    stoneGroups.push({
      size: match[2],
      count: count,
      unit: 'shape',
      rawText: match[0],
    });
    rawMatches.stoneMatches.push(match);
    successfulExtractions++;
  }

  // Pattern 7: Natural language with dimensions - "4.01×3mm oval companions"
  const stonePattern7 = /([\d.]+)\s*[×x]\s*([\d.]+)\s*mm\s*(oval|round|emerald|princess|cushion|pear|marquise|square|heart|trillion|baguette)/gi;
  while ((match = stonePattern7.exec(description)) !== null) {
    const sizeStr = `${match[1]}×${match[2]}mm`;
    if (!stoneGroups.some(g => g.size === sizeStr)) {
      stoneGroups.push({
        size: sizeStr,
        count: 1,
        unit: 'mm',
        rawText: match[0],
      });
      rawMatches.stoneMatches.push(match);
      successfulExtractions++;
    }
  }

  // Pattern 8: Carat weight alone - "0.18 carats each" or "approximately 0.45 carats"
  const caratPattern = /approximately\s*([\d.]+)\s*carats?/gi;
  while ((match = caratPattern.exec(description)) !== null) {
    rawMatches.stoneMatches.push(match);
  }

  // Pattern 9: Generic "X stones" or "X diamonds" count
  const stonePattern9 = /(\d+)\s*(stones|diamonds|pieces|gems)/gi;
  while ((match = stonePattern9.exec(description)) !== null) {
    rawMatches.stoneMatches.push(match);
  }

  // Metal Weight Patterns
  // Pattern: "18 Kt - 4.70 gm" or "18Kt-4.70gm" or "18 Kt-4.70 gm"
  const metalPattern = /(\d+)\s*Kt?\s*-\s*(\d+\.?\d*)\s*gm?/gi;
  while ((match = metalPattern.exec(description)) !== null) {
    const karat = parseInt(match[1]);
    const weight = parseFloat(match[2]);

    if (karat === 10) metalWeights.gold_10kt = weight;
    else if (karat === 14) metalWeights.gold_14kt = weight;
    else if (karat === 18) metalWeights.gold_18kt = weight;
    else if (karat === 4) metalWeights.gold_4k = weight;
    else if (karat === 8) metalWeights.gold_8k = weight;

    rawMatches.metalMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // Silver Pattern: "Silver - 3.50 gm" or ".925 - 3.50 gm" or "Silver:925 6.86"
  const silverPattern1 = /(Silver|\.925)\s*-\s*(\d+\.?\d*)\s*gm?/gi;
  while ((match = silverPattern1.exec(description)) !== null) {
    metalWeights.silver_925 = parseFloat(match[2]);
    rawMatches.metalMatches.push(match);
    successfulExtractions++;
  }

  const silverPattern2 = /Silver:\s*925\s+(\d+\.?\d*)/gi;
  match = silverPattern2.exec(description);
  if (match && !metalWeights.silver_925) {
    metalWeights.silver_925 = parseFloat(match[1]);
    rawMatches.metalMatches.push(match);
    successfulExtractions++;
  }

  // Yellow/White/Rose Gold patterns: "Yellow Gold:10KY 7.58"
  const goldPatternDetailed = /(Yellow|White|Rose|Green)\s*Gold:\s*(\d+)K[YWR]?\s+(\d+\.?\d*)/gi;
  while ((match = goldPatternDetailed.exec(description)) !== null) {
    const karat = parseInt(match[2]);
    const weight = parseFloat(match[3]);

    if (karat === 10 && !metalWeights.gold_10kt) metalWeights.gold_10kt = weight;
    else if (karat === 14 && !metalWeights.gold_14kt) metalWeights.gold_14kt = weight;
    else if (karat === 18 && !metalWeights.gold_18kt) metalWeights.gold_18kt = weight;

    rawMatches.metalMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // Diamond Carat Weight: "0.80 Ct" or "0.80Ct" or "0.80 ct"
  const caratWeightPattern = /(\d+\.?\d*)\s*Ct/gi;
  match = caratWeightPattern.exec(description);
  if (match) {
    specifications.diamondWeightCt = parseFloat(match[1]);
    rawMatches.specMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // Ring Size: "US 7" or "US7" or "Size 7"
  const sizePattern = /(US|Size)\s*(\d+\.?\d*)/gi;
  match = sizePattern.exec(description);
  if (match) {
    specifications.ringSize = `US ${match[2]}`;
    rawMatches.specMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // Band Width: "width :- 9.20 mm" or "width: 9.20mm"
  const widthPattern = /width\s*:?-?\s*(\d+\.?\d*)\s*mm/gi;
  match = widthPattern.exec(description);
  if (match) {
    specifications.bandWidth = parseFloat(match[1]);
    rawMatches.specMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // CEBA: "CEBA :- 1.50*1.50*0.80 mm" or similar
  const cebaPattern = /CEBA\s*:?-?\s*([\d.]+\s*[*x×]\s*[\d.]+\s*[*x×]\s*[\d.]+)/gi;
  match = cebaPattern.exec(description);
  if (match) {
    specifications.ceba = match[1].replace(/\s+/g, '');
    rawMatches.specMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // STL Volume: "Volume :- 123.45 mm3" or "STL Volume: 123.45" or "total volume of the ring without stones is 633.446672 mm3"
  const volumePattern = /(total\s+volume|STL\s*Volume|Volume)\s*(?:of\s+the\s+ring\s+without\s+stones)?\s*(?:is|:?-?)\s*(\d+\.?\d*)\s*mm[³3]?/gi;
  match = volumePattern.exec(description);
  if (match) {
    specifications.stlVolume = parseFloat(match[2]);
    rawMatches.specMatches.push(match);
    successfulExtractions++;
  }

  // Internal diameter: "internal diameter is 18mm"
  const diameterPattern = /internal\s+diameter\s+is\s+(\d+\.?\d*)\s*mm/gi;
  match = diameterPattern.exec(description);
  if (match && !specifications.ringSize) {
    const diameter = parseFloat(match[1]);
    specifications.ringSize = `${diameter}mm internal`;
    rawMatches.specMatches.push(match);
    successfulExtractions++;
  }
  totalAttempts++;

  // Calculate confidence based on successful extractions
  const parsingConfidence = totalAttempts > 0
    ? Math.round((successfulExtractions / totalAttempts) * 100) / 100
    : 0;

  return {
    stoneGroups,
    metalWeights,
    specifications,
    rawMatches,
    parsingConfidence,
  };
}

export function calculateTotalStones(parsed: ParsedDescription): number {
  return parsed.stoneGroups.reduce((sum, group) => sum + group.count, 0);
}

export function formatParsedDescription(parsed: ParsedDescription): string {
  const lines: string[] = [];

  if (parsed.stoneGroups.length > 0) {
    lines.push('Stone Groups:');
    parsed.stoneGroups.forEach((group, i) => {
      lines.push(`  ${i + 1}. ${group.count} stones × ${group.size} (from: "${group.rawText}")`);
    });
    lines.push(`  Total: ${calculateTotalStones(parsed)} stones`);
  }

  const metalKeys = Object.keys(parsed.metalWeights);
  if (metalKeys.length > 0) {
    lines.push('\nMetal Weights:');
    if (parsed.metalWeights.silver_925) {
      lines.push(`  .925 Silver: ${parsed.metalWeights.silver_925}g`);
    }
    if (parsed.metalWeights.gold_10kt) {
      lines.push(`  10kt Gold: ${parsed.metalWeights.gold_10kt}g`);
    }
    if (parsed.metalWeights.gold_14kt) {
      lines.push(`  14kt Gold: ${parsed.metalWeights.gold_14kt}g`);
    }
    if (parsed.metalWeights.gold_18kt) {
      lines.push(`  18kt Gold: ${parsed.metalWeights.gold_18kt}g`);
    }
  }

  const specKeys = Object.keys(parsed.specifications);
  if (specKeys.length > 0) {
    lines.push('\nSpecifications:');
    if (parsed.specifications.diamondWeightCt) {
      lines.push(`  Diamond Weight: ${parsed.specifications.diamondWeightCt}ct`);
    }
    if (parsed.specifications.ringSize) {
      lines.push(`  Ring Size: ${parsed.specifications.ringSize}`);
    }
    if (parsed.specifications.bandWidth) {
      lines.push(`  Band Width: ${parsed.specifications.bandWidth}mm`);
    }
    if (parsed.specifications.ceba) {
      lines.push(`  CEBA: ${parsed.specifications.ceba}mm`);
    }
    if (parsed.specifications.stlVolume) {
      lines.push(`  STL Volume: ${parsed.specifications.stlVolume}mm³`);
    }
  }

  lines.push(`\nParsing Confidence: ${(parsed.parsingConfidence * 100).toFixed(0)}%`);

  return lines.join('\n');
}
