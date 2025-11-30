# Manual Stone Placement - Training Mode

## Overview
Click-to-place stone editor that lets you manually mark stone positions on your 3D model. Perfect for training data and when automatic detection doesn't work perfectly.

---

## 🎯 Why Manual Placement?

### Problems with Auto-Detection:
- ❌ Blinking/flickering stones
- ❌ Incorrect positions
- ❌ Wrong stone counts
- ❌ Complex designs hard to auto-detect

### Manual Mode Benefits:
- ✅ **You control everything** - Click exactly where stones should be
- ✅ **Perfect accuracy** - Mark the exact position you want
- ✅ **Training data** - Create examples for AI to learn from
- ✅ **Any complexity** - Handle complex designs easily
- ✅ **No blinking** - Stable, single-click placement

---

## 🚀 How To Use

### Step 1: Open Customizer
1. Go to your STL file
2. Click **"Customize in 3D"**
3. See two options: "AI Auto-Detect" and "Place Stones Manually"

### Step 2: Enter Manual Mode
1. Click **"Place Stones Manually"** (green button)
2. The interface switches to manual placement mode
3. You see the 3D model on the left, controls on the right

### Step 3: Configure Stone Settings
**Before clicking, set:**
- **Shape**: Round, Pear, Princess, Emerald, Oval, or Marquise
- **Size**: Use slider (0.3mm - 3.0mm)
- **Color**: Pick from 7 gemstone colors
- **Group Name**: e.g., "Center Stone", "Halo", "Band Accents"

### Step 4: Enable Placement Mode
1. Click **"Enable Placement Mode"** button (turns blue)
2. Your cursor becomes a crosshair over the model
3. Ready to place!

### Step 5: Click to Place Stones
1. **Click anywhere on the 3D model**
2. A stone appears exactly where you clicked!
3. The stone:
   - Uses your chosen shape, size, and color
   - Gets added to the group you named
   - Orients to the surface normal (stands perpendicular)

### Step 6: Repeat
- Keep clicking to add more stones
- Change settings between clicks to add different types
- Create multiple groups with different properties

### Step 7: Manage Stones
- **Click any stone** in 3D → Selects it (floats and glows)
- **Delete Selected** → Removes the selected stone
- **Clear All** → Removes all stones (with confirmation)
- **View list** → See all placed stones at bottom of panel

### Step 8: Save
1. Click **"Save Stone Mapping"** (green button)
2. Stones are saved to database
3. Mode switches back to normal view
4. You can now see and customize the stones!

---

## 🎨 Interface Guide

### Left Side: 3D Viewer
- **Model**: Your jewelry in 3D
- **Stones**: Placed stones appear as gemstones
- **Cursor**: Crosshair when placement mode is ON
- **Counter**: Shows "X stones placed"
- **Indicator**: Blue banner when in placement mode

### Right Side: Control Panel

#### 1. Placement Controls (Top)
- **Enable/Disable Button**: Toggle placement mode
- **Shape Selector**: 6 shape buttons in 2x3 grid
- **Size Slider**: Adjust stone size with live preview
- **Color Picker**: 7 gemstone color options
- **Group Name Field**: Text input for grouping

#### 2. Selected Stone Info (Middle)
- Shows details when you click a stone
- Group, Shape, Size, Color
- Only visible when stone is selected

#### 3. Actions (Lower)
- **Save Stone Mapping**: Save to database
- **Export as JSON**: Download backup file
- **Import from JSON**: Load previous work

#### 4. Stone List (Bottom)
- Scrollable list of all placed stones
- Click to select a stone
- Shows group name and shape
- Color indicator dot

---

## 💡 Tips & Tricks

### For Best Results

**1. Plan Your Groups**
- Decide groups before starting: "Center", "Halo", "Band Left", "Band Right"
- Use consistent naming
- One type of stone per group

**2. Start with Center Stones**
- Place main/center stones first
- Then halos
- Then accents
- Work from center outward

**3. Use Size Appropriately**
- Center stones: 1.5mm - 3.0mm
- Halo stones: 0.8mm - 1.2mm
- Accent stones: 0.5mm - 0.8mm

**4. Rotate Model Often**
- Use mouse to rotate between placements
- View from multiple angles
- Zoom in for precision

**5. Group Strategically**
- Same stones = same group
- Example: All halo diamonds in "Halo" group
- Later you can change all at once!

### Common Workflows

**Simple Ring (1 center + halo)**
1. Set: Shape=Round, Size=2.0, Group="Center Stone"
2. Enable placement, click center
3. Change: Size=0.8, Group="Halo"
4. Click around center in circle (~12 clicks)
5. Save!

**Band with Side Stones**
1. Place center stone
2. Set: Size=0.6, Group="Left Band"
3. Click along left side (5-6 stones)
4. Set: Group="Right Band"
5. Click along right side (5-6 stones)
6. Save!

**Complex Designs**
- Work section by section
- Save frequently (exports JSON)
- Use import to restore if needed

---

## 🔧 Technical Details

### How Clicking Works
1. You click on the model surface
2. System detects:
   - 3D point where ray hit
   - Surface normal at that point
3. Stone is created:
   - Position = click point
   - Orientation = perpendicular to surface
   - Properties = your current settings

