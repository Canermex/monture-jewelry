import { useState } from 'react';
import { Upload, X, File, Check, AlertCircle, Archive } from 'lucide-react';
import { supabase } from '../lib/supabase';
import JSZip from 'jszip';

interface FileUploadItem {
  file: File;
  fileType: string;
  filePurpose: string;
  componentName: string;
  isPrimary: boolean;
  loadOrder: number;
  uploading: boolean;
  uploaded: boolean;
  error: string | null;
  url: string | null;
}

interface Props {
  stlFileId: string;
  onFilesUploaded: () => void;
  onClose: () => void;
}

const VALID_EXTENSIONS = ['.stl', '.obj', '.3dm', '.fbx', '.ply', '.blend', '.dae', '.3ds'];
const ARCHIVE_EXTENSIONS = ['.zip', '.rar'];
const FILE_PURPOSES = [
  { value: 'main', label: 'Main Model (Complete)' },
  { value: 'component', label: 'Component (Part of multi-piece)' },
  { value: 'alternative', label: 'Alternative Format' },
  { value: 'reference', label: 'Reference Only' }
];

function MultiFileUploader({ stlFileId, onFilesUploaded, onClose }: Props) {
  const [uploadItems, setUploadItems] = useState<FileUploadItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);

  async function handleFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    await processFiles(files);
    event.target.value = '';
  }

  async function processFiles(files: File[], isFromArchive = false) {
    const validatedItems: FileUploadItem[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const fileName = file.name.toLowerCase();
      const archiveExt = ARCHIVE_EXTENSIONS.find(e => fileName.endsWith(e));

      if (archiveExt && !isFromArchive) {
        if (archiveExt === '.rar') {
          errors.push(`${file.name}: RAR files are not yet supported. Please use ZIP format instead.`);
          continue;
        }

        setExtracting(true);
        try {
          console.log(`Extracting ZIP archive: ${file.name}`);
          const zip = new JSZip();
          const contents = await zip.loadAsync(file);

          const extractedFiles: File[] = [];

          for (const [filename, zipEntry] of Object.entries(contents.files)) {
            if (zipEntry.dir) continue;

            const lowerName = filename.toLowerCase();
            const ext = VALID_EXTENSIONS.find(e => lowerName.endsWith(e));

            if (ext) {
              const blob = await zipEntry.async('blob');
              const extractedFile = new File([blob], filename.split('/').pop() || filename, { type: 'application/octet-stream' });
              extractedFiles.push(extractedFile);
              console.log(`Extracted: ${filename} (${(extractedFile.size / 1024 / 1024).toFixed(2)}MB)`);
            }
          }

          if (extractedFiles.length === 0) {
            errors.push(`${file.name}: No 3D model files found in archive`);
          } else {
            console.log(`Successfully extracted ${extractedFiles.length} files from ${file.name}`);

            for (const extractedFile of extractedFiles) {
              const ext = VALID_EXTENSIONS.find(e => extractedFile.name.toLowerCase().endsWith(e));
              if (ext) {
                const currentIndex = uploadItems.length + validatedItems.length;
                validatedItems.push({
                  file: extractedFile,
                  fileType: ext.replace('.', ''),
                  filePurpose: currentIndex === 0 ? 'main' : 'alternative',
                  componentName: '',
                  isPrimary: currentIndex === 0,
                  loadOrder: currentIndex,
                  uploading: false,
                  uploaded: false,
                  error: null,
                  url: null
                });
              }
            }
          }
        } catch (error: any) {
          console.error('Error extracting ZIP:', error);
          errors.push(`${file.name}: Failed to extract archive - ${error.message}`);
        } finally {
          setExtracting(false);
        }
        continue;
      }

      const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
      console.log(`File: ${file.name}, Size: ${fileSizeMB}MB (${file.size} bytes)`);

      if (file.size > 524288000) {
        errors.push(`${file.name}: exceeds 500MB limit (${fileSizeMB}MB)`);
        continue;
      }

      const ext = VALID_EXTENSIONS.find(e => fileName.endsWith(e)) || '';

      if (!ext) {
        errors.push(`${file.name}: unsupported file type`);
        continue;
      }

      const currentIndex = uploadItems.length + validatedItems.length;
      validatedItems.push({
        file,
        fileType: ext.replace('.', ''),
        filePurpose: currentIndex === 0 ? 'main' : 'alternative',
        componentName: '',
        isPrimary: currentIndex === 0,
        loadOrder: currentIndex,
        uploading: false,
        uploaded: false,
        error: null,
        url: null
      });
    }

    setUploadItems(prev => [...prev, ...validatedItems]);

    if (errors.length > 0) {
      alert(`Some files were skipped:\n\n${errors.join('\n')}`);
    }
  }

  function updateItem(index: number, updates: Partial<FileUploadItem>) {
    setUploadItems(items =>
      items.map((item, i) => i === index ? { ...item, ...updates } : item)
    );
  }

  function removeItem(index: number) {
    setUploadItems(items => items.filter((_, i) => i !== index));
  }

  function setPrimary(index: number) {
    setUploadItems(items =>
      items.map((item, i) => ({ ...item, isPrimary: i === index }))
    );
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!uploading) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  async function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (uploading) return;

    const files = Array.from(e.dataTransfer.files);
    await processFiles(files);
  }

  async function handleUploadAll() {
    if (uploadItems.length === 0) return;

    setUploading(true);

    // Reset any existing primary flags for this model
    const hasPrimaryInUpload = uploadItems.some(item => item.isPrimary);
    if (hasPrimaryInUpload) {
      await supabase
        .from('model_3d_files')
        .update({ is_primary: false })
        .eq('stl_file_id', stlFileId);
    }

    for (let i = 0; i < uploadItems.length; i++) {
      const item = uploadItems[i];
      if (item.uploaded) continue;

      updateItem(i, { uploading: true, error: null });

      try {
        const timestamp = Date.now();
        const safeName = item.file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filePath = `model_${stlFileId}/${timestamp}_${safeName}`;
        const fileSizeMB = item.file.size / 1024 / 1024;

        console.log(`Uploading ${item.file.name} (${fileSizeMB.toFixed(2)}MB) to ${filePath}`);

        let publicUrl: string;

        if (fileSizeMB > 45) {
          console.log('Using chunked upload for large file (>45MB)');

          const CHUNK_SIZE = 40 * 1024 * 1024;
          const chunks = Math.ceil(item.file.size / CHUNK_SIZE);

          console.log(`Splitting ${item.file.name} into ${chunks} chunks of ~40MB each`);

          const chunkFiles: { path: string; index: number }[] = [];

          for (let chunkIndex = 0; chunkIndex < chunks; chunkIndex++) {
            const start = chunkIndex * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, item.file.size);
            const chunk = item.file.slice(start, end);
            const chunkPath = `${filePath}.part${chunkIndex}`;
            const chunkSizeMB = (chunk.size / 1024 / 1024).toFixed(2);

            console.log(`Uploading chunk ${chunkIndex + 1}/${chunks} (${chunkSizeMB}MB)...`);

            const { error: chunkError } = await supabase.storage
              .from('3d-models')
              .upload(chunkPath, chunk, {
                cacheControl: '3600',
                upsert: false,
                contentType: 'application/octet-stream'
              });

            if (chunkError) {
              console.error(`Chunk ${chunkIndex} upload failed:`, chunkError);
              throw new Error(`Chunk ${chunkIndex + 1}/${chunks} failed: ${chunkError.message}`);
            }

            chunkFiles.push({ path: chunkPath, index: chunkIndex });
            console.log(`✓ Chunk ${chunkIndex + 1}/${chunks} uploaded successfully`);
          }

          console.log('All chunks uploaded successfully');

          const firstChunkPath = chunkFiles[0].path;
          const { data: { publicUrl: url } } = supabase.storage
            .from('3d-models')
            .getPublicUrl(firstChunkPath);

          publicUrl = url.replace('.part0', '');

          const { error: dbError } = await supabase
            .from('model_3d_files')
            .insert({
              stl_file_id: stlFileId,
              file_url: publicUrl,
              file_type: item.fileType,
              file_purpose: item.filePurpose,
              component_name: item.componentName || null,
              file_size_bytes: item.file.size,
              is_primary: item.isPrimary,
              load_order: item.loadOrder,
              metadata: {
                chunked: true,
                chunks: chunkFiles.length,
                chunk_paths: chunkFiles.map(c => c.path)
              }
            });

          if (dbError) throw dbError;

          console.log(`✅ Chunked file ${item.file.name} uploaded and saved successfully`);

          updateItem(i, {
            uploading: false,
            uploaded: true,
            url: publicUrl
          });

          continue;
        } else {
          const { data, error: uploadError } = await supabase.storage
            .from('3d-models')
            .upload(filePath, item.file, {
              cacheControl: '3600',
              upsert: false,
              contentType: item.file.type || 'application/octet-stream'
            });

          if (uploadError) {
            console.error('Storage upload error:', uploadError);
            throw uploadError;
          }

          const { data: { publicUrl: url } } = supabase.storage
            .from('3d-models')
            .getPublicUrl(filePath);
          publicUrl = url;
        }

        const { error: dbError } = await supabase
          .from('model_3d_files')
          .insert({
            stl_file_id: stlFileId,
            file_url: publicUrl,
            file_type: item.fileType,
            file_purpose: item.filePurpose,
            component_name: item.componentName || null,
            file_size_bytes: item.file.size,
            is_primary: item.isPrimary,
            load_order: item.loadOrder
          });

        if (dbError) throw dbError;

        updateItem(i, {
          uploading: false,
          uploaded: true,
          url: publicUrl
        });

      } catch (error: any) {
        console.error('Upload error for', item.file.name, ':', error);
        console.error('Error details:', JSON.stringify(error, null, 2));

        let errorMessage = error.message || 'Upload failed';
        if (error.error) errorMessage = error.error;
        if (error.statusCode) errorMessage += ` (Status: ${error.statusCode})`;

        updateItem(i, {
          uploading: false,
          error: errorMessage
        });
      }
    }

    const primaryFile = uploadItems.find(item => item.isPrimary && item.uploaded);
    if (primaryFile) {
      await supabase
        .from('stl_files')
        .update({
          has_multiple_files: uploadItems.length > 1,
          primary_file_format: primaryFile.fileType,
          stl_file_url: primaryFile.url
        })
        .eq('id', stlFileId);
    }

    setUploading(false);

    const allSuccess = uploadItems.every(item => item.uploaded);
    if (allSuccess) {
      setTimeout(() => {
        onFilesUploaded();
        onClose();
      }, 1000);
    }
  }

  const hasFiles = uploadItems.length > 0;
  const allUploaded = hasFiles && uploadItems.every(item => item.uploaded);
  const hasErrors = uploadItems.some(item => item.error);

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Upload Multiple 3D Files</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">📦 Multi-File Support</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>✓ Upload multiple formats for the same model (.stl, .obj, .3dm, .fbx, etc.)</li>
              <li>✓ Upload ZIP archives - files will be auto-extracted</li>
              <li>✓ Upload separate components (ring head + shank)</li>
              <li>✓ System will use primary file and fallback to alternatives if needed</li>
              <li>✓ Up to 500MB per file (large files auto-chunked)</li>
            </ul>
          </div>

          <div>
            <label className="block">
              <input
                type="file"
                multiple
                accept=".stl,.obj,.3dm,.fbx,.ply,.blend,.dae,.3ds,.zip,.rar,application/zip,application/x-zip-compressed,application/x-rar-compressed"
                onChange={handleFilesSelected}
                disabled={uploading || extracting}
                className="hidden"
              />
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
                  uploading || extracting
                    ? 'border-slate-300 bg-slate-50 cursor-not-allowed'
                    : isDragging
                    ? 'border-blue-500 bg-blue-100 scale-105'
                    : 'border-blue-300 hover:border-blue-400 hover:bg-blue-50'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                {extracting ? (
                  <>
                    <Archive className="w-12 h-12 text-blue-500 mx-auto mb-3 animate-pulse" />
                    <p className="text-lg font-medium text-slate-700">
                      Extracting archive files...
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="w-12 h-12 text-blue-500 mx-auto mb-3" />
                    <p className="text-lg font-medium text-slate-700">
                      Click to select 3D files or drag and drop
                    </p>
                    <p className="text-sm text-slate-500 mt-2">
                      Supports: {VALID_EXTENSIONS.join(', ')}, .zip • Max 500MB per file
                    </p>
                  </>
                )}
              </div>
            </label>
          </div>

          {hasFiles && (
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">
                Files to Upload ({uploadItems.length})
              </h3>

              {uploadItems.map((item, index) => (
                <div
                  key={index}
                  className={`border-2 rounded-lg p-4 ${
                    item.uploaded
                      ? 'border-green-300 bg-green-50'
                      : item.error
                      ? 'border-red-300 bg-red-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 mt-1">
                      {item.uploaded ? (
                        <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                          <Check className="w-6 h-6 text-white" />
                        </div>
                      ) : item.error ? (
                        <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                          <AlertCircle className="w-6 h-6 text-white" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <File className="w-6 h-6 text-blue-600" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{item.file.name}</p>
                          <p className="text-sm text-slate-500">
                            {(item.file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        {!item.uploaded && !item.uploading && (
                          <button
                            onClick={() => removeItem(index)}
                            className="ml-2 p-1 text-red-600 hover:bg-red-100 rounded"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {item.error && (
                        <div className="mb-3 p-2 bg-red-100 border border-red-300 rounded text-sm text-red-800">
                          {item.error}
                        </div>
                      )}

                      {item.uploading && (
                        <div className="mb-3">
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
                          </div>
                        </div>
                      )}

                      {!item.uploaded && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              File Purpose
                            </label>
                            <select
                              value={item.filePurpose}
                              onChange={(e) => updateItem(index, { filePurpose: e.target.value })}
                              disabled={item.uploading}
                              className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {FILE_PURPOSES.map(purpose => (
                                <option key={purpose.value} value={purpose.value}>
                                  {purpose.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {item.filePurpose === 'component' && (
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">
                                Component Name
                              </label>
                              <input
                                type="text"
                                placeholder="e.g., head, shank, prongs"
                                value={item.componentName}
                                onChange={(e) => updateItem(index, { componentName: e.target.value })}
                                disabled={item.uploading}
                                className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Load Order
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={item.loadOrder}
                              onChange={(e) => updateItem(index, { loadOrder: parseInt(e.target.value) || 0 })}
                              disabled={item.uploading}
                              className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>

                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              id={`primary-${index}`}
                              checked={item.isPrimary}
                              onChange={() => setPrimary(index)}
                              disabled={item.uploading}
                              className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor={`primary-${index}`} className="ml-2 text-sm text-slate-700">
                              Primary File
                            </label>
                          </div>
                        </div>
                      )}

                      {item.uploaded && (
                        <div className="text-sm text-green-700 font-medium">
                          ✓ Uploaded successfully
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-6 bg-slate-50">
          <div className="flex items-center justify-between">
            <button
              onClick={onClose}
              disabled={uploading || extracting}
              className="px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors font-medium disabled:opacity-50"
            >
              {allUploaded ? 'Close' : 'Cancel'}
            </button>

            {allUploaded ? (
              <button
                onClick={onClose}
                className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center space-x-2"
              >
                <Check className="w-5 h-5" />
                <span>All Done!</span>
              </button>
            ) : (
              <button
                onClick={handleUploadAll}
                disabled={!hasFiles || uploading || extracting}
                className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    <span>Upload {uploadItems.length} File{uploadItems.length !== 1 ? 's' : ''}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {hasErrors && !uploading && (
            <p className="mt-3 text-sm text-red-600 text-center">
              Some files failed to upload. Please try again or remove failed items.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default MultiFileUploader;
