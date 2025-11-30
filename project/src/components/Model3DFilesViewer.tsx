import { useState, useEffect } from 'react';
import { File, Download, Trash2, Star, Eye, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Model3DFile } from '../lib/database.types';

interface Props {
  stlFileId: string;
  onFilesChanged?: () => void;
}

function Model3DFilesViewer({ stlFileId, onFilesChanged }: Props) {
  const [files, setFiles] = useState<Model3DFile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFiles();
  }, [stlFileId]);

  async function loadFiles() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('model_3d_files')
        .select('*')
        .eq('stl_file_id', stlFileId)
        .order('load_order', { ascending: true });

      if (error) throw error;
      setFiles(data || []);
    } catch (error) {
      console.error('Error loading 3D files:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(fileId: string) {
    if (!confirm('Delete this 3D file?')) return;

    try {
      const { error } = await supabase
        .from('model_3d_files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;

      await loadFiles();
      onFilesChanged?.();
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Error deleting file');
    }
  }

  async function handleSetPrimary(fileId: string) {
    try {
      await supabase
        .from('model_3d_files')
        .update({ is_primary: false })
        .eq('stl_file_id', stlFileId);

      await supabase
        .from('model_3d_files')
        .update({ is_primary: true })
        .eq('id', fileId);

      await loadFiles();
      onFilesChanged?.();
    } catch (error) {
      console.error('Error setting primary:', error);
      alert('Error updating primary file');
    }
  }

  function getFileIcon(fileType: string) {
    const iconClass = "w-5 h-5";
    switch (fileType.toLowerCase()) {
      case 'stl': return <Package className={`${iconClass} text-blue-600`} />;
      case 'obj': return <Package className={`${iconClass} text-green-600`} />;
      case '3dm': return <Package className={`${iconClass} text-purple-600`} />;
      case 'fbx': return <Package className={`${iconClass} text-orange-600`} />;
      default: return <File className={`${iconClass} text-slate-600`} />;
    }
  }

  function getPurposeLabel(purpose: string | null) {
    const labels: Record<string, string> = {
      'main': 'Complete Model',
      'component': 'Component Part',
      'alternative': 'Alternative Format',
      'reference': 'Reference Only'
    };
    return labels[purpose || 'main'] || purpose || 'Unknown';
  }

  function formatFileSize(bytes: number | null) {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  if (loading) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-center space-x-2 text-slate-500">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-slate-500"></div>
          <span>Loading 3D files...</span>
        </div>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center">
        <Package className="w-12 h-12 text-slate-400 mx-auto mb-2" />
        <p className="text-slate-600">No 3D files uploaded yet</p>
        <p className="text-sm text-slate-500 mt-1">
          Use the "Upload 3D Files" button to add models
        </p>
      </div>
    );
  }

  const primaryFile = files.find(f => f.is_primary);
  const componentFiles = files.filter(f => !f.is_primary && f.file_purpose === 'component');
  const alternativeFiles = files.filter(f => !f.is_primary && (f.file_purpose === 'alternative' || f.file_purpose === 'reference' || f.file_purpose === 'main'));

  return (
    <div className="space-y-4">
      {primaryFile && (
        <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-3">
            <Star className="w-5 h-5 text-blue-600 fill-blue-600" />
            <h4 className="font-semibold text-blue-900">Primary File</h4>
          </div>
          <div className="bg-white rounded-lg p-3 border border-blue-200">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 flex-1 min-w-0">
                {getFileIcon(primaryFile.file_type)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-slate-900 text-sm uppercase">
                      .{primaryFile.file_type}
                    </span>
                    <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                      {getPurposeLabel(primaryFile.file_purpose)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {formatFileSize(primaryFile.file_size_bytes)}
                  </p>
                  {primaryFile.notes && (
                    <p className="text-xs text-slate-600 mt-2">{primaryFile.notes}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2 ml-3">
                <a
                  href={primaryFile.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                  title="Open file"
                >
                  <Eye className="w-4 h-4" />
                </a>
                <a
                  href={primaryFile.file_url}
                  download
                  className="p-2 text-green-600 hover:bg-green-100 rounded transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => handleDelete(primaryFile.id)}
                  className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {componentFiles.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-3">
            <Package className="w-5 h-5 text-green-600" />
            <h4 className="font-semibold text-green-900">
              Component Parts ({componentFiles.length})
            </h4>
          </div>
          <div className="space-y-2">
            {componentFiles.map(file => (
              <div key={file.id} className="bg-white rounded-lg p-3 border border-green-200">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1 min-w-0">
                    {getFileIcon(file.file_type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-slate-900 text-sm">
                          {file.component_name || 'Unnamed Component'}
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded uppercase">
                          .{file.file_type}
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">
                          Order: {file.load_order}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {formatFileSize(file.file_size_bytes)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-3">
                    <button
                      onClick={() => handleSetPrimary(file.id)}
                      className="p-2 text-amber-600 hover:bg-amber-100 rounded transition-colors"
                      title="Set as primary"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                    <a
                      href={file.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                      title="Open file"
                    >
                      <Eye className="w-4 h-4" />
                    </a>
                    <a
                      href={file.file_url}
                      download
                      className="p-2 text-green-600 hover:bg-green-100 rounded transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => handleDelete(file.id)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {alternativeFiles.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-3">
            <File className="w-5 h-5 text-slate-600" />
            <h4 className="font-semibold text-slate-900">
              Alternative Formats ({alternativeFiles.length})
            </h4>
          </div>
          <div className="space-y-2">
            {alternativeFiles.map(file => (
              <div key={file.id} className="bg-white rounded-lg p-3 border border-slate-200">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1 min-w-0">
                    {getFileIcon(file.file_type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-slate-900 text-sm uppercase">
                          .{file.file_type}
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                          {getPurposeLabel(file.file_purpose)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {formatFileSize(file.file_size_bytes)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-3">
                    <button
                      onClick={() => handleSetPrimary(file.id)}
                      className="p-2 text-amber-600 hover:bg-amber-100 rounded transition-colors"
                      title="Set as primary"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                    <a
                      href={file.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                      title="Open file"
                    >
                      <Eye className="w-4 h-4" />
                    </a>
                    <a
                      href={file.file_url}
                      download
                      className="p-2 text-green-600 hover:bg-green-100 rounded transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => handleDelete(file.id)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs text-slate-500 text-center">
        Total files: {files.length} •
        Total size: {formatFileSize(files.reduce((sum, f) => sum + (f.file_size_bytes || 0), 0))}
      </div>
    </div>
  );
}

export default Model3DFilesViewer;