### Stone Geometry
- **Round**: Perfect sphere
- **Pear**: Stretched sphere (0.8× scale)
- **Princess/Emerald**: Box shape
- **Oval**: Stretched sphere (0.9× scale)
- **Marquise**: Compressed sphere (0.7× scale)

### Materials
- Transparent (85% opacity)
- Light transmission
- Reflective (clearcoat)
- Color from your selection
- Glows when selected

### Data Storage
Stones saved as:
```json
{
  "id": "unique_id",
  "position": {"x": 0, "y": 0, "z": 0},
  "normal": {"x": 0, "y": 1, "z": 0},
  "shape": "ROUND",
  "size": 1.0,
  "color": "#FFFFFF",
  "groupName": "Center Stone"
}
```

Converted to groups on save:
```json
{
  "type": "Center Stone",
  "stoneType": "DIAMOND",
  "shape": "ROUND",
  "count": 1,
  "estimatedSize": "1.0mm",
  "position": "Manual",
  "confidence": 1.0,
  "color": "#FFFFFF",
  "stones": [...]
}
```

---

## 🎯 Use Cases

### 1. Training Data for AI
- Place stones manually on several models
- Export the data
- Use as training examples
- Teach AI what "correct" looks like

### 2. Complex Designs
- Unique stone arrangements
- Asymmetric patterns
- Custom layouts
- Artistic pieces

### 3. Correction/Refinement
- Start with AI auto-detect
- Switch to manual mode
- Add missing stones
- Remove incorrect ones
- Fine-tune positions

### 4. Prototyping
- Test different stone arrangements
- Try various group layouts
- Experiment with sizes
- Preview before manufacturing

### 5. Customer Customization
- Let customers place their own stones
- Interactive design experience
- Real-time visualization
- Save custom configs

---

## 🚨 Troubleshooting

### "Placement Mode" button doesn't work
- Make sure you're not in AI analysis mode
- Refresh the page
- Try closing and reopening customizer

### Can't click on model
- Check that placement mode is **ON** (button is blue)
- Make sure you're clicking the model, not empty space
- Try zooming in closer

### Stones appear in wrong spot
- This is where your click actually hit
- Rotate model to see the exact surface you clicked
- Click more carefully on flat surfaces
- Zoom in for better precision

### Stone is wrong orientation
- Orientation follows surface normal
- On curved surfaces, this is expected
- Stone will be perpendicular to surface at that point

### Can't see placed stones
- Zoom out (scroll wheel)
- Rotate view
- Check stone counter - maybe none placed yet
- Try different camera angle

### Lost my work
- Use "Export as JSON" regularly
- Saves backup file
- Can import later
- Browser may have autosaved

---

## 📊 Keyboard Shortcuts

Currently mouse-based. Future shortcuts:
- `Space` - Toggle placement mode
- `Delete` - Remove selected stone
- `Ctrl+Z` - Undo last placement
- `Ctrl+S` - Save mapping

---

## 🔮 Future Enhancements

Planned features:
- [ ] Drag to move stones
- [ ] Duplicate stone
- [ ] Mirror placement (left/right)
- [ ] Snap to grid
- [ ] Circular array tool
- [ ] Linear array tool
- [ ] Measurement tools
- [ ] Stone count per group display
- [ ] Undo/redo
- [ ] Copy/paste stones

---

## 💾 Export/Import

### Export Format (JSON)
```json
[
  {
    "id": "stone_123456",
    "position": { "x": 0, "y": 5, "z": 0 },
    "normal": { "x": 0, "y": 1, "z": 0 },
    "shape": "ROUND",
    "size": 1.0,
    "color": "#FFFFFF",
    "groupName": "Center Stone"
  },
  ...
]
```

### Use Cases for Export:
- **Backup**: Save before experimenting
- **Share**: Send to colleagues
- **Version Control**: Track changes over time
- **Training Data**: Collect examples for AI
- **Templates**: Reuse on similar models

---

## ✅ Checklist: Creating Your First Manual Mapping

- [ ] Open 3D Customizer
- [ ] Click "Place Stones Manually"
- [ ] Set stone shape (e.g., Round)
- [ ] Set stone size (e.g., 1.0mm)
- [ ] Pick color (e.g., Diamond white)
- [ ] Enter group name (e.g., "Center Stone")
- [ ] Click "Enable Placement Mode"
- [ ] Click on model where you want stone
- [ ] See stone appear!
- [ ] Repeat for more stones
- [ ] Change settings for different groups
- [ ] Click "Save Stone Mapping"
- [ ] See success!

---

## 🎓 Learning Path

### Beginner
1. Place 1 center stone
2. Save and view
3. Understand the process

### Intermediate
1. Place center + 10 halo stones
2. Use different groups
3. Try different shapes/sizes

### Advanced
1. Full ring with 50+ stones
2. Multiple groups
3. Complex arrangements
4. Export/import workflows

### Expert
1. Create training data sets
2. Multiple model configurations
3. Template development
4. Advanced techniques

---

## 🏆 Success!

You now have **complete manual control** over stone placement!

This solves the automatic detection problems:
- ✅ No blinking - stones stay where you put them
- ✅ Perfect accuracy - you control exact positions
- ✅ Any complexity - handle any design
- ✅ Training data - create examples for AI
- ✅ Professional results - every time

**Go create beautiful stone mappings!** 💎✨
