import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Upload, Image, Link, Sparkles, Wand2, GripVertical, ArrowLeft, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlFile } from '../lib/database.types';
import MultiFileUploader from './MultiFileUploader';
import Model3DFilesViewer from './Model3DFilesViewer';
import { parseJewelryDescription } from '../lib/descriptionParser';
import { useDialog } from '../lib/useDialog';

interface StoneRequirement {
  stone_type: string;
  shape: string;
  quantity: number;
  size: string;
  carat_weight: string;
  position: string;
}

interface Props {
  file: StlFile | null;
  onClose: () => void;
}

function StlFileForm({ file, onClose }: Props) {
  const { showToast } = useDialog();
  const [formData, setFormData] = useState({
    model_number: '',
    barcode: '',
    description: '',
    ring_size: '',
    band_width: '',
    foto1_url: '',
    foto2_url: '',
    foto3_url: '',
    main_stone_shape: '',
    main_stone_count: '',
    main_stone_size: '',
    main_stone_approx_ct: '',
    ceba: '',
    weight_925_silver: '',
    weight_10kt_gold: '',
    weight_14kt_gold: '',
    weight_18kt_gold: '',
    stl_volume_mm3: '',
    is_part_of_set: false,
    set_name: '',
    piece_type: '',
    stl_file_url: '',
    notes: '',
  });

  const [requirements, setRequirements] = useState<StoneRequirement[]>([]);
  const [saving, setSaving] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [showImportSection, setShowImportSection] = useState(true);
  const [importedData, setImportedData] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [showMultiFileUploader, setShowMultiFileUploader] = useState(false);
  const [show3DFilesViewer, setShow3DFilesViewer] = useState(false);
  const [localPhotos, setLocalPhotos] = useState<string[]>([]);
  const [customShapes, setCustomShapes] = useState<{ [key: number]: string }>({});
  const [customStoneTypes, setCustomStoneTypes] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    if (file) {
      setFormData({
        model_number: file.model_number,
        barcode: file.barcode || '',
        description: file.description || '',
        ring_size: file.ring_size || '',
        band_width: file.band_width?.toString() || '',
        foto1_url: file.foto1_url || '',
        foto2_url: file.foto2_url || '',
        foto3_url: file.foto3_url || '',
        main_stone_shape: file.main_stone_shape || '',
        main_stone_count: file.main_stone_count?.toString() || '',
        main_stone_size: file.main_stone_size || '',
        main_stone_approx_ct: file.main_stone_approx_ct?.toString() || '',
        ceba: file.ceba || '',
        weight_925_silver: file.weight_925_silver?.toString() || '',
        weight_10kt_gold: file.weight_10kt_gold?.toString() || '',
        weight_14kt_gold: file.weight_14kt_gold?.toString() || '',
        weight_18kt_gold: file.weight_18kt_gold?.toString() || '',
        stl_volume_mm3: file.stl_volume_mm3?.toString() || '',
        is_part_of_set: file.is_part_of_set || false,
        set_name: file.set_name || '',
        piece_type: file.piece_type || '',
        stl_file_url: file.stl_file_url || '',
        notes: file.notes || '',
      });

      const photoUrls: string[] = [];
      if (Array.isArray(file.photos) && file.photos.length > 0) {
        photoUrls.push(...file.photos.map((p: any) => typeof p === 'string' ? p : p.url));
      } else {
        if (file.foto1_url) photoUrls.push(file.foto1_url);
        if (file.foto2_url) photoUrls.push(file.foto2_url);
        if (file.foto3_url) photoUrls.push(file.foto3_url);
      }
      setLocalPhotos(photoUrls);

      loadRequirements(file.id);
    }
  }, [file]);

  async function loadRequirements(stlFileId: string) {
    const { data } = await supabase
      .from('stl_stone_requirements')
      .select('*')
      .eq('stl_file_id', stlFileId);

    if (data) {
      setRequirements(
        data.map((r) => ({
          stone_type: r.stone_type,
          shape: r.shape,
          quantity: r.quantity,
          size: r.size || '',
          carat_weight: r.carat_weight?.toString() || '',
          position: r.position || '',
        }))
      );
    }
  }

  function addRequirement() {
    setRequirements([
      ...requirements,
      {
        stone_type: '',
        shape: '',
        quantity: 1,
        size: '',
        carat_weight: '',
        position: '',
      },
    ]);
  }

  function removeRequirement(index: number) {
    setRequirements(requirements.filter((_, i) => i !== index));
  }

  function updateRequirement(index: number, field: keyof StoneRequirement, value: string | number) {
    const updated = [...requirements];
    updated[index] = { ...updated[index], [field]: value };
    setRequirements(updated);
  }

  function deletePhoto(index: number) {
    const updated = localPhotos.filter((_, i) => i !== index);
    setLocalPhotos(updated);
  }

  function movePhotoLeft(index: number) {
    if (index === 0) return;
    const updated = [...localPhotos];
    [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
    setLocalPhotos(updated);
  }

  function movePhotoRight(index: number) {
    if (index === localPhotos.length - 1) return;
    const updated = [...localPhotos];
    [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
    setLocalPhotos(updated);
  }

  async function handleImportFromUrl() {
    if (!importUrl) {
      alert('Please enter a URL');
      return;
    }

    setAnalyzing(true);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-stl-url`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: importUrl })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to analyze URL');
      }

      const result = await response.json();

      if (result.success && result.data) {
        const data = result.data;

        setFormData({
          ...formData,
          model_number: data.model_number || formData.model_number,
          description: data.description || formData.description,
          foto1_url: data.foto1_url || formData.foto1_url,
          foto2_url: data.foto2_url || formData.foto2_url,
          foto3_url: data.foto3_url || formData.foto3_url,
          stl_file_url: data.stl_file_url || formData.stl_file_url,
          main_stone_shape: data.main_stone_shape || formData.main_stone_shape,
          main_stone_count: data.main_stone_count?.toString() || formData.main_stone_count,
          main_stone_size: data.main_stone_size || formData.main_stone_size,
          ring_size: data.ring_size || formData.ring_size,
          band_width: data.band_width?.toString() || formData.band_width,
        });

        if (data.stone_requirements && data.stone_requirements.length > 0) {
          setRequirements(data.stone_requirements.map((req: any) => ({
            stone_type: req.stone_type,
            shape: req.shape,
            quantity: req.quantity,
            size: req.size || '',
            carat_weight: '',
            position: req.position || '',
          })));
        }

        setImportedData({
          model_number: data.model_number,
          description: data.description,
          images: [data.foto1_url, data.foto2_url, data.foto3_url].filter(Boolean).length,
          stone_shape: data.main_stone_shape,
          stone_count: data.main_stone_count,
          requirements: data.stone_requirements?.length || 0,
        });

        setShowImportSection(false);

        setTimeout(() => {
          const formElement = document.querySelector('form');
          if (formElement) {
            formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      } else {
        const errorMsg = result.details || result.error || 'Failed to analyze URL';
        alert(`Unable to import from URL:\n\n${errorMsg}\n\nYou can:\n1. Try a different URL\n2. Paste the direct STL file link\n3. Fill the form manually`);
      }
    } catch (error) {
      console.error('Error importing from URL:', error);
      alert('Network error. Please check your connection and try again, or fill the form manually.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileSizeMB = file.size / 1024 / 1024;

    if (file.size > 524288000) {
      alert(`File size exceeds 500MB limit (${fileSizeMB.toFixed(2)}MB). Please upload a smaller file.`);
      return;
    }

    const fileName = file.name.toLowerCase();
    const validExtensions = ['.stl', '.obj', '.3ds', '.fbx', '.dae', '.ply', '.amf', '.3mf'];
    const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));

    if (!hasValidExtension) {
      alert('Please upload a valid 3D model file (.stl, .obj, .3ds, .fbx, etc.)');
      return;
    }

    setUploading(true);
    try {
      const timestamp = Date.now();
      const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filePath = `${timestamp}-${safeName}`;

      console.log(`Uploading ${fileName} (${fileSizeMB.toFixed(2)}MB)...`);

      let publicUrl: string;

      if (fileSizeMB > 45) {
        console.log('Using chunked upload for large file');

        const CHUNK_SIZE = 40 * 1024 * 1024;
        const chunks = Math.ceil(file.size / CHUNK_SIZE);

        for (let i = 0; i < chunks; i++) {
          const start = i * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const chunk = file.slice(start, end);
          const chunkPath = `${filePath}.part${i}`;

          console.log(`Uploading chunk ${i + 1}/${chunks}...`);

          const { error: chunkError } = await supabase.storage
            .from('3d-models')
            .upload(chunkPath, chunk, {
              cacheControl: '3600',
              upsert: false,
              contentType: 'application/octet-stream'
            });

          if (chunkError) throw chunkError;
        }

        const { data: { publicUrl: url } } = supabase.storage
          .from('3d-models')
          .getPublicUrl(`${filePath}.part0`);
        publicUrl = url.replace('.part0', '');
      } else {
        const { data, error } = await supabase.storage
          .from('3d-models')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) throw error;

        const { data: { publicUrl: url } } = supabase.storage
          .from('3d-models')
          .getPublicUrl(filePath);
        publicUrl = url;
      }

      setFormData({ ...formData, stl_file_url: publicUrl });
      alert('3D file uploaded successfully!');
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Error uploading file. Please try again or use a URL instead.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function handleMultiFileUploadComplete() {
    setShowMultiFileUploader(false);
    if (file?.id) {
      const { data } = await supabase
        .from('model_3d_files')
        .select('file_url')
        .eq('stl_file_id', file.id)
        .eq('is_primary', true)
        .maybeSingle();

      if (data?.file_url && !formData.stl_file_url) {
        setFormData({ ...formData, stl_file_url: data.file_url });
      }
    }
  }

  async function handleDelete() {
    if (!file) return;

    const confirmDelete = confirm(
      `Are you sure you want to delete model "${file.model_number}"?\n\nThis will permanently delete:\n- The STL model record\n- All stone requirements\n- This action cannot be undone!`
    );

    if (!confirmDelete) return;

    setSaving(true);
    try {
      const { error: reqError } = await supabase
        .from('stl_stone_requirements')
        .delete()
        .eq('stl_file_id', file.id);

      if (reqError) throw reqError;

      const { error } = await supabase
        .from('stl_files')
        .delete()
        .eq('id', file.id);

      if (error) throw error;

      alert('Model deleted successfully');
      onClose();
    } catch (error) {
      console.error('Error deleting model:', error);
      alert('Error deleting model');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      const stlData = {
        model_number: formData.model_number,
        barcode: formData.barcode || null,
        description: formData.description || null,
        ring_size: formData.ring_size || null,
        band_width: formData.band_width ? parseFloat(formData.band_width) : null,
        foto1_url: formData.foto1_url || null,
        foto2_url: formData.foto2_url || null,
        foto3_url: formData.foto3_url || null,
        photos: localPhotos.length > 0 ? localPhotos : null,
        main_stone_shape: formData.main_stone_shape || null,
        main_stone_count: formData.main_stone_count ? parseInt(formData.main_stone_count) : null,
        main_stone_size: formData.main_stone_size || null,
        main_stone_approx_ct: formData.main_stone_approx_ct ? parseFloat(formData.main_stone_approx_ct) : null,
        ceba: formData.ceba || null,
        weight_925_silver: formData.weight_925_silver ? parseFloat(formData.weight_925_silver) : null,
        weight_10kt_gold: formData.weight_10kt_gold ? parseFloat(formData.weight_10kt_gold) : null,
        weight_14kt_gold: formData.weight_14kt_gold ? parseFloat(formData.weight_14kt_gold) : null,
        weight_18kt_gold: formData.weight_18kt_gold ? parseFloat(formData.weight_18kt_gold) : null,
        stl_volume_mm3: formData.stl_volume_mm3 ? parseFloat(formData.stl_volume_mm3) : null,
        is_part_of_set: formData.is_part_of_set,
        set_name: formData.set_name || null,
        piece_type: formData.piece_type || null,
        stl_file_url: formData.stl_file_url || null,
        notes: formData.notes || null,
      };

      let stlFileId: string;

      if (file) {
        const { error } = await supabase
          .from('stl_files')
          .update({ ...stlData, updated_at: new Date().toISOString() })
          .eq('id', file.id);
        if (error) throw error;
        stlFileId = file.id;

        await supabase.from('stl_stone_requirements').delete().eq('stl_file_id', file.id);
      } else {
        const { data, error } = await supabase
          .from('stl_files')
          .insert([stlData])
          .select()
          .single();
        if (error) throw error;
        stlFileId = data.id;
      }

      if (requirements.length > 0) {
        const reqData = requirements.map((req) => ({
          stl_file_id: stlFileId,
          stone_type: req.stone_type,
          shape: req.shape,
          quantity: req.quantity,
          size: req.size || null,
          carat_weight: req.carat_weight ? parseFloat(req.carat_weight) : null,
          position: req.position || null,
        }));

        const { error } = await supabase.from('stl_stone_requirements').insert(reqData);
        if (error) throw error;
      }

      onClose();
    } catch (error) {
      console.error('Error saving STL file:', error);
      alert('Error saving STL file');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 bg-opacity-50 flex items-start justify-center overflow-y-auto">
      <div className="min-h-screen w-full max-w-5xl p-4 md:p-8">
        <div className="bg-white rounded-lg shadow-2xl border border-slate-200 my-8">
          <div className="sticky top-0 bg-white flex items-center justify-between p-6 border-b border-slate-200 z-10 rounded-t-lg">
            <h2 className="text-xl font-bold text-slate-900">
              {file ? 'Edit 3D Model' : 'Add 3D Model'}
            </h2>
            <button
              onClick={onClose}
              type="button"
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {!file && showImportSection && (
          <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-300 rounded-lg p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Sparkles className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-bold text-blue-900">AI-Powered Import</h3>
            </div>
            <p className="text-sm text-blue-800 mb-4">
              Paste a URL from CGTrader or any jewelry design page. Our AI will automatically extract images and product details, then analyze the design to detect stone requirements. <strong>Note: You'll need to manually upload the 3D file after import.</strong>
            </p>
            <div className="flex space-x-2">
              <div className="flex-1 relative">
                <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400 w-5 h-5" />
                <input
                  type="url"
                  placeholder="https://www.cgtrader.com/3d-print-models/..."
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border-2 border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={handleImportFromUrl}
                disabled={analyzing || !importUrl}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {analyzing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Import & Analyze</span>
                  </>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowImportSection(false)}
              className="mt-2 text-sm text-blue-600 hover:text-blue-800"
            >
              Or fill manually →
            </button>
          </div>
        )}

        {!showImportSection && !file && (
          <button
            type="button"
            onClick={() => setShowImportSection(true)}
            className="w-full py-2 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
          >
            ← Back to AI Import
          </button>
        )}

        {importedData && (
          <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <Sparkles className="w-5 h-5 text-green-600" />
                  <h4 className="font-semibold text-green-900">Successfully Imported!</h4>
                </div>
                <div className="space-y-1 text-sm text-green-800">
                  {importedData.model_number && (
                    <p>✓ Model: <strong>{importedData.model_number}</strong></p>
                  )}
                  {importedData.images > 0 && (
                    <p>✓ Found <strong>{importedData.images} photo{importedData.images > 1 ? 's' : ''}</strong></p>
                  )}
                  {importedData.stone_shape && (
                    <p>✓ Detected stone shape: <strong>{importedData.stone_shape}</strong></p>
                  )}
                  {importedData.stone_count && (
                    <p>✓ Stone count: <strong>{importedData.stone_count}</strong></p>
                  )}
                  {importedData.requirements > 0 && (
                    <p>✓ Added <strong>{importedData.requirements} stone requirement{importedData.requirements > 1 ? 's' : ''}</strong></p>
                  )}
                  <p className="mt-2 text-green-700 font-medium">→ Scroll down to review all imported fields</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImportedData(null)}
                className="text-green-600 hover:text-green-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Model Number (PDF) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., CC-45789"
                value={formData.model_number}
                onChange={(e) => setFormData({ ...formData, model_number: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Type of Item *</label>
              <select
                value={formData.piece_type}
                onChange={(e) => setFormData({ ...formData, piece_type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select type...</option>
                <option value="Ring">Ring</option>
                <option value="Earrings">Earrings</option>
                <option value="Pendant">Pendant</option>
                <option value="Necklace">Necklace</option>
                <option value="Bracelet">Bracelet</option>
                <option value="Brooch">Brooch</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Barcode</label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Ring Size</label>
              <input
                type="text"
                placeholder="e.g., 7, 8, 9"
                value={formData.ring_size}
                onChange={(e) => setFormData({ ...formData, ring_size: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Band Width (mm)</label>
              <input
                type="number"
                step="0.01"
                value={formData.band_width}
                onChange={(e) => setFormData({ ...formData, band_width: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <button
                  type="button"
                  onClick={() => {
                    if (!formData.description) {
                      showToast({ message: 'Please enter a description first', type: 'warning' });
                      return;
                    }
                    const parsed = parseJewelryDescription(formData.description);

                    const updates: any = {};
                    let fieldsUpdated = 0;

                    if (parsed.specifications.ringSize && !formData.ring_size) {
                      updates.ring_size = parsed.specifications.ringSize;
                      fieldsUpdated++;
                    }
                    if (parsed.specifications.bandWidth && !formData.band_width) {
                      updates.band_width = parsed.specifications.bandWidth.toString();
                      fieldsUpdated++;
                    }
                    if (parsed.specifications.ceba && !formData.ceba) {
                      updates.ceba = parsed.specifications.ceba;
                      fieldsUpdated++;
                    }
                    if (parsed.specifications.stlVolume && !formData.stl_volume_mm3) {
                      updates.stl_volume_mm3 = parsed.specifications.stlVolume.toString();
                      fieldsUpdated++;
                    }
                    if (parsed.metalWeights.silver_925 && !formData.weight_925_silver) {
                      updates.weight_925_silver = parsed.metalWeights.silver_925.toString();
                      fieldsUpdated++;
                    }
                    if (parsed.metalWeights.gold_10kt && !formData.weight_10kt_gold) {
                      updates.weight_10kt_gold = parsed.metalWeights.gold_10kt.toString();
                      fieldsUpdated++;
                    }
                    if (parsed.metalWeights.gold_14kt && !formData.weight_14kt_gold) {
                      updates.weight_14kt_gold = parsed.metalWeights.gold_14kt.toString();
                      fieldsUpdated++;
                    }
                    if (parsed.metalWeights.gold_18kt && !formData.weight_18kt_gold) {
                      updates.weight_18kt_gold = parsed.metalWeights.gold_18kt.toString();
                      fieldsUpdated++;
                    }

                    if (parsed.stoneGroups.length > 0) {
                      const mainStone = parsed.stoneGroups[0];
                      if (!formData.main_stone_count) {
                        updates.main_stone_count = mainStone.count.toString();
                        fieldsUpdated++;
                      }
                      if (!formData.main_stone_size) {
                        updates.main_stone_size = mainStone.size;
                        fieldsUpdated++;
                      }

                      const shapeMatch = mainStone.size.match(/(oval|round|emerald|princess|cushion|pear|marquise|square|heart|trillion|baguette|cabochon)/i);
                      const extractedShape = shapeMatch ? shapeMatch[1].toUpperCase() : '';

                      if (extractedShape && !formData.main_stone_shape) {
                        updates.main_stone_shape = extractedShape;
                        fieldsUpdated++;
                      }

                      const newRequirements: StoneRequirement[] = [];
                      parsed.stoneGroups.forEach((stone, index) => {
                        const stoneShapeMatch = stone.size.match(/(oval|round|emerald|princess|cushion|pear|marquise|square|heart|trillion|baguette|cabochon)/i);
                        const shape = stoneShapeMatch ? stoneShapeMatch[1].toUpperCase() : 'ROUND';

                        newRequirements.push({
                          stone_type: 'DIAMOND',
                          shape: shape,
                          quantity: stone.count,
                          size: stone.size,
                          carat_weight: '',
                          position: index === 0 ? 'Center' : `Accent ${index}`
                        });
                      });

                      if (newRequirements.length > 0 && requirements.length === 0) {
                        setRequirements(newRequirements);
                        fieldsUpdated += newRequirements.length;
                      }
                    }

                    if (fieldsUpdated > 0) {
                      setFormData({ ...formData, ...updates });
                      showToast({
                        message: `Auto-filled ${fieldsUpdated} fields from description`,
                        type: 'success',
                        duration: 4000
                      });
                    } else {
                      showToast({
                        message: 'No new data found in description',
                        type: 'info'
                      });
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Wand2 className="w-4 h-4" />
                  Auto-Fill from Description
                </button>
              </div>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                placeholder="Paste detailed description here. System will auto-extract stone counts, sizes, metal weights, etc."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-4">
            <Image className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-900">Photos</h3>
          </div>
          {localPhotos.length > 0 ? (
            <div>
              <p className="text-sm text-slate-600 mb-3">
                {localPhotos.length} photo{localPhotos.length > 1 ? 's' : ''} - Click arrows to reorder, X to delete
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {localPhotos.map((photoUrl: string, index: number) => (
                  <div key={index} className="relative group">
                    <img
                      src={photoUrl}
                      alt={`Photo ${index + 1}`}
                      className="w-full h-40 object-cover rounded-lg border-2 border-slate-300"
                      onError={(e) => {
                        console.error('Failed to load image:', photoUrl);
                        (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="14" dy="100" dx="50"%3EImage Failed%3C/text%3E%3C/svg%3E';
                      }}
                    />
                    <span className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded font-bold">
                      #{index + 1}
                    </span>

                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => movePhotoLeft(index)}
                        disabled={index === 0}
                        className={`p-2 bg-white rounded-full shadow-lg transition-all ${
                          index === 0
                            ? 'opacity-30 cursor-not-allowed'
                            : 'hover:bg-blue-500 hover:text-white'
                        }`}
                        title="Move left"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deletePhoto(index)}
                        className="p-2 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-all"
                        title="Delete photo"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => movePhotoRight(index)}
                        disabled={index === localPhotos.length - 1}
                        className={`p-2 bg-white rounded-full shadow-lg transition-all ${
                          index === localPhotos.length - 1
                            ? 'opacity-30 cursor-not-allowed'
                            : 'hover:bg-blue-500 hover:text-white'
                        }`}
                        title="Move right"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Photo 1 URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.foto1_url}
                  onChange={(e) => setFormData({ ...formData, foto1_url: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {formData.foto1_url && (
                  <img src={formData.foto1_url} alt="Photo 1" className="mt-2 w-full h-24 object-cover rounded" />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Photo 2 URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.foto2_url}
                  onChange={(e) => setFormData({ ...formData, foto2_url: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {formData.foto2_url && (
                  <img src={formData.foto2_url} alt="Photo 2" className="mt-2 w-full h-24 object-cover rounded" />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Photo 3 URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.foto3_url}
                  onChange={(e) => setFormData({ ...formData, foto3_url: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {formData.foto3_url && (
                  <img src={formData.foto3_url} alt="Photo 3" className="mt-2 w-full h-24 object-cover rounded" />
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-semibold text-green-900 mb-4">Main Stone Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Shape</label>
              <input
                type="text"
                placeholder="e.g., OVAL, ROUND"
                value={formData.main_stone_shape}
                onChange={(e) => setFormData({ ...formData, main_stone_shape: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2"># Count</label>
              <input
                type="number"
                min="0"
                placeholder="e.g., 1, 5"
                value={formData.main_stone_count}
                onChange={(e) => setFormData({ ...formData, main_stone_count: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Size</label>
              <input
                type="text"
                placeholder="e.g., 5*3.20*1.50mm"
                value={formData.main_stone_size}
                onChange={(e) => setFormData({ ...formData, main_stone_size: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Approx CT</label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g., 1.32"
                value={formData.main_stone_approx_ct}
                onChange={(e) => setFormData({ ...formData, main_stone_approx_ct: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <h3 className="font-semibold text-orange-900 mb-4">Dimensions & Weight</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">CEBA (Dimensions)</label>
              <input
                type="text"
                placeholder="Measurements"
                value={formData.ceba}
                onChange={(e) => setFormData({ ...formData, ceba: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">.925 Silver Weight</label>
              <input
                type="number"
                step="0.001"
                placeholder="grams"
                value={formData.weight_925_silver}
                onChange={(e) => setFormData({ ...formData, weight_925_silver: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">10kt Gold Weight</label>
              <input
                type="number"
                step="0.001"
                placeholder="grams"
                value={formData.weight_10kt_gold}
                onChange={(e) => setFormData({ ...formData, weight_10kt_gold: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">14kt Gold Weight</label>
              <input
                type="number"
                step="0.001"
                placeholder="grams"
                value={formData.weight_14kt_gold}
                onChange={(e) => setFormData({ ...formData, weight_14kt_gold: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">18kt Gold Weight</label>
              <input
                type="number"
                step="0.001"
                placeholder="grams"
                value={formData.weight_18kt_gold}
                onChange={(e) => setFormData({ ...formData, weight_18kt_gold: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">STL Volume (mm³)</label>
              <input
                type="number"
                step="0.001"
                placeholder="cubic millimeters"
                value={formData.stl_volume_mm3}
                onChange={(e) => setFormData({ ...formData, stl_volume_mm3: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
          <h3 className="font-semibold text-slate-900 mb-4 flex items-center">
            Set Information
          </h3>

          <div className="space-y-4">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_part_of_set"
                checked={formData.is_part_of_set}
                onChange={(e) => setFormData({ ...formData, is_part_of_set: e.target.checked })}
                className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500"
              />
              <label htmlFor="is_part_of_set" className="ml-2 text-sm font-medium text-slate-700">
                This piece is part of a set
              </label>
            </div>

            {formData.is_part_of_set && (
              <div className="pl-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Set Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Wedding Set 2024"
                    value={formData.set_name}
                    onChange={(e) => setFormData({ ...formData, set_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Upload className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-slate-900">3D Files</h3>
            </div>
          </div>

          {/* Action Buttons */}
          {file?.id && (
            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                type="button"
                onClick={() => setShowMultiFileUploader(true)}
                className="flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-sm hover:shadow-md font-semibold text-sm"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Files</span>
              </button>
              <button
                type="button"
                onClick={() => setShow3DFilesViewer(true)}
                className="flex items-center justify-center space-x-2 px-4 py-3 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-all shadow-sm hover:shadow-md font-semibold text-sm"
              >
                <Image className="w-4 h-4" />
                <span>View Files</span>
              </button>
            </div>
          )}

          {!file?.id && (
            <p className="text-sm text-slate-600 mb-4 italic">
              Save the model first to upload 3D files
            </p>
          )}

          {/* URL Input (alternative) */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-blue-300"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-blue-50 text-slate-500">OR</span>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">3D File URL</label>
            <input
              type="url"
              placeholder="Paste a direct URL to your 3D model file"
              value={formData.stl_file_url}
              onChange={(e) => setFormData({ ...formData, stl_file_url: e.target.value })}
              className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
            <p className="text-xs text-slate-500 mt-2">
              Paste a link from Google Drive, Dropbox, OneDrive, or use the Model Scraper for CGTrader imports
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Additional Stone Requirements</h3>
            <button
              type="button"
              onClick={addRequirement}
              className="flex items-center space-x-1 px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Stone</span>
            </button>
          </div>

          <div className="space-y-4">
            {requirements.map((req, index) => (
              <div key={index} className="p-4 bg-slate-50 rounded-lg space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">Stone {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeRequirement(index)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Stone Type *
                    </label>
                    {req.stone_type === 'CUSTOM' || customStoneTypes[index] ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          required
                          placeholder="Enter custom stone type..."
                          value={customStoneTypes[index] || ''}
                          onChange={(e) => {
                            setCustomStoneTypes({ ...customStoneTypes, [index]: e.target.value });
                            updateRequirement(index, 'stone_type', e.target.value);
                          }}
                          className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newCustomTypes = { ...customStoneTypes };
                            delete newCustomTypes[index];
                            setCustomStoneTypes(newCustomTypes);
                            updateRequirement(index, 'stone_type', '');
                          }}
                          className="text-xs text-blue-600 hover:text-blue-800"
                        >
                          ← Back to dropdown
                        </button>
                      </div>
                    ) : (
                      <select
                        required
                        value={req.stone_type}
                        onChange={(e) => {
                          if (e.target.value === 'CUSTOM') {
                            setCustomStoneTypes({ ...customStoneTypes, [index]: '' });
                            updateRequirement(index, 'stone_type', '');
                          } else {
                            updateRequirement(index, 'stone_type', e.target.value);
                          }
                        }}
                        className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="">Select stone type...</option>
                        <option value="DIAMOND">Diamond</option>
                        <option value="RUBY">Ruby</option>
                        <option value="SAPPHIRE">Sapphire</option>
                        <option value="EMERALD">Emerald</option>
                        <option value="AQUAMARINE">Aquamarine</option>
                        <option value="AMETHYST">Amethyst</option>
                        <option value="CITRINE">Citrine</option>
                        <option value="GARNET">Garnet</option>
                        <option value="PERIDOT">Peridot</option>
                        <option value="TOPAZ">Topaz</option>
                        <option value="TOURMALINE">Tourmaline</option>
                        <option value="TANZANITE">Tanzanite</option>
                        <option value="OPAL">Opal</option>
                        <option value="TURQUOISE">Turquoise</option>
                        <option value="PEARL">Pearl</option>
                        <option value="ONYX">Onyx</option>
                        <option value="JADE">Jade</option>
                        <option value="LAPIS_LAZULI">Lapis Lazuli</option>
                        <option value="MOONSTONE">Moonstone</option>
                        <option value="MORGANITE">Morganite</option>
                        <option value="CUBIC_ZIRCONIA">Cubic Zirconia (CZ)</option>
                        <option value="MOISSANITE">Moissanite</option>
                        <option value="CUSTOM" className="font-semibold text-blue-600">➕ Add New Stone Type...</option>
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Shape *
                    </label>
                    {req.shape === 'CUSTOM' || customShapes[index] ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          required
                          placeholder="Enter custom shape..."
                          value={customShapes[index] || ''}
                          onChange={(e) => {
                            setCustomShapes({ ...customShapes, [index]: e.target.value });
                            updateRequirement(index, 'shape', e.target.value);
                          }}
                          className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newCustomShapes = { ...customShapes };
                            delete newCustomShapes[index];
                            setCustomShapes(newCustomShapes);
                            updateRequirement(index, 'shape', '');
                          }}
                          className="text-xs text-blue-600 hover:text-blue-800"
                        >
                          ← Back to dropdown
                        </button>
                      </div>
                    ) : (
                      <select
                        required
                        value={req.shape}
                        onChange={(e) => {
                          if (e.target.value === 'CUSTOM') {
                            setCustomShapes({ ...customShapes, [index]: '' });
                            updateRequirement(index, 'shape', '');
                          } else {
                            updateRequirement(index, 'shape', e.target.value);
                          }
                        }}
                        className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="">Select shape...</option>
                        <option value="ROUND">Round Brilliant</option>
                        <option value="PRINCESS">Princess</option>
                        <option value="CUSHION">Cushion</option>
                        <option value="EMERALD">Emerald Cut</option>
                        <option value="ASSCHER">Asscher</option>
                        <option value="OVAL">Oval</option>
                        <option value="PEAR">Pear</option>
                        <option value="MARQUISE">Marquise</option>
                        <option value="HEART">Heart</option>
                        <option value="RADIANT">Radiant</option>
                        <option value="BAGUETTE">Baguette</option>
                        <option value="TRILLION">Trillion</option>
                        <option value="ROSE">Rose Cut</option>
                        <option value="BRIOLETTE">Briolette</option>
                        <option value="HALF_MOON">Half Moon</option>
                        <option value="KITE">Kite</option>
                        <option value="OCTAGON">Octagon</option>
                        <option value="CABOCHON">Cabochon</option>
                        <option value="CUSTOM" className="font-semibold text-blue-600">➕ Add New Cut...</option>
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Quantity *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={req.quantity}
                      onChange={(e) => updateRequirement(index, 'quantity', parseInt(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Size</label>
                    <input
                      type="text"
                      placeholder="e.g., 1.6mm * 4mm"
                      value={req.size}
                      onChange={(e) => updateRequirement(index, 'size', e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Carat Weight
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      placeholder="e.g., 0.25"
                      value={req.carat_weight}
                      onChange={(e) => updateRequirement(index, 'carat_weight', e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Position</label>
                    <input
                      type="text"
                      placeholder="e.g., Center"
                      value={req.position}
                      onChange={(e) => updateRequirement(index, 'position', e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="sticky bottom-0 bg-white flex space-x-3 pt-4 pb-2 border-t border-slate-200 rounded-b-lg">
          {file && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 font-medium flex items-center space-x-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? 'Saving...' : file ? 'Update Model' : 'Create Model'}
          </button>
        </div>
      </form>
        </div>
      </div>

      {/* Multi-File Uploader Modal */}
      {showMultiFileUploader && file?.id && (
        <MultiFileUploader
          stlFileId={file.id}
          onClose={handleMultiFileUploadComplete}
        />
      )}

      {/* 3D Files Viewer Modal */}
      {show3DFilesViewer && file?.id && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">Uploaded 3D Files</h2>
              <button
                onClick={() => setShow3DFilesViewer(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6 text-slate-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <Model3DFilesViewer
                stlFileId={file.id}
                onFilesChanged={() => {}}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StlFileForm;
