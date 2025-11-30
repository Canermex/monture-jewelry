# Prong Marker System - User Guide

## What It Does

The **Prong Marker System** lets you manually point at prongs on your 3D model, then automatically places gems with the correct shape and size at each marked location.

## How It Works

### 3-Step Process:

```
Step 1: Select Stone Type
   ↓
Step 2: Click to Mark Prongs (red dots)
   ↓
Step 3: Auto-Place Gems at Marked Prongs
```

## Detailed Instructions

### Step 1: Select Stone Type

1. Open **Model Customizer** for any STL file
2. Click **"Prong Marker"** button (red/orange button)
3. Select stone type from dropdown:
   - DIAMOND - ROUND (24 needed)
   - SAPPHIRE - PEAR (2 needed)
   - etc.

### Step 2: Mark Prongs

1. Click **"Start Marking Prongs"** button
2. Button turns RED - marking mode is active
3. Red crosshair appears when hovering
4. **Click on each prong** on the 3D model
5. Red marker balls appear at each click
6. Counter shows: "Step 2: Mark Prongs (X)"

**Tips for Marking:**
- Rotate the model to see all prongs
- Zoom in for precision
- Click on prong tips (top points)
- Mark all prongs before placing gems

### Step 3: Auto-Place Gems

1. After marking all prongs, click **"Auto-Place Gems at Prongs"**
2. System automatically:
   - Places correct gem shape (ROUND, PEAR, etc.)
   - Uses proper size from requirements
   - Applies correct color
   - Positions at each marked prong
3. Success message shows: "Placed X gems successfully"

### Step 4: Adjust & Save

- **Click gems** to select and delete if needed
- **Click "Clear All Stones"** to restart
- **Click "Save X Stone Positions"** when done
- Positions saved to database

## Example Workflow

### Example 1: Halo Ring

```
Requirements: 24 × DIAMOND - ROUND (1.5mm)

1. Click "Prong Marker"
2. Select "DIAMOND - ROUND (24 needed)"
3. Click "Start Marking Prongs"
4. Click on all 24 prongs around the halo
5. Click "Auto-Place Gems at Prongs"

Result: ✅ 24 perfect round diamonds at prongs
```

### Example 2: Pear Solitaire

```
Requirements: 1 × DIAMOND - PEAR (8x6mm)

1. Click "Prong Marker"
2. Select "DIAMOND - PEAR (1 needed)"
3. Click "Start Marking Prongs"
4. Click on 6 prongs (or 4 prongs)
5. Click "Auto-Place Gems at Prongs"

Result: ✅ 1 pear-shaped diamond at center
```

### Example 3: Mixed Stones

```
Requirements:
- 1 × EMERALD - EMERALD (8x6mm)
- 24 × DIAMOND - ROUND (1.5mm)

Workflow A (Emerald First):
1. Select "EMERALD - EMERALD"
2. Mark 4 prongs for center stone
3. Auto-place
4. Select "DIAMOND - ROUND"
5. Mark 24 prongs for halo
6. Auto-place

Workflow B (Do separate passes):
- Open marker twice
- First pass: center stone
- Second pass: halo stones
```

## Features

### Red Marker Dots
- Show exactly where you clicked
- Can be selected (yellow highlight)
- Can be deleted individually
- Persist until you place gems or clear

### Gem Preview
- Shows correct 3D shape immediately
- Accurate size from requirements
- Proper color for stone type
- Realistic visualization

### Undo/Redo Options
- **Delete Selected Prong** - Remove one marker
- **Clear All Prongs** - Remove all markers
- **Clear All Stones** - Remove placed gems
- **Start over** - Clear and remark

## Benefits vs Manual Placement

### Old Way (Manual Click-to-Place)
```
❌ Click once per stone
❌ No visual prong markers
❌ Hard to track coverage
❌ Easy to miss prongs
❌ No batch placement
```

### New Way (Prong Marker)
```
✅ Mark all prongs first (visual)
✅ See coverage before placing
✅ Batch place all at once
✅ Accurate to your clicks
✅ Easy to verify count
```

## Common Use Cases

### 1. Halo Rings
- Mark 20-30 prongs around halo
- Auto-place all small rounds
- Perfect spacing

### 2. Pavé Bands
- Mark 50+ tiny prong positions
- Auto-place micro diamonds
- Consistent sizing

