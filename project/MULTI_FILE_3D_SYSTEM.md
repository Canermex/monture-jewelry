# Multi-File 3D Model & Stone Mapping System

## 🎯 System Overview

A comprehensive 3D jewelry model management system that supports multiple file formats, multi-component models, and three different stone detection methods.

---

## 📁 Database Architecture

### **1. `model_3d_files` Table**
Stores multiple 3D files per jewelry model with various formats and purposes.

**Key Features:**
- **Multiple formats**: `.stl`, `.obj`, `.3dm`, `.fbx`, `.blend`, `.ply`
- **Multi-part models**: Supports rings with separate head/shank files
- **Primary file selection**: Mark one file as default for quick loading
- **Load ordering**: Define assembly order for multi-component models

**File Purposes:**
- `main` - Complete model in one file
- `component` - Part of multi-component model (head, shank, prongs)
- `alternative` - Different format of same model
- `reference` - Reference mesh for comparison

### **2. `stone_mappings` Table**
Stores detected/mapped stone positions for 3D visualization.

**Detection Methods:**
1. **`AI_GEOMETRY`** - Analyze 3D mesh to find cavities/seats
2. **`MANUAL`** - User clicks on 3D model to place stones
3. **`PHOTO_ANALYSIS`** - Project from 2D photo stone detection to 3D

**Stored Data Per Stone:**
- 3D position (x, y, z)
- Rotation angles (x, y, z)
- Stone shape (round, oval, emerald, etc.)
- Stone dimensions (size, depth in mm)
- Confidence score (for AI detection)
- Verification status (user confirmed)

### **3. `stl_files` Table Updates**
Added fields to support new system:
- `has_multiple_files` - Boolean flag
- `primary_file_format` - Quick reference to format
- `stone_mapping_status` - Tracks mapping progress

---

## 🔄 Workflow Examples

### **Example 1: Single STL File (Current System)**
```
Model: "Simple Band Ring"
├── stl_files.stl_file_url → "ring.stl"
└── has_multiple_files: false
```

### **Example 2: Multiple Formats**
```
Model: "Diamond Solitaire"
├── model_3d_files:
│   ├── file1.stl (is_primary: true, purpose: main)
│   ├── file1.obj (purpose: alternative)
│   └── file1.3dm (purpose: alternative)
└── has_multiple_files: true
```

### **Example 3: Multi-Component Model**
```
Model: "Engagement Ring"
├── model_3d_files:
│   ├── ring_head.stl (load_order: 1, component_name: "head")
│   ├── ring_shank.stl (load_order: 2, component_name: "shank")
│   ├── prongs.stl (load_order: 3, component_name: "prongs")
│   └── complete.obj (is_primary: true, purpose: main)
└── has_multiple_files: true
```

### **Example 4: With Stone Mapping**
```
Model: "Pave Ring"
├── model_3d_files:
│   └── pave_ring.stl (is_primary: true)
├── stone_mappings: (50 stones)
│   ├── Stone #1: {x: 0, y: 2.5, z: 0, shape: "round", size: 1.5mm}
│   ├── Stone #2: {x: 1.2, y: 2.5, z: 0.8, shape: "round", size: 1.5mm}
│   └── ... (48 more)
└── stone_mapping_status: "VERIFIED"
```

---

## 🎨 Three Stone Mapping Methods

### **Option A: AI Geometry Detection**
**How it works:**
1. Load STL geometry
2. Analyze mesh for "pocket" or "seat" patterns
3. Detect cavities where stones would sit
4. Calculate center point and dimensions
5. Estimate stone shape from cavity shape

**Pros:**
- Fully automatic
- Works with any STL

**Cons:**
- Complex algorithm
- May miss non-standard settings
- Requires good geometry

**Implementation:**
```typescript
// Analyze geometry to find stone seats
const stoneSets = analyzeGeometryForStones(geometry);
// Returns: [{position, size, shape, confidence}]
```

