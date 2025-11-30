import { supabase } from './supabase';

interface ChunkedUploadOptions {
  file: File;
  bucketName: string;
  filePath: string;
  chunkSize?: number;
  onProgress?: (progress: number, message: string) => void;
}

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

const MAX_FILE_SIZE = 524288000;
const CHUNK_THRESHOLD = 47185920;
const DEFAULT_CHUNK_SIZE = 41943040;

export async function uploadLargeFile(options: ChunkedUploadOptions): Promise<UploadResult> {
  const {
    file,
    bucketName,
    filePath,
    chunkSize = DEFAULT_CHUNK_SIZE,
    onProgress
  } = options;

  const fileSizeMB = file.size / 1024 / 1024;

  if (file.size > MAX_FILE_SIZE) {
    return {
      success: false,
      error: `File size exceeds 500MB limit (${fileSizeMB.toFixed(2)}MB)`
    };
  }

  try {
    onProgress?.(0, `Uploading ${file.name} (${fileSizeMB.toFixed(2)}MB)...`);

    if (file.size > CHUNK_THRESHOLD) {
      onProgress?.(5, 'Using chunked upload for large file');

      const chunks = Math.ceil(file.size / chunkSize);
      const chunkFiles: { path: string; index: number }[] = [];

      for (let i = 0; i < chunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const chunk = file.slice(start, end);
        const chunkPath = `${filePath}.part${i}`;
        const chunkSizeMB = (chunk.size / 1024 / 1024).toFixed(2);

        const progress = Math.round(((i + 1) / chunks) * 90);
        onProgress?.(progress, `Uploading chunk ${i + 1}/${chunks} (${chunkSizeMB}MB)...`);

        const { error: chunkError } = await supabase.storage
          .from(bucketName)
          .upload(chunkPath, chunk, {
            cacheControl: '3600',
            upsert: false,
            contentType: 'application/octet-stream'
          });

        if (chunkError) {
          throw new Error(`Chunk ${i + 1}/${chunks} failed: ${chunkError.message}`);
        }

        chunkFiles.push({ path: chunkPath, index: i });
        console.log(`✓ Chunk ${i + 1}/${chunks} uploaded successfully`);
      }

      onProgress?.(95, 'All chunks uploaded successfully');

      const firstChunkPath = chunkFiles[0].path;
      const { data: { publicUrl } } = supabase.storage
        .from(bucketName)
        .getPublicUrl(firstChunkPath);

      const finalUrl = publicUrl.replace('.part0', '');

      onProgress?.(100, 'Upload complete');

      return {
        success: true,
        publicUrl: finalUrl,
        metadata: {
          chunked: true,
          chunks: chunkFiles.length,
          chunk_paths: chunkFiles.map(c => c.path)
        }
      };
    } else {
      onProgress?.(20, 'Uploading file...');

      const { data, error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type || 'application/octet-stream'
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath);

      onProgress?.(100, 'Upload complete');

      return {
        success: true,
        publicUrl,
        metadata: {
          chunked: false
        }
      };
    }
  } catch (error: any) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error.message || 'Upload failed'
    };
  }
}

export function validateFileSize(fileSize: number): { valid: boolean; error?: string } {
  const fileSizeMB = fileSize / 1024 / 1024;

  if (fileSize > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds 500MB limit (${fileSizeMB.toFixed(2)}MB)`
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

export const FILE_SIZE_LIMITS = {
  MAX_SIZE: MAX_FILE_SIZE,
  MAX_SIZE_MB: 500,
  CHUNK_THRESHOLD: CHUNK_THRESHOLD,
  CHUNK_THRESHOLD_MB: 45,
  DEFAULT_CHUNK_SIZE: DEFAULT_CHUNK_SIZE,
  DEFAULT_CHUNK_SIZE_MB: 40
};
