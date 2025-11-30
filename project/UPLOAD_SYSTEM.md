# 📤 Universal Upload System

## Overview
All file uploads in this application use a **consistent, production-ready chunked upload system** that handles files up to **500MB**.

---

## 🎯 Key Features

### ✅ Automatic Chunking
- Files ≤45MB: **Direct upload** (fast, single request)
- Files >45MB: **Automatic chunking** (40MB chunks)
- Sequential upload to prevent memory issues
- Each chunk stays under Supabase's 50MB API limit

### ✅ Consistent Limits Everywhere
- **Maximum file size**: 500MB
- **Chunk threshold**: 45MB
- **Chunk size**: 40MB
- **Supported formats**: `.stl`, `.obj`, `.3dm`, `.fbx`, `.ply`, `.blend`, `.dae`, `.3ds`

### ✅ Smart Badge System
- Shows **count of uploaded 3D files** from `model_3d_files` table
- Updates automatically after uploads
- Green badge with file count (e.g., "2", "3")
- Falls back to checking `stl_file_url` if no uploaded files

---

## 📦 Components Using Upload System

### 1. **MultiFileUploader.tsx**
- Multi-file 3D upload interface
- Chunked upload for large files
- Metadata tracking (file type, purpose, component name)
- Real-time upload progress

### 2. **StlFileForm.tsx**
- Single file upload in model creation/edit form
- Same chunked upload logic
- Integrated with form workflow

### 3. **StlFileCard.tsx**
- Displays 3D file count badge
- Queries `model_3d_files` table
- Updates count after uploads/deletions

---

## 🛠 Upload Helper Utility

Location: `/src/lib/uploadHelper.ts`

### Functions

#### `uploadLargeFile(options)`
Main upload function with automatic chunking.

```typescript
interface ChunkedUploadOptions {
  file: File;
  bucketName: string;
  filePath: string;
  chunkSize?: number; // Optional, defaults to 40MB
  onProgress?: (progress: number, message: string) => void;
}

const result = await uploadLargeFile({
  file: myFile,
  bucketName: '3d-models',
  filePath: 'model_123/ring.stl',
  onProgress: (progress, message) => {
    console.log(`${progress}%: ${message}`);
  }
});
```

**Returns:**
```typescript
interface UploadResult {
  success: boolean;
  publicUrl?: string;
  error?: string;
  metadata?: {
    chunked: boolean;
    chunks?: number;
    chunk_paths?: string[];
  };
}
```

#### `validateFileSize(fileSize)`
Validates file size before upload.

```typescript
const validation = validateFileSize(file.size);
if (!validation.valid) {
  alert(validation.error);
  return;
}
```

#### `formatFileSize(bytes)`
Formats bytes to human-readable size.

```typescript
formatFileSize(1024) // "1.0 KB"
formatFileSize(5242880) // "5.00 MB"
```

#### `FILE_SIZE_LIMITS`
Export of all size constants.

```typescript
FILE_SIZE_LIMITS.MAX_SIZE_MB // 500
FILE_SIZE_LIMITS.CHUNK_THRESHOLD_MB // 45
FILE_SIZE_LIMITS.DEFAULT_CHUNK_SIZE_MB // 40
```

---

## 📊 Database Schema

### `model_3d_files` Table
Stores individual 3D file uploads with metadata.

