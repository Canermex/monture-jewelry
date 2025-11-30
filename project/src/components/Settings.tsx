import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Building2, Users, Settings as SettingsIcon, UserCircle, TrendingUp, FileSpreadsheet, Link, Upload, Loader2, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import BusinessSettings from './BusinessSettings';
import UsersManager from './UsersManager';
import NotificationDialog from './NotificationDialog';

interface Supplier {
  id: string;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  supplier_type: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

interface Workshop {
  id: string;
  name: string;
  contact_person: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  specialties: string[] | null;
  capacity: string | null;
  lead_time_days: number | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

type TabType = 'suppliers' | 'workshops' | 'users' | 'general' | 'templates';

function URLFileUploader() {
  const [fileUrl, setFileUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [uploadMessage, setUploadMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = { current: null as HTMLInputElement | null };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const parseDate = (dateStr: string): string | null => {
    if (!dateStr || !dateStr.trim()) return null;

    const cleaned = dateStr.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
      return cleaned;
    }

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(cleaned)) {
      const [day, month, year] = cleaned.split('/');
      return `${year}-${month}-${day}`;
    }

    if (/^\d{2}-\d{2}-\d{4}$/.test(cleaned)) {
      const [day, month, year] = cleaned.split('-');
      return `${year}-${month}-${day}`;
    }

    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(cleaned)) {
      const [day, month, year] = cleaned.split('/');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    return null;
  };

  const parseCSV = (text: string) => {
    const lines = text.trim().split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) throw new Error('CSV file must have at least a header row and one data row');

    const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'));
    const stones = [];

    console.log('CSV Headers found:', headers);

    const validDbFields = [
      'queen_id', 'fecha_alta', 'fecha_baja', 'fecha_taller', 'referans', 'barcode',
      'stone_type', 'shape', 'size', 'color', 'clarity', 'carat_weight', 'quantity',
      'photo_url', 'price_per_ct', 'total_price', 'notes', 'status',
      'size_length', 'size_width', 'size_depth', 'treatment', 'origin',
      'certificate', 'certificate_number', 'photo1_url', 'photo2_url',
      'photo3_url', 'photo4_url', 'source_url'
    ];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);

      const stone: any = {};
      headers.forEach((header, index) => {
        if (index < values.length && values[index]) {
          stone[header] = values[index];
        }
      });

      const stoneType =
        stone.stone_type || stone.type || stone.stone || stone.gemstone ||
        stone.item || stone.product || stone.name || stone.title;

