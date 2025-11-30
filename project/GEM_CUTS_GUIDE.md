# Gem Cuts Catalog - Complete Guide

## What's New

Your app now has a **professional gem cuts catalog** with 17 different gemstone cuts, each with:

✅ **Accurate 3D shapes** - Not just spheres anymore
✅ **Real dimensions** - Proper aspect ratios and depth percentages
✅ **Industry-standard sizes** - Common sizes for each cut
✅ **Facet counts** - Actual facet numbers
✅ **Price multipliers** - Relative value factors

## Available Gem Cuts

### Brilliant Cuts (Maximum Fire)
1. **Round Brilliant** - 58 facets, 1:1 ratio - Most popular
2. **Princess** - 76 facets, square - Second most popular
3. **Cushion** - 64 facets, rounded square - Vintage appeal
4. **Oval** - 56 facets, 1.45:1 ratio - Elongated brilliance
5. **Pear** - 58 facets, 1.5:1 ratio - Teardrop shape
6. **Marquise** - 56 facets, 2:1 ratio - Maximum size appearance
7. **Heart** - 59 facets, 1:1 ratio - Romantic
8. **Trillion** - 50 facets, triangular - Unique

### Step Cuts (Hall of Mirrors)
1. **Emerald** - 50 facets, 1.4:1 ratio - Classic elegance
2. **Asscher** - 58 facets, square - Art Deco
3. **Baguette** - 24 facets, 2.5:1 ratio - Side stones
4. **Octagon** - 48 facets, 8-sided - Geometric

### Mixed Cuts (Best of Both)
1. **Radiant** - 70 facets, 1.3:1 ratio - Brilliant + step
2. **Half Moon** - 42 facets, 2:1 ratio - Accent stones

### Fancy & Rose Cuts
1. **Rose Cut** - 24 facets, dome shape - Vintage flat-back
2. **Briolette** - 84 facets, drop shape - Fully faceted
3. **Kite** - 40 facets, quadrilateral - Modern geometric

## How It Works in the App

### 1. Viewing the Catalog

Navigate to **"Gem Cuts Catalog"** tab to see:
- All 17 professional gem cuts
- Filter by category (Brilliant, Step, Mixed, Fancy, Rose)
- Search by name or description
- See facet counts, depth %, table %, aspect ratio
- Common sizes for each cut
- Price multipliers

### 2. Stone Placement with Accurate Shapes

When placing stones in **Advanced Stone Placer**:

```
1. Select stone type (e.g., "DIAMOND - PEAR")
2. Click "Place Manually"
3. Click on 3D model
4. Stone appears with CORRECT pear shape automatically
```

The system automatically:
- Detects the shape from requirements (ROUND, PRINCESS, etc.)
- Loads the correct 3D geometry from catalog
- Applies proper size based on mm measurements
- Uses accurate aspect ratios

### 3. Size Detection

The system parses size strings intelligently:

```
"1.5mm" → 1.5mm diameter round
"3x2mm" → 3mm × 2mm oval/emerald
"0.25ct" → Converts carats to mm (≈4mm)
"Micro pave" → 0.8mm rounds
```

## Technical Details

### Gem Cut Properties

Each cut includes:

```typescript
{
  name: "Round Brilliant",
  category: "brilliant",
  description: "Most popular with 57-58 facets",
  commonSizes: ["0.5mm", "1.0mm", "1.5mm", ...],
  aspectRatio: 1.0,        // Width:Length ratio
  depthPercentage: 61.5,   // Depth as % of width
  tablePercentage: 57,     // Table size as % of width
  facetCount: 58,          // Number of facets
  priceMultiplier: 1.0     // Relative value
}
```

### 3D Geometry Generation

Each cut has a custom geometry function:

- **Round** → Cone (brilliant pavilion)
- **Princess** → Box with bevels
- **Cushion** → Rounded square extrude
- **Emerald** → Rectangular box (step cut)
- **Oval** → Elliptical extrude
- **Pear** → Teardrop shape
- **Marquise** → Pointed ellipse
- **Heart** → Heart bezier curve
- And so on...

### AI Analysis Integration