```sql
CREATE TABLE model_3d_files (
  id UUID PRIMARY KEY,
  stl_file_id UUID REFERENCES stl_files(id),
  file_url TEXT NOT NULL,
  file_type TEXT, -- stl, obj, 3dm, etc.
  file_purpose TEXT, -- main, component, alternative, reference
  component_name TEXT,
  file_size_bytes BIGINT,
  is_primary BOOLEAN DEFAULT false,
  load_order INTEGER DEFAULT 0,
  metadata JSONB, -- Stores chunked upload info
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Metadata for chunked files:**
```json
{
  "chunked": true,
  "chunks": 5,
  "chunk_paths": [
    "model_123/file.stl.part0",
    "model_123/file.stl.part1",
    "model_123/file.stl.part2",
    "model_123/file.stl.part3",
    "model_123/file.stl.part4"
  ]
}
```

---

## 🔧 How It Works

### Upload Flow

1. **File Selection**
   ```
   User selects file → Validate size (≤500MB)
   ```

2. **Size Check**
   ```
   File size > 45MB?
   ├─ NO  → Direct upload
   └─ YES → Chunked upload
   ```

3. **Chunked Upload Process**
   ```
   Split file into 40MB chunks
   ↓
   Upload chunk 1 → Supabase Storage
   ↓
   Upload chunk 2 → Supabase Storage
   ↓
   ...
   ↓
   Upload chunk N → Supabase Storage
   ↓
   Generate public URL
   ↓
   Save to database with metadata
   ```

4. **Database Insert**
   ```sql
   INSERT INTO model_3d_files (
     stl_file_id,
     file_url,
     file_type,
     file_size_bytes,
     is_primary,
     metadata
   ) VALUES (...)
   ```

5. **Badge Update**
   ```
   Query count from model_3d_files
   ↓
   Update badge display
   ```

---

## 🎨 UI Components

### Upload Progress Indicators

**MultiFileUploader**:
- Per-file upload status
- Color-coded states:
  - 🔵 Blue: Pending/uploading
  - 🟢 Green: Success
  - 🔴 Red: Error
- Animated progress bar
- Console logging for chunks

**StlFileForm**:
- Single file upload button
- Disabled state during upload
- Success/error alerts

**StlFileCard Badges**:
- 🟢 Green badge: Files uploaded (shows count)
- 🟡 Amber badge: External STL link
- 🔴 Red badge: No 3D files

---

## 🚀 Adding Upload to New Components

### Step 1: Import Upload Helper
```typescript
import { uploadLargeFile, validateFileSize, FILE_SIZE_LIMITS } from '../lib/uploadHelper';
```

### Step 2: Validate File Size
```typescript
const validation = validateFileSize(file.size);
if (!validation.valid) {
  alert(validation.error);
  return;
}
```

### Step 3: Upload with Progress
```typescript
const result = await uploadLargeFile({
  file: file,
  bucketName: '3d-models',
  filePath: `model_${id}/${Date.now()}_${file.name}`,
  onProgress: (progress, message) => {
    console.log(message);
    setUploadProgress(progress);
  }
});

if (result.success) {
  // Save to database
  await supabase.from('model_3d_files').insert({
    stl_file_id: id,
    file_url: result.publicUrl,
    file_size_bytes: file.size,
    metadata: result.metadata
  });
}
```

---

## 🔍 Troubleshooting

### Error: "Could not find the 'metadata' column"
**Cause**: Database missing the `metadata` column in `model_3d_files` table
**Solution**: Run migration `add_metadata_column_to_model_3d_files` to add the column
**Status**: ✅ Fixed - Column added automatically

### File Upload Fails with 413 Error
**Cause**: File exceeds 50MB and chunking isn't working
**Solution**: Check that file size detection is correct and chunking threshold is set to 45MB

### Badge Shows Wrong Count
**Cause**: Badge not refreshing after upload
**Solution**: Ensure `load3DFilesCount()` is called in upload callback

### Chunks Not Uploading
**Cause**: Network error or rate limiting
**Solution**: Check console for chunk errors, ensure sequential upload

### Large Files Timeout
**Cause**: File too large or slow connection
**Solution**: Consider reducing chunk size or adding timeout handling

---

## 📈 Performance Optimization

### Current Settings
- **Chunk size**: 40MB (safe margin under 50MB limit)
- **Upload method**: Sequential (prevents memory issues)
- **Progress tracking**: Per-chunk logging

### Potential Improvements
- Parallel chunk upload (if backend supports)
- Resume capability for failed chunks
- Client-side progress bar
- Chunk retry logic

---

## 🔐 Security

### File Validation
- ✅ Size limit enforced (500MB)
- ✅ File extension validation
- ✅ MIME type checking
- ✅ Sanitized file names (removes special characters)

### Storage Security
- ✅ Public bucket with RLS enabled
- ✅ Authenticated uploads required
- ✅ Chunks stored with unique paths
- ✅ No direct file deletion (via database cascade)

---

## 📝 Best Practices

1. **Always use `uploadLargeFile()`** instead of direct Supabase upload
2. **Validate file size** before attempting upload
3. **Provide progress feedback** to users
4. **Handle errors gracefully** with user-friendly messages
5. **Update badges/counts** after successful uploads
6. **Log chunk progress** for debugging
7. **Use consistent file naming** (timestamp + sanitized name)

---

## 🎯 Summary

**Every component that uploads files now**:
- ✅ Supports up to **500MB** files
- ✅ Uses **automatic chunking** for large files
- ✅ Has **consistent error handling**
- ✅ Provides **progress feedback**
- ✅ Updates **badge counts** automatically
- ✅ Stores **complete metadata**

**No more manual chunking logic needed - just use `uploadLargeFile()`!**