      if (stoneType && stoneType.trim()) {
        const statusValue = stone.status ? stone.status.toUpperCase() : 'AVAILABLE';
        const validStatuses = ['AVAILABLE', 'RESERVED', 'USED', 'ON_HAND'];
        const finalStatus = validStatuses.includes(statusValue) ? statusValue : 'AVAILABLE';

        const newStone: any = {
          stone_type: stoneType.trim(),
          status: finalStatus,
        };

        if (stone.queen_id) newStone.queen_id = stone.queen_id;
        if (stone.referans) newStone.referans = stone.referans;
        if (stone.barcode) newStone.barcode = stone.barcode;
        if (stone.shape || stone.cut) newStone.shape = stone.shape || stone.cut;

        const sizeText = stone.size || stone.dimensions || stone.dimension;
        if (sizeText) {
          newStone.size = sizeText;

          const dimensionPattern = /(\d+\.?\d*)\s*[x×*]\s*(\d+\.?\d*)\s*[x×*]?\s*(\d+\.?\d*)?/i;
          const match = String(sizeText).match(dimensionPattern);
          if (match) {
            const length = parseFloat(match[1]);
            const width = parseFloat(match[2]);
            const depth = match[3] ? parseFloat(match[3]) : null;

            if (!isNaN(length)) newStone.size_length = length;
            if (!isNaN(width)) newStone.size_width = width;
            if (depth && !isNaN(depth)) newStone.size_depth = depth;
          }
        }

        if (stone.color || stone.colour) newStone.color = stone.color || stone.colour;
        if (stone.clarity || stone.grade) newStone.clarity = stone.clarity || stone.grade;
        if (stone.treatment) newStone.treatment = stone.treatment;
        if (stone.origin) newStone.origin = stone.origin;
        if (stone.certificate) newStone.certificate = stone.certificate;
        if (stone.certificate_number) newStone.certificate_number = stone.certificate_number;

        if (stone.carat_weight || stone.carat || stone.weight || stone.ct) {
          const caratValue = parseFloat(String(stone.carat_weight || stone.carat || stone.weight || stone.ct).replace(/[^0-9.]/g, ''));
          if (!isNaN(caratValue)) newStone.carat_weight = caratValue;
        }

        if (stone.quantity || stone.qty || stone.amount) {
          const qtyValue = parseInt(String(stone.quantity || stone.qty || stone.amount).replace(/[^0-9]/g, ''));
          newStone.quantity = !isNaN(qtyValue) && qtyValue > 0 ? qtyValue : 1;
        } else {
          newStone.quantity = 1;
        }

        if (stone.price_per_ct || stone.price_per_carat || stone.price) {
          const priceValue = parseFloat(String(stone.price_per_ct || stone.price_per_carat || stone.price).replace(/[^0-9.]/g, ''));
          if (!isNaN(priceValue)) newStone.price_per_ct = priceValue;
        }

        if (stone.total_price || stone.total || stone.cost) {
          const totalValue = parseFloat(String(stone.total_price || stone.total || stone.cost).replace(/[^0-9.]/g, ''));
          if (!isNaN(totalValue)) newStone.total_price = totalValue;
        }

        if (stone.size_length || stone.length) {
          const lengthValue = parseFloat(String(stone.size_length || stone.length).replace(/[^0-9.]/g, ''));
          if (!isNaN(lengthValue)) newStone.size_length = lengthValue;
        }
        if (stone.size_width || stone.width) {
          const widthValue = parseFloat(String(stone.size_width || stone.width).replace(/[^0-9.]/g, ''));
          if (!isNaN(widthValue)) newStone.size_width = widthValue;
        }
        if (stone.size_depth || stone.depth || stone.height) {
          const depthValue = parseFloat(String(stone.size_depth || stone.depth || stone.height).replace(/[^0-9.]/g, ''));
          if (!isNaN(depthValue)) newStone.size_depth = depthValue;
        }

        if (stone.notes || stone.description || stone.desc || stone.comments) {
          newStone.notes = stone.notes || stone.description || stone.desc || stone.comments;
        }

        if (stone.photo_url || stone.image_url || stone.image || stone.photo || stone.picture) {
          newStone.photo_url = stone.photo_url || stone.image_url || stone.image || stone.photo || stone.picture;
        }
        if (stone.photo1_url) newStone.photo1_url = stone.photo1_url;
        if (stone.photo2_url) newStone.photo2_url = stone.photo2_url;
        if (stone.photo3_url) newStone.photo3_url = stone.photo3_url;
        if (stone.photo4_url) newStone.photo4_url = stone.photo4_url;

        if (stone.source_url || stone.url || stone.link) {
          newStone.source_url = stone.source_url || stone.url || stone.link;
        }

        if (stone.fecha_alta) {
          const parsedDate = parseDate(stone.fecha_alta);
          if (parsedDate) newStone.fecha_alta = parsedDate;
        }
        if (stone.fecha_baja) {
          const parsedDate = parseDate(stone.fecha_baja);
          if (parsedDate) newStone.fecha_baja = parsedDate;
        }
        if (stone.fecha_taller) {
          const parsedDate = parseDate(stone.fecha_taller);
          if (parsedDate) newStone.fecha_taller = parsedDate;
        }

        stones.push(newStone);
        console.log(`Parsed stone ${i}:`, newStone);
      }
    }