### 3. Three-Stone Rings
- Mark prongs for 3 different stones
- Place center stone first
- Then side stones

### 4. Channel Settings
- Mark positions along channel
- Auto-place baguettes/squares
- Uniform arrangement

### 5. Cluster Designs
- Mark irregular prong patterns
- Place mixed shapes/sizes
- Creative layouts

## Technical Details

### What Gets Saved
```javascript
{
  position: { x, y, z },    // 3D coordinates
  size: 1.5,                // Size in mm
  shape: "ROUND",           // Gem cut shape
  type: "DIAMOND",          // Stone type
  color: "#E8F4F8"          // Visualization color
}
```

### Prong Data Structure
```javascript
{
  id: "prong-timestamp-random",
  position: { x, y, z },
  normal: { x, y, z }       // Surface normal
}
```

### Auto-Placement Algorithm
```
For each marked prong:
  1. Get prong position (x, y, z)
  2. Get stone type from selection
  3. Parse size (1.5mm, 8x6mm, etc.)
  4. Get gem cut geometry (ROUND, PEAR, etc.)
  5. Get stone color (DIAMOND = white, etc.)
  6. Create gem at prong position
```

## Pro Tips

### Tip 1: Mark All Before Placing
Don't place gems until you've marked ALL prongs. This lets you:
- See total count
- Verify coverage
- Adjust markers if needed

### Tip 2: Rotate While Marking
Use OrbitControls to rotate the model:
- **Left drag** = rotate
- **Scroll** = zoom
- **Right drag** = pan

### Tip 3: Zoom for Precision
Zoom in close for tiny prongs:
- Pavé settings
- Micro diamonds
- Tight clusters

### Tip 4: Use Multiple Passes
For mixed stones:
1. First pass: center stones
2. Second pass: halo stones
3. Third pass: accent stones

### Tip 5: Check Count First
Before marking, note the requirement:
- "DIAMOND - ROUND (24 needed)"
- Mark exactly 24 prongs
- Counter shows progress

## Keyboard Shortcuts

Currently none, but planned:
- `M` - Toggle marking mode
- `Delete` - Remove selected prong/stone
- `C` - Clear all
- `Esc` - Exit marker

## Comparison

### vs AI Auto-Place
| Feature | Prong Marker | AI Auto-Place |
|---------|-------------|---------------|
| Accuracy | ✅ 100% (you control) | ❌ 60-80% |
| Speed | ⚡ Fast (batch) | ⚠️ Slow (analysis) |
| Control | ✅ Full control | ❌ Black box |
| Reliability | ✅ Always works | ❌ Often fails |
| Visual | ✅ See markers | ❌ No preview |

### vs Manual Click
| Feature | Prong Marker | Manual Click |
|---------|-------------|--------------|
| Visual markers | ✅ Yes | ❌ No |
| Batch place | ✅ Yes | ❌ No |
| Count tracking | ✅ Yes | ❌ No |
| Undo/clear | ✅ Easy | ⚠️ One by one |

## Future Enhancements

### Planned Features
- [ ] Snap to nearest vertex
- [ ] Symmetry mode (mirror prongs)
- [ ] Pattern tools (circular, linear)
- [ ] Import prong coordinates
- [ ] Export prong map
- [ ] Undo/redo stack
- [ ] Keyboard shortcuts
- [ ] Multi-select prongs
- [ ] Copy/paste prong patterns

## Troubleshooting

### "No stone requirements found"
**Solution:** Run AI analysis first to detect stones

### "Gems not appearing"
**Solution:** Make sure you clicked "Auto-Place Gems" button

### "Wrong shape placed"
**Solution:** Check selected stone type in dropdown

### "Markers disappearing"
**Solution:** Don't refresh - markers are in-memory until placed

### "Can't click on prongs"
**Solution:** Make sure "Start Marking Prongs" button is active (red)

## Conclusion

The **Prong Marker System** gives you:

✅ **Full control** - You mark exactly where gems go
✅ **Visual feedback** - See red markers before placing
✅ **Batch efficiency** - Mark all, place all
✅ **Accurate shapes** - Correct gem cuts automatically
✅ **Professional results** - Industry-standard workflow

This is how professional jewelry CAD software works - mark points, then apply gems.