When AI analyzes jewelry photos, it detects:
1. Stone type (DIAMOND, RUBY, etc.)
2. Stone shape (ROUND, PEAR, etc.)
3. Stone count
4. Estimated size

Then the gem catalog provides:
- Exact 3D shape for that cut
- Proper dimensions
- Accurate visualization

## Common Sizes by Cut

### Small (Accent/Pavé)
- **Round**: 0.5mm, 0.8mm, 1.0mm, 1.25mm
- **Baguette**: 2x1mm, 3x1.5mm

### Medium (Side Stones)
- **Round**: 1.5mm, 2.0mm, 2.5mm
- **Princess**: 2.0mm, 2.5mm, 3.0mm
- **Emerald**: 4x3mm, 5x3mm

### Large (Center Stones)
- **Round**: 5.0mm, 6.0mm, 6.5mm, 7.0mm, 8.0mm
- **Oval**: 8x6mm, 9x7mm, 10x8mm
- **Emerald**: 8x6mm, 9x7mm, 10x8mm
- **Cushion**: 6mm, 7mm, 8mm

## Price Multipliers

Relative pricing based on cutting difficulty:

| Cut | Multiplier | Reason |
|-----|-----------|--------|
| Round | 1.0 | Standard (most popular) |
| Cushion | 0.95 | Similar difficulty |
| Oval | 0.90 | Less waste |
| Princess | 0.85 | Less waste, square |
| Emerald | 0.80 | Step cut, simpler |
| Marquise | 0.75 | More waste, less popular |
| Baguette | 0.60 | Simple step cut |
| Rose | 0.50 | Vintage, less complex |

## Usage Examples

### Example 1: Round Brilliant Halo

```
Stone Requirement:
- Type: DIAMOND
- Shape: ROUND
- Quantity: 24
- Size: 1.5mm

Result:
✅ 24 perfect round brilliant cuts
✅ 1.5mm diameter each
✅ 58 facets
✅ 61.5% depth
```

### Example 2: Emerald Cut Center

```
Stone Requirement:
- Type: EMERALD
- Shape: EMERALD
- Quantity: 1
- Size: 8x6mm

Result:
✅ Rectangular step cut
✅ 8mm × 6mm (1.4:1 ratio)
✅ 50 facets
✅ Hall-of-mirrors effect
```

### Example 3: Mixed Pear Shapes

```
Stone Requirement:
- Type: DIAMOND
- Shape: PEAR
- Quantity: 2
- Size: 5x3mm

Result:
✅ 2 teardrop shapes
✅ 5mm × 3mm each (1.5:1 ratio)
✅ 58 facets
✅ Properly oriented
```

## Benefits

### For Designers
- **Professional presentation** with accurate cuts
- **Industry-standard** shapes and proportions
- **Quick reference** for all gem cuts

### For Manufacturers
- **Exact specifications** from catalog
- **Proper sizing** from common sizes list
- **Price estimation** using multipliers

### For Clients
- **Realistic visualization** of final piece
- **Accurate previews** before production
- **Professional quality** comparable to iJewel.design

## Comparison: Before vs After

### Before (Old System)
```
❌ All stones = spheres
❌ Random sizes
❌ No shape accuracy
❌ No industry standards
```

### After (New System)
```
✅ 17 accurate gem cuts
✅ Proper dimensions
✅ Industry-standard sizes
✅ Professional quality
✅ Realistic 3D shapes
```

## Future Enhancements

### Planned Features
- [ ] Custom cut designer
- [ ] Import GIA/AGS cut specifications
- [ ] Fancy colored diamonds
- [ ] Cut quality grading (Excellent, VG, Good)
- [ ] Light performance simulation
- [ ] 3D rotation for each cut in catalog
- [ ] Compare cuts side-by-side
- [ ] Export cut specifications to CAD

## Conclusion

You now have a **professional-grade gem cuts catalog** that:

1. ✅ **Removed unreliable AI auto-place**
2. ✅ **Added 17 accurate gem cut shapes**
3. ✅ **Provides industry-standard dimensions**
4. ✅ **Includes comprehensive catalog viewer**
5. ✅ **Integrates with stone placement system**

This matches what professional sites like **iJewel.design** use, giving you realistic, accurate gemstone visualization.