### **Option B: Manual Click-to-Place**
**How it works:**
1. User opens 3D viewer
2. Enable "Stone Mapping Mode"
3. User clicks on model where stones are
4. System records 3D coordinates
5. User inputs stone details (shape, size)

**Pros:**
- 100% accurate
- User has full control
- Simple to implement

**Cons:**
- Manual effort required
- Time-consuming for many stones

**Implementation:**
```typescript
// Raycasting to detect click position on mesh
const intersects = raycaster.intersectObject(mesh);
const position = intersects[0].point;
// Save to stone_mappings table
```

### **Option C: Photo Analysis Projection**
**How it works:**
1. Use existing `analyze-jewelry-images` AI detection
2. Get 2D stone positions from photos
3. Project 2D coordinates to 3D mesh surface
4. Use multiple photo angles for triangulation
5. Refine positions with depth estimation

**Pros:**
- Leverages existing AI
- Fast for models with good photos
- Can detect shape/size from photos

**Cons:**
- Requires quality photos
- Projection accuracy varies
- May need manual refinement

**Implementation:**
```typescript
// Get stone data from photos
const stoneGroups = file.stone_groups;
// Project to 3D using camera angles
const mappings = project2DTo3D(stoneGroups, geometry, cameraInfo);
```

---

## 🚀 Upload Workflow

### **UI Flow:**
1. User clicks "Add 3D Files" in model edit form
2. Multi-file upload dialog appears
3. User selects multiple files (STL, OBJ, 3DM, etc.)
4. For each file, user specifies:
   - File purpose (main/component/alternative)
   - Component name (if multi-part)
   - Primary file checkbox
5. Files upload to Supabase Storage
6. Records saved to `model_3d_files` table
7. `stl_files.has_multiple_files` = true

### **File Organization in Storage:**
```
3d-models/
├── model_12345_main.stl
├── model_12345_head.stl
├── model_12345_shank.stl
├── model_12345_alt.obj
└── model_12345_ref.3dm
```

---

## 🎬 3D Viewer Features

### **Multi-File Loading:**
```typescript
// Load all files for a model
const files = await loadModel3DFiles(modelId);

// Load primary file
const primary = files.find(f => f.is_primary);

// Load by load_order for multi-part assembly
const components = files
  .filter(f => f.file_purpose === 'component')
  .sort((a, b) => a.load_order - b.load_order);
```

### **Format Support:**
- `.stl` - STLLoader (already implemented)
- `.obj` - OBJLoader
- `.3dm` - Rhino3dmLoader
- `.fbx` - FBXLoader
- `.ply` - PLYLoader

### **Stone Visualization:**
```typescript
// Load stone mappings
const stones = await loadStoneMappings(modelId);

// Render each stone as gem geometry
stones.forEach(stone => {
  const gem = createGemGeometry(stone.stone_shape, stone.stone_size_mm);
  gem.position.set(stone.position_x, stone.position_y, stone.position_z);
  gem.rotation.set(stone.rotation_x, stone.rotation_y, stone.rotation_z);
  scene.add(gem);
});
```

### **Interactive Stone Colors:**
```typescript
// User selects stone #15
const selectedStone = stones[15];

// Change color
selectedStone.material.color.set(userSelectedColor);

// Can change each stone individually
```

---

## 🎯 Implementation Status

- ✅ Database schema created
- ✅ TypeScript types updated
- ⏳ Multi-file upload form
- ⏳ Enhanced 3D viewer
- ⏳ Stone mapping methods
- ⏳ Stone visualization
- ⏳ Individual stone controls

---

## 📝 Next Steps

1. **Update StlFileForm** - Add multi-file upload UI
2. **Create Advanced3DViewer** - Support multiple formats
3. **Implement Stone Mapping UI** - Three methods in one interface
4. **Create Gem Library** - Realistic gem shapes/materials
5. **Stone Color Controls** - Individual stone customization
6. **Testing** - Verify all workflows