    console.log(`Total stones parsed: ${stones.length}`);
    return stones;
  };

  const processFile = async (file: File) => {
    const filename = file.name;
    const fileExtension = filename.split('.').pop()?.toLowerCase();

    if (fileExtension === 'csv') {
      const text = await file.text();
      console.log('=== CSV FILE CONTENT (first 500 chars) ===');
      console.log(text.substring(0, 500));
      console.log('=== END CSV PREVIEW ===');

      let stones;
      try {
        stones = parseCSV(text);
      } catch (parseError: any) {
        console.error('CSV Parse Error:', parseError);
        throw new Error(`CSV parsing error: ${parseError.message}`);
      }

      console.log('=== PARSED STONES ===');
      console.log(`Total stones parsed: ${stones.length}`);
      console.log('First stone:', stones[0]);
      console.log('=== END PARSED STONES ===');

      if (stones.length === 0) {
        throw new Error('No valid stone data found. Make sure your CSV has a header row with at least one column that identifies the stone (like "stone_type", "type", "name", etc.)');
      }

      console.log('=== ATTEMPTING DATABASE INSERT ===');
      const { data, error } = await supabase
        .from('loose_stones')
        .insert(stones)
        .select();

      if (error) {
        console.error('Database error details:', error);
        console.error('Error code:', error.code);
        console.error('Error details:', error.details);
        console.error('Error hint:', error.hint);
        throw new Error(`Database error: ${error.message}`);
      }

      console.log('=== DATABASE INSERT SUCCESS ===');
      console.log('Inserted data:', data);

      setSuccess(true);
      setUploadMessage(`Successfully imported ${stones.length} stone${stones.length !== 1 ? 's' : ''} into inventory!`);
    } else if (fileExtension === 'stl') {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('filePath', `uploads/${Date.now()}-${filename}`);
      formData.append('bucketName', '3d-models');

      const uploadResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-large-file`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: formData,
        }
      );

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to upload file');
      }

      const result = await uploadResponse.json();
      console.log('File uploaded:', result);
      setSuccess(true);
      setUploadMessage(`STL file "${filename}" uploaded successfully to 3D Library!`);
    } else {
      throw new Error('Unsupported file type. Please use CSV or STL files.');
    }
  };

  const handleUrlUpload = async () => {
    if (!fileUrl.trim()) {
      setError('Please enter a valid URL');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess(false);
    setUploadMessage('');

    try {
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch file from URL. Make sure it\'s a direct file link.');
      }

      const blob = await response.blob();
      const filename = fileUrl.split('/').pop()?.split('?')[0] || 'imported-file';
      const file = new File([blob], filename, { type: blob.type });

      await processFile(file);
      setFileUrl('');
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to process file from URL');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploading(true);
    setError('');
    setSuccess(false);
    setUploadMessage('');

    try {
      await processFile(file);
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to process file');
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-lg p-8 transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400'
        }`}
      >
        <input
          ref={(el) => fileInputRef.current = el}
          type="file"
          accept=".csv,.stl"
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />

        <div className="text-center">
          <Upload className={`w-12 h-12 mx-auto mb-3 ${
            isDragging ? 'text-blue-500' : 'text-slate-400'
          }`} />
          <h4 className="text-sm font-semibold text-slate-900 mb-1">
            {isDragging ? 'Drop file here' : 'Drag & drop your file here'}
          </h4>
          <p className="text-xs text-slate-500 mb-3">or</p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? 'Uploading...' : 'Browse Files'}
          </button>
          <p className="text-xs text-slate-500 mt-3">
            Supports: <strong>STL</strong> (3D models) and <strong>CSV</strong> (data imports)
          </p>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-300"></div>
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="px-2 bg-white text-slate-500">OR IMPORT FROM URL</span>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="url"
            value={fileUrl}
            onChange={(e) => {
              setFileUrl(e.target.value);
              setError('');
              setSuccess(false);
              setUploadMessage('');
            }}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && fileUrl.trim()) {
                handleUrlUpload();
              }
            }}
            placeholder="Paste direct file URL (e.g., https://example.com/model.stl)"
            className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            disabled={uploading}
          />
        </div>
        <button
          onClick={handleUrlUpload}
          disabled={uploading || !fileUrl.trim()}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm whitespace-nowrap"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              Import URL
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm">
          <X className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && uploadMessage && (
        <div className="flex items-start gap-2 p-3 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{uploadMessage}</span>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
        <h5 className="text-xs font-semibold text-blue-900 mb-2">CSV Format for Stone Imports</h5>
        <p className="text-xs text-blue-800 mb-2">
          Your CSV should have headers in the first row. Supported columns include:
        </p>
        <div className="grid grid-cols-3 gap-2 text-xs text-blue-800">
          <div><strong>stone_type</strong> (required)</div>
          <div><strong>shape</strong></div>
          <div><strong>size</strong> (e.g., 6x4x2.2mm)</div>
          <div><strong>size_length</strong> (mm)</div>
          <div><strong>size_width</strong> (mm)</div>
          <div><strong>size_depth</strong> (mm)</div>
          <div><strong>color</strong></div>
          <div><strong>clarity</strong></div>
          <div><strong>carat_weight</strong></div>
          <div><strong>quantity</strong></div>
          <div><strong>price_per_ct</strong></div>
          <div><strong>total_price</strong></div>
          <div><strong>treatment</strong></div>
          <div><strong>origin</strong></div>
          <div><strong>certificate</strong></div>
          <div><strong>certificate_number</strong></div>
          <div><strong>photo_url</strong></div>
          <div><strong>status</strong> (AVAILABLE, RESERVED, USED, ON_HAND)</div>
          <div><strong>notes</strong></div>
        </div>
        <div className="mt-3 p-2 bg-blue-100 rounded">
          <p className="text-xs text-blue-900 font-semibold mb-1">Dimensions Support:</p>
          <p className="text-xs text-blue-800">
            • Use <strong>size</strong> column with format like "6x4x2.2mm" or "6×4×2.2" - the app will auto-extract dimensions<br/>
            • Or use separate <strong>size_length</strong>, <strong>size_width</strong>, <strong>size_depth</strong> columns<br/>
            • Both methods work - dimensions will be stored individually and displayed together
          </p>
        </div>
        <p className="text-xs text-blue-700 mt-2 italic">
          Example: Diamond,Round,6x4x2.2mm,0.50,D,VS1,1,5000,2500
        </p>
      </div>
    </div>
  );
}

