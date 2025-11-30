import { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlFile } from '../lib/database.types';
import UniformJewelryCard from './UniformJewelryCard';
import StlFileForm from './StlFileForm';
import { SmartStoneAnalyzer } from './SmartStoneAnalyzer';
import ImageViewerModal from './ImageViewerModal';
import ImageGallerySelector from './ImageGallerySelector';
import { useDialog } from '../lib/useDialog';

interface UnifiedCatalogProps {
  filterMode?: 'all' | 'no-3d' | '3d-only';
  title?: string;
}

export default function UnifiedCatalog({ filterMode = 'all', title = 'All' }: UnifiedCatalogProps) {
  const { showToast } = useDialog();
  const [items, setItems] = useState<StlFile[]>([]);
  const [filteredItems, setFilteredItems] = useState<StlFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [pieceTypeFilter, setPieceTypeFilter] = useState<string>('');
  const [analysisStatusFilter, setAnalysisStatusFilter] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [editingFile, setEditingFile] = useState<StlFile | null>(null);
  const [showAnalyzer, setShowAnalyzer] = useState(false);
  const [analyzingFile, setAnalyzingFile] = useState<StlFile | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [galleryFile, setGalleryFile] = useState<StlFile | null>(null);
  const [galleryStartIndex, setGalleryStartIndex] = useState(0);
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [selectorFile, setSelectorFile] = useState<StlFile | null>(null);

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    filterItems();
  }, [items, searchQuery, filterMode, pieceTypeFilter, analysisStatusFilter]);

  async function loadItems() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('stl_files')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error loading catalog:', error);
      showToast({ message: 'Failed to load catalog', type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  async function filterItems() {
    let filtered = items;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.model_number.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query) ||
          item.barcode?.toLowerCase().includes(query)
      );
    }

    if (pieceTypeFilter) {
      filtered = filtered.filter((item) => item.piece_type === pieceTypeFilter);
    }

    if (analysisStatusFilter) {
      filtered = filtered.filter((item) =>
        analysisStatusFilter === 'analyzed'
          ? item.ai_analysis_status === 'ANALYZED'
          : item.ai_analysis_status !== 'ANALYZED'
      );
    }

    if (filterMode === '3d-only' || filterMode === 'no-3d') {
      const itemsWithCounts = await Promise.all(
        filtered.map(async (item) => {
          const { count } = await supabase
            .from('model_3d_files')
            .select('*', { count: 'exact', head: true })
            .eq('stl_file_id', item.id);

          const has3DFile = (count && count > 0) ||
                           (item.stl_file_url && item.stl_file_url.includes('supabase.co/storage'));

          return { item, has3DFile };
        })
      );

      if (filterMode === '3d-only') {
        filtered = itemsWithCounts.filter((i) => i.has3DFile).map((i) => i.item);
      } else {
        filtered = itemsWithCounts.filter((i) => !i.has3DFile).map((i) => i.item);
      }
    }

    setFilteredItems(filtered);
  }

  function handleEdit(file: StlFile) {
    setEditingFile(file);
    setShowForm(true);
  }

  function handleAdd() {
    setEditingFile(null);
    setShowForm(true);
  }

  function handleCloseForm() {
    setShowForm(false);
    setEditingFile(null);
    loadItems();
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this item? This will also delete all associated stone requirements and 3D files.')) {
      return;
    }

    try {
      const { error } = await supabase.from('stl_files').delete().eq('id', id);

      if (error) throw error;

      showToast({ message: 'Item deleted successfully', type: 'success' });
      loadItems();
    } catch (error) {
      console.error('Error deleting item:', error);
      showToast({ message: 'Failed to delete item', type: 'error' });
    }
  }

  function handleAnalyze(file: StlFile) {
    setAnalyzingFile(file);
    setShowAnalyzer(true);
  }

  function handleCloseAnalyzer() {
    setShowAnalyzer(false);
    setAnalyzingFile(null);
    loadItems();
  }

  function handleOpenGallery(file: StlFile, startIndex: number) {
    setGalleryFile(file);
    setGalleryStartIndex(startIndex);
    setShowGallery(true);
  }

  function handleCloseGallery() {
    setShowGallery(false);
    setGalleryFile(null);
    loadItems();
  }

  function handleFilterImages(file: StlFile) {
    setSelectorFile(file);
    setShowImageSelector(true);
  }

  function handleCloseImageSelector() {
    setShowImageSelector(false);
    setSelectorFile(null);
    loadItems();
  }

  async function handleSaveSelectedImages(file: StlFile, selectedImages: string[]) {
    try {
      const photos = selectedImages.map((url, index) => ({
        url,
        order: index + 1,
        source: 'filtered'
      }));

      const updateData: any = {
        photos,
        images_filtered: true,
        foto1_url: selectedImages[0] || null
      };

      if (selectedImages.length > 1) {
        updateData.foto2_url = selectedImages[1];
      }
      if (selectedImages.length > 2) {
        updateData.foto3_url = selectedImages[2];
      }

      const { error } = await supabase
        .from('stl_files')
        .update(updateData)
        .eq('id', file.id);

      if (error) throw error;

      showToast({ message: 'Images filtered successfully!', type: 'success' });
      handleCloseImageSelector();
    } catch (error) {
      console.error('Error updating images:', error);
      showToast({ message: 'Failed to update images', type: 'error' });
    }
  }

  return (
    <div className="space-y-4">
      {/* Simple Top Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${title.toLowerCase()} by model number, description, barcode...`}
              className="pl-10 pr-4 py-2.5 w-96 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white shadow-sm"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <select
              value={pieceTypeFilter}
              onChange={(e) => setPieceTypeFilter(e.target.value)}
              className="pl-9 pr-8 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white shadow-sm text-sm"
            >
              <option value="">All Types</option>
              <option value="Ring">Ring</option>
              <option value="Earrings">Earrings</option>
              <option value="Pendant">Pendant</option>
              <option value="Necklace">Necklace</option>
              <option value="Bracelet">Bracelet</option>
              <option value="Brooch">Brooch</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <select
              value={analysisStatusFilter}
              onChange={(e) => setAnalysisStatusFilter(e.target.value)}
              className="pl-9 pr-8 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white shadow-sm text-sm"
            >
              <option value="">All Status</option>
              <option value="analyzed">AI Analyzed</option>
              <option value="not-analyzed">Not Analyzed</option>
            </select>
          </div>

          <div className="text-sm text-slate-500 font-medium">
            {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
          </div>
        </div>

        {(filterMode === 'all' || filterMode === 'no-3d') && (
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm hover:shadow-md font-medium"
          >
            <Plus className="w-5 h-5" />
            Add New Item
          </button>
        )}
      </div>

      {/* Items List */}
      {loading ? (
        <div className="text-center py-16">
          <div className="inline-block w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-slate-600">Loading...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-lg font-medium text-slate-900 mb-2">No items found</p>
          <p className="text-slate-600 mb-6">
            {searchQuery
              ? 'Try adjusting your search'
              : filterMode === '3d-only'
              ? 'Items with 3D files will appear here'
              : filterMode === 'no-3d'
              ? 'Items without 3D files will appear here'
              : 'Start by adding your first jewelry item'
            }
          </p>
          {!searchQuery && (filterMode === 'all' || filterMode === 'no-3d') && (
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
            >
              <Plus className="w-5 h-5" />
              Add First Item
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <UniformJewelryCard
              key={item.id}
              file={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onOpenGallery={handleOpenGallery}
              onFilterImages={handleFilterImages}
              onAnalyze={handleAnalyze}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <StlFileForm
          file={editingFile}
          onClose={handleCloseForm}
        />
      )}

      {showAnalyzer && analyzingFile && analyzingFile.photos && (
        <SmartStoneAnalyzer
          stlFileId={analyzingFile.id}
          modelNumber={analyzingFile.model_number}
          images={Array.isArray(analyzingFile.photos)
            ? analyzingFile.photos.map((p: any) => typeof p === 'string' ? p : p.url)
            : []
          }
          onClose={handleCloseAnalyzer}
          onApply={async (analysisData) => {
            if (!analyzingFile) return;

            try {
              const { stoneGroups } = analysisData;

              const deleteResult = await supabase
                .from('stl_stone_requirements')
                .delete()
                .eq('stl_file_id', analyzingFile.id);

              if (deleteResult.error) {
                console.error('Error deleting old requirements:', deleteResult.error);
                throw new Error(`Failed to delete old requirements: ${deleteResult.error.message}`);
              }

              const requirements = stoneGroups.map((group: any) => {
                let quantity = 1;
                if (typeof group.count === 'number') {
                  quantity = group.count;
                } else if (typeof group.count === 'string') {
                  const rangeMatch = group.count.match(/(\d+)\s*-\s*(\d+)/);
                  if (rangeMatch) {
                    quantity = parseInt(rangeMatch[1]);
                  } else {
                    const parsed = parseInt(group.count);
                    quantity = isNaN(parsed) ? 1 : parsed;
                  }
                }

                let caratWeight = null;
                if (group.caratWeight !== undefined && group.caratWeight !== null) {
                  const caratNum = typeof group.caratWeight === 'number' ? group.caratWeight : parseFloat(group.caratWeight);
                  if (!isNaN(caratNum)) {
                    caratWeight = caratNum;
                  }
                }

                return {
                  stl_file_id: analyzingFile.id,
                  stone_type: group.stoneType || 'diamond',
                  shape: group.shape || null,
                  quantity: quantity,
                  carat_weight: caratWeight,
                  size: group.estimatedSize || null,
                  position: group.position || null
                };
              });

              if (requirements.length > 0) {
                const insertResult = await supabase
                  .from('stl_stone_requirements')
                  .insert(requirements);

                if (insertResult.error) {
                  console.error('Error inserting requirements:', insertResult.error);
                  throw new Error(`Failed to insert requirements: ${insertResult.error.message}`);
                }
              }

              const { error: updateError } = await supabase
                .from('stl_files')
                .update({ ai_analysis_confirmed: true })
                .eq('id', analyzingFile.id);

              if (updateError) {
                console.error('Error updating analysis status:', updateError);
                throw new Error(`Failed to update analysis status: ${updateError.message}`);
              }

              showToast({ message: 'Analysis applied successfully!', type: 'success' });
              handleCloseAnalyzer();
            } catch (error) {
              console.error('Error applying analysis:', error);
              showToast({ message: 'Failed to apply analysis', type: 'error' });
            }
          }}
        />
      )}

      {showGallery && galleryFile && (
        <ImageViewerModal
          images={
            galleryFile.photos
              ? galleryFile.photos.map((photo: any) =>
                  typeof photo === 'string' ? photo : photo.url
                )
              : []
          }
          startIndex={galleryStartIndex}
          onClose={handleCloseGallery}
          title={galleryFile.model_number}
        />
      )}

      {showImageSelector && selectorFile && (
        <ImageGallerySelector
          images={
            selectorFile.photos
              ? selectorFile.photos.map((photo: any) =>
                  typeof photo === 'string' ? photo : photo.url
                )
              : []
          }
          selectedImages={
            selectorFile.photos
              ? selectorFile.photos.map((photo: any) =>
                  typeof photo === 'string' ? photo : photo.url
                )
              : []
          }
          onSave={(selectedImages) => handleSaveSelectedImages(selectorFile, selectedImages)}
          onClose={handleCloseImageSelector}
          modelName={selectorFile.model_number}
        />
      )}
    </div>
  );
}