function Settings() {
  const [activeTab, setActiveTab] = useState<TabType>('suppliers');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message?: string;
  } | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  async function loadData() {
    setLoading(true);
    if (activeTab === 'suppliers') {
      await loadSuppliers();
    } else if (activeTab === 'workshops') {
      await loadWorkshops();
    }
    setLoading(false);
  }

  async function loadSuppliers() {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error loading suppliers:', error);
      return;
    }
    setSuppliers(data || []);
  }

  async function loadWorkshops() {
    const { data, error } = await supabase
      .from('workshops_directory')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error loading workshops:', error);
      return;
    }
    setWorkshops(data || []);
  }

  async function deleteSupplier(id: string) {
    if (!confirm('Are you sure you want to delete this supplier?')) return;

    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id);

    if (error) {
      setNotification({ type: 'error', title: 'Delete Failed', message: 'Error deleting supplier: ' + error.message });
      return;
    }

    await loadSuppliers();
  }

  async function deleteWorkshop(id: string) {
    if (!confirm('Are you sure you want to delete this workshop?')) return;

    const { error } = await supabase
      .from('workshops_directory')
      .delete()
      .eq('id', id);

    if (error) {
      setNotification({ type: 'error', title: 'Delete Failed', message: 'Error deleting workshop: ' + error.message });
      return;
    }

    await loadWorkshops();
  }

  const handleNavigateToMarketPrices = () => {
    const event = new CustomEvent('navigate-to-market-prices');
    window.dispatchEvent(event);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Settings</h1>
          <p className="text-slate-600">Manage suppliers, workshops, and application settings</p>
        </div>
        <button
          onClick={handleNavigateToMarketPrices}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <TrendingUp className="w-5 h-5" />
          <span>Market Prices</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="border-b border-slate-200">
          <div className="flex space-x-1 p-2">
            <button
              onClick={() => setActiveTab('suppliers')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'suppliers'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Suppliers</span>
            </button>
            <button
              onClick={() => setActiveTab('workshops')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'workshops'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Workshops</span>
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'users'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <UserCircle className="w-4 h-4" />
              <span>Users</span>
            </button>
            <button
              onClick={() => setActiveTab('general')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'general'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              <span>General</span>
            </button>
            <button
              onClick={() => setActiveTab('templates')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'templates'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Templates</span>
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'suppliers' && (
            <SuppliersTab
              suppliers={suppliers}
              loading={loading}
              onDelete={deleteSupplier}
              onRefresh={loadSuppliers}
              showAddForm={showAddForm}
              setShowAddForm={setShowAddForm}
              setNotification={setNotification}
            />
          )}

          {activeTab === 'workshops' && (
            <WorkshopsTab
              workshops={workshops}
              loading={loading}
              onDelete={deleteWorkshop}
              onRefresh={loadWorkshops}
              showAddForm={showAddForm}
              setShowAddForm={setShowAddForm}
              setNotification={setNotification}
            />
          )}

          {activeTab === 'users' && (
            <UsersManager />
          )}

          {activeTab === 'general' && (
            <GeneralSettingsTab />
          )}

          {activeTab === 'templates' && (
            <TemplatesTab />
          )}
        </div>
      </div>

      {notification && (
        <NotificationDialog
          type={notification.type}
          title={notification.title}
          message={notification.message}
          onClose={() => setNotification(null)}
          autoClose={notification.type === 'success' ? 2000 : undefined}
        />
      )}
    </div>
  );
}

interface SuppliersTabProps {
  suppliers: Supplier[];
  loading: boolean;
  onDelete: (id: string) => void;
  onRefresh: () => void;
  showAddForm: boolean;
  setShowAddForm: (show: boolean) => void;
  setNotification: (notification: { type: 'success' | 'error' | 'warning' | 'info'; title: string; message?: string; } | null) => void;
}

function SuppliersTab({ suppliers, loading, onDelete, onRefresh, showAddForm, setShowAddForm, setNotification }: SuppliersTabProps) {
  const [editingSupplier, setEditingSupplier] = useState<Partial<Supplier> | null>(null);

  async function handleSave() {
    if (!editingSupplier?.name) {
      setNotification({ type: 'warning', title: 'Name Required', message: 'Please enter a supplier name.' });
      return;
    }

    if (editingSupplier.id) {
      const { error } = await supabase
        .from('suppliers')
        .update(editingSupplier)
        .eq('id', editingSupplier.id);

      if (error) {
        setNotification({ type: 'error', title: 'Update Failed', message: 'Error updating supplier: ' + error.message });
        return;
      }
    } else {
      const { error } = await supabase
        .from('suppliers')
        .insert([editingSupplier]);

      if (error) {
        setNotification({ type: 'error', title: 'Create Failed', message: 'Error creating supplier: ' + error.message });
        return;
      }
    }

    setEditingSupplier(null);
    setShowAddForm(false);
    onRefresh();
  }

  if (showAddForm || editingSupplier) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            {editingSupplier?.id ? 'Edit Supplier' : 'Add New Supplier'}
          </h2>
          <button
            onClick={() => {
              setEditingSupplier(null);
              setShowAddForm(false);
            }}
            className="p-2 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Name *
            </label>
            <input
              type="text"
              value={editingSupplier?.name || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Type
            </label>
            <select
              value={editingSupplier?.supplier_type || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, supplier_type: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Type</option>
              <option value="stones">Stones</option>
              <option value="metals">Metals</option>
              <option value="findings">Findings</option>
              <option value="tools">Tools</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Contact Person
            </label>
            <input
              type="text"
              value={editingSupplier?.contact_person || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, contact_person: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={editingSupplier?.email || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, email: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={editingSupplier?.phone || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Website
            </label>
            <input
              type="url"
              value={editingSupplier?.website || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, website: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>
            <input
              type="text"
              value={editingSupplier?.address || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              value={editingSupplier?.notes || ''}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2 flex items-center">
            <input
              type="checkbox"
              id="is_active"
              checked={editingSupplier?.is_active ?? true}
              onChange={(e) => setEditingSupplier({ ...editingSupplier, is_active: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="is_active" className="ml-2 text-sm text-slate-700">
              Active
            </label>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            onClick={() => {
              setEditingSupplier(null);
              setShowAddForm(false);
            }}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-slate-900">Suppliers</h2>
        <button
          onClick={() => {
            setEditingSupplier({ is_active: true });
            setShowAddForm(true);
          }}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Supplier</span>
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-600">Loading...</div>
      ) : suppliers.length === 0 ? (
        <div className="text-center py-8 text-slate-600">No suppliers added yet</div>
      ) : (
        <div className="space-y-3">
          {suppliers.map((supplier) => (
            <div key={supplier.id} className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="font-semibold text-slate-900">{supplier.name}</h3>
                    {supplier.supplier_type && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                        {supplier.supplier_type}
                      </span>
                    )}
                    {!supplier.is_active && (
                      <span className="px-2 py-1 bg-slate-200 text-slate-600 text-xs rounded-full">
                        Inactive
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-slate-600">
                    {supplier.contact_person && (
                      <div>Contact: {supplier.contact_person}</div>
                    )}
                    {supplier.email && (
                      <div>Email: {supplier.email}</div>
                    )}
                    {supplier.phone && (
                      <div>Phone: {supplier.phone}</div>
                    )}
                    {supplier.website && (
                      <div>
                        <a href={supplier.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                          Website
                        </a>
                      </div>
                    )}
                  </div>
                  {supplier.notes && (
                    <p className="text-sm text-slate-600 mt-2">{supplier.notes}</p>
                  )}
                </div>
                <div className="flex space-x-2 ml-4">
                  <button
                    onClick={() => setEditingSupplier(supplier)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(supplier.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface WorkshopsTabProps {
  workshops: Workshop[];
  loading: boolean;
  onDelete: (id: string) => void;
  onRefresh: () => void;
  showAddForm: boolean;
  setShowAddForm: (show: boolean) => void;
  setNotification: (notification: { type: 'success' | 'error' | 'warning' | 'info'; title: string; message?: string; } | null) => void;
}

function WorkshopsTab({ workshops, loading, onDelete, onRefresh, showAddForm, setShowAddForm, setNotification }: WorkshopsTabProps) {
  const [editingWorkshop, setEditingWorkshop] = useState<Partial<Workshop> | null>(null);
  const [specialtiesInput, setSpecialtiesInput] = useState('');

  async function handleSave() {
    if (!editingWorkshop?.name || !editingWorkshop?.email) {
      setNotification({ type: 'warning', title: 'Required Fields', message: 'Please enter workshop name and email.' });
      return;
    }

    const workshopData = {
      ...editingWorkshop,
      specialties: specialtiesInput ? specialtiesInput.split(',').map(s => s.trim()) : []
    };

    if (editingWorkshop.id) {
      const { error } = await supabase
        .from('workshops_directory')
        .update(workshopData)
        .eq('id', editingWorkshop.id);

      if (error) {
        setNotification({ type: 'error', title: 'Update Failed', message: 'Error updating workshop: ' + error.message });
        return;
      }
    } else {
      const { error } = await supabase
        .from('workshops_directory')
        .insert([workshopData]);

      if (error) {
        setNotification({ type: 'error', title: 'Create Failed', message: 'Error creating workshop: ' + error.message });
        return;
      }
    }

    setEditingWorkshop(null);
    setSpecialtiesInput('');
    setShowAddForm(false);
    onRefresh();
  }

  if (showAddForm || editingWorkshop) {
    if (editingWorkshop && !specialtiesInput && editingWorkshop.specialties) {
      setSpecialtiesInput(editingWorkshop.specialties.join(', '));
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            {editingWorkshop?.id ? 'Edit Workshop' : 'Add New Workshop'}
          </h2>
          <button
            onClick={() => {
              setEditingWorkshop(null);
              setSpecialtiesInput('');
              setShowAddForm(false);
            }}
            className="p-2 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Name *
            </label>
            <input
              type="text"
              value={editingWorkshop?.name || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email *
            </label>
            <input
              type="email"
              value={editingWorkshop?.email || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, email: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Contact Person
            </label>
            <input
              type="text"
              value={editingWorkshop?.contact_person || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, contact_person: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={editingWorkshop?.phone || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, phone: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Capacity
            </label>
            <select
              value={editingWorkshop?.capacity || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, capacity: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Capacity</option>
              <option value="small">Small (1-5 orders/week)</option>
              <option value="medium">Medium (6-15 orders/week)</option>
              <option value="large">Large (16+ orders/week)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Lead Time (days)
            </label>
            <input
              type="number"
              value={editingWorkshop?.lead_time_days || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, lead_time_days: parseInt(e.target.value) || null })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Specialties (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g., casting, stone setting, engraving"
              value={specialtiesInput}
              onChange={(e) => setSpecialtiesInput(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>
            <input
              type="text"
              value={editingWorkshop?.address || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              value={editingWorkshop?.notes || ''}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="col-span-2 flex items-center">
            <input
              type="checkbox"
              id="workshop_is_active"
              checked={editingWorkshop?.is_active ?? true}
              onChange={(e) => setEditingWorkshop({ ...editingWorkshop, is_active: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="workshop_is_active" className="ml-2 text-sm text-slate-700">
              Active
            </label>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            onClick={() => {
              setEditingWorkshop(null);
              setSpecialtiesInput('');
              setShowAddForm(false);
            }}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-slate-900">Workshops</h2>
        <button
          onClick={() => {
            setEditingWorkshop({ is_active: true });
            setShowAddForm(true);
          }}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Workshop</span>
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-600">Loading...</div>
      ) : workshops.length === 0 ? (
        <div className="text-center py-8 text-slate-600">No workshops added yet</div>
      ) : (
        <div className="space-y-3">
          {workshops.map((workshop) => (
            <div key={workshop.id} className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="font-semibold text-slate-900">{workshop.name}</h3>
                    {workshop.capacity && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        {workshop.capacity}
                      </span>
                    )}
                    {!workshop.is_active && (
                      <span className="px-2 py-1 bg-slate-200 text-slate-600 text-xs rounded-full">
                        Inactive
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-slate-600">
                    {workshop.contact_person && (
                      <div>Contact: {workshop.contact_person}</div>
                    )}
                    <div>Email: {workshop.email}</div>
                    {workshop.phone && (
                      <div>Phone: {workshop.phone}</div>
                    )}
                    {workshop.lead_time_days && (
                      <div>Lead Time: {workshop.lead_time_days} days</div>
                    )}
                  </div>
                  {workshop.specialties && workshop.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {workshop.specialties.map((specialty, idx) => (
                        <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded">
                          {specialty}
                        </span>
                      ))}
                    </div>
                  )}
                  {workshop.notes && (
                    <p className="text-sm text-slate-600 mt-2">{workshop.notes}</p>
                  )}
                </div>
                <div className="flex space-x-2 ml-4">
                  <button
                    onClick={() => setEditingWorkshop(workshop)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(workshop.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GeneralSettingsTab() {
  return <BusinessSettings />;
}

function TemplatesTab() {
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message?: string;
  } | null>(null);

  const downloadLooseStonesTemplate = () => {
    const csvContent = 'stone_type,shape,size,carat_weight,color,clarity,quantity,size_length,size_width,size_depth,treatment,origin,certificate,certificate_number,price_per_ct,total_price,photo_url,photo1_url,photo2_url,photo3_url,photo4_url,source_url,status,notes,queen_id,referans,barcode\n' +
      'Diamond,Round,6.5x6.5x4.0mm,1.5,D,VS1,1,6.5,6.5,4.0,NONE,South Africa,GIA,GIA123456,5000,7500,https://example.com/diamond.jpg,,,,,,AVAILABLE,Excellent cut,Q001,REF-123,BC001\n' +
      'Sapphire,Oval,8x6x4.5mm,2.0,Blue,VVS,1,8.0,6.0,4.5,HEATED,Sri Lanka,IGI,BGC789012,1200,2400,https://example.com/sapphire.jpg,,,,,,AVAILABLE,Heat treated,Q002,REF-124,BC002\n' +
      'Emerald,Emerald Cut,7x5x4.2mm,1.8,Green,VS2,1,7.0,5.0,4.2,ENHANCED,Colombia,GIA,ES345678,2500,4500,https://example.com/emerald.jpg,,,,,,AVAILABLE,Colombian origin,Q003,REF-125,BC003\n' +
      'Ruby,Cushion,6x4x2.2mm,0.8,Red,VS1,2,6.0,4.0,2.2,HEATED,Myanmar,GRS,GRS456789,3000,2400,https://example.com/ruby.jpg,,,,,,AVAILABLE,Vivid red color,Q004,REF-126,BC004\n';

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'import-template-loose-stones.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Import Templates</h2>
        <p className="text-slate-600 mb-6">Download CSV templates for bulk importing data into the system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="border border-slate-200 rounded-lg p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <FileSpreadsheet className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-slate-900">Loose Stones</h3>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Import loose stones inventory with complete details including photos, certificates, and pricing.
          </p>
          <ul className="text-xs text-slate-500 mb-4 space-y-1">
            <li>• 31 fields including dimensions</li>
            <li>• Multiple photo URLs supported</li>
            <li>• Certificate and origin tracking</li>
            <li>• Treatment and pricing details</li>
          </ul>
          <button
            onClick={downloadLooseStonesTemplate}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Template
          </button>
        </div>
      </div>

      <div className="border border-slate-200 rounded-lg p-6 bg-white">
        <h3 className="text-lg font-semibold text-slate-900 mb-3">Import Files</h3>
        <p className="text-sm text-slate-600 mb-4">Drag and drop files or paste a URL to quickly import STL models and CSV data into the system</p>
        <URLFileUploader />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">How to use templates:</h4>
        <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
          <li>Download the template CSV file</li>
          <li>Open it in Excel or Google Sheets</li>
          <li>Fill in your data following the example rows</li>
          <li>Save as CSV format</li>
          <li>Go to the respective module and use the import function</li>
        </ol>
      </div>

      {notification && (
        <NotificationDialog
          type={notification.type}
          title={notification.title}
          message={notification.message}
          onClose={() => setNotification(null)}
          autoClose={notification.type === 'success' ? 2000 : undefined}
        />
      )}
    </div>
  );
}

export default Settings;
