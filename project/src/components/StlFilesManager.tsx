import { useEffect, useState } from 'react';
import { Plus, Search, Package, Image as ImageIcon, X, ShoppingCart, CheckSquare, Square, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlFile, StlStoneRequirement } from '../lib/database.types';
import StlFileForm from './StlFileForm';
import ImageGallerySelector from './ImageGallerySelector';
import { SmartStoneAnalyzer } from './SmartStoneAnalyzer';
import StlFileCard from './StlFileCard';
import MultiOrderManager from './MultiOrderManager';
import { useDialog } from '../lib/useDialog';

function StlFilesManager() {
  const { showToast, alert: showAlert, confirm } = useDialog();
  const [stlFiles, setStlFiles] = useState<StlFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pieceTypeFilter, setPieceTypeFilter] = useState<string>('');
  const [analysisStatusFilter, setAnalysisStatusFilter] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [editingFile, setEditingFile] = useState<StlFile | null>(null);
  const [selectedFileForGallery, setSelectedFileForGallery] = useState<StlFile | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [imageSelectFile, setImageSelectFile] = useState<StlFile | null>(null);
  const [showStoneAnalyzer, setShowStoneAnalyzer] = useState(false);
  const [stoneAnalyzerFile, setStoneAnalyzerFile] = useState<StlFile | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showCreateOrderForm, setShowCreateOrderForm] = useState(false);

  useEffect(() => {
    loadStlFiles();
  }, []);

  async function loadStlFiles() {
    try {
      const { data, error } = await supabase
        .from('stl_files')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStlFiles(data || []);
    } catch (error) {
      console.error('Error loading STL files:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this 3D model?')) return;

    try {
      const { error } = await supabase.from('stl_files').delete().eq('id', id);
      if (error) throw error;
      await loadStlFiles();
    } catch (error) {
      console.error('Error deleting STL file:', error);
      showToast({ message: 'Error deleting STL file', type: 'error' });
    }
  }

  function handleEdit(file: StlFile) {
    setEditingFile(file);
    setShowForm(true);
  }

  function handleCloseForm() {
    setShowForm(false);
    setEditingFile(null);
    loadStlFiles();
  }

  async function handleSaveSelectedImages(file: StlFile, selectedImages: string[]) {
    try {
      const originalPhotos = file.photos || [];
      const isObjectArray = originalPhotos.length > 0 && typeof originalPhotos[0] === 'object';

      let photosToSave;
      if (isObjectArray) {
        photosToSave = selectedImages.map((url, index) => ({
          url,
          order: index + 1,
          source: 'filtered'
        }));
      } else {
        photosToSave = selectedImages;
      }

      const updateData: any = {
        photos: photosToSave,
        images_filtered: true
      };

      if (selectedImages.length > 0) {
        updateData.foto1_url = selectedImages[0];
      }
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
      await loadStlFiles();
      setShowImageSelector(false);
      setImageSelectFile(null);
    } catch (error) {
      console.error('Error updating images:', error);
      showToast({ message: 'Error updating images', type: 'error' });
    }
  }

  function openImageSelector(file: StlFile) {
    setImageSelectFile(file);
    setShowImageSelector(true);
  }

  function openStoneAnalyzer(file: StlFile) {
    setStoneAnalyzerFile(file);
    setShowStoneAnalyzer(true);
  }

  function toggleItemSelection(id: string) {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedItems(newSelection);
  }

  function handleCreateOrder() {
    if (selectedItems.size === 0) {
      showAlert('Please select at least one item to create an order', 'warning');
      return;
    }
    const selectedFiles = stlFiles.filter(f => selectedItems.has(f.id));
    localStorage.setItem('pendingOrderItems', JSON.stringify(selectedFiles));
    setShowCreateOrderForm(true);
  }

  function handleCloseCreateOrderForm() {
    setShowCreateOrderForm(false);
    setSelectedItems(new Set());
    localStorage.removeItem('pendingOrderItems');
  }

  const filteredFiles = stlFiles.filter((file) => {
    const matchesSearch = file.model_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPieceType = !pieceTypeFilter || file.piece_type === pieceTypeFilter;

    const matchesAnalysisStatus = !analysisStatusFilter ||
      (analysisStatusFilter === 'analyzed' && file.ai_analysis_status === 'ANALYZED') ||
      (analysisStatusFilter === 'not-analyzed' && file.ai_analysis_status !== 'ANALYZED');

    return matchesSearch && matchesPieceType && matchesAnalysisStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showForm && <StlFileForm file={editingFile} onClose={handleCloseForm} />}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">3D Library</h2>
          <p className="text-slate-600 mt-1">Manage your jewelry design models and their stone requirements</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedItems.size > 0 && (
            <button
              onClick={handleCreateOrder}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>Create Order ({selectedItems.size})</span>
            </button>
          )}
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>Add 3D Model</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by model number or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-3">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <select
                value={pieceTypeFilter}
                onChange={(e) => setPieceTypeFilter(e.target.value)}
                className="pl-9 pr-8 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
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
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <select
                value={analysisStatusFilter}
                onChange={(e) => setAnalysisStatusFilter(e.target.value)}
                className="pl-9 pr-8 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
              >
                <option value="">All Status</option>
                <option value="analyzed">AI Analyzed</option>
                <option value="not-analyzed">Not Analyzed</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {filteredFiles.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
          <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No STL models found</h3>
          <p className="text-slate-600 mb-4">
            {searchTerm ? 'Try adjusting your search' : 'Get started by adding your first STL model'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Add First Model</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFiles.map((file) => (
            <StlFileCard
              key={file.id}
              file={file}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onOpenGallery={(file, index) => {
                setSelectedFileForGallery(file);
                setSelectedImageIndex(index);
              }}
              onFilterImages={openImageSelector}
              onAnalyze={openStoneAnalyzer}
              isEditMode={editingFile?.id === file.id}
              onToggleSelection={toggleItemSelection}
              isSelected={selectedItems.has(file.id)}
            />
          ))}
        </div>
      )}

      {/* Stone Analyzer Modal */}
      {showStoneAnalyzer && stoneAnalyzerFile && stoneAnalyzerFile.photos && (
        <SmartStoneAnalyzer
          stlFileId={stoneAnalyzerFile.id}
          modelNumber={stoneAnalyzerFile.model_number}
          images={Array.isArray(stoneAnalyzerFile.photos)
            ? stoneAnalyzerFile.photos.map((p: any) => typeof p === 'string' ? p : p.url)
            : []
          }
          onClose={() => {
            setShowStoneAnalyzer(false);
            setStoneAnalyzerFile(null);
          }}
          onApply={async (analysisData) => {
            if (!stoneAnalyzerFile) return;

            try {
              const { stoneGroups, extractedData } = analysisData;

              console.log('Applying stone analysis:', { stoneGroups, extractedData });

              const deleteResult = await supabase
                .from('stl_stone_requirements')
                .delete()
                .eq('stl_file_id', stoneAnalyzerFile.id);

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
                  stl_file_id: stoneAnalyzerFile.id,
                  stone_type: group.stoneType || 'DIAMOND',
                  shape: group.shape || 'ROUND',
                  quantity: quantity,
                  size: group.estimatedSize || null,
                  carat_weight: caratWeight,
                  position: group.position || null,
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

              const centerStone = stoneGroups.find((g: any) =>
                g.type?.toLowerCase().includes('center')
              );

              const updateData: any = {};

              if (centerStone) {
                updateData.main_stone_shape = centerStone.shape;
                if (typeof centerStone.count === 'number') {
                  updateData.main_stone_count = centerStone.count;
                } else if (typeof centerStone.count === 'string') {
                  const rangeMatch = centerStone.count.match(/(\d+)\s*-\s*(\d+)/);
                  if (rangeMatch) {
                    updateData.main_stone_count = parseInt(rangeMatch[1]);
                  } else {
                    const parsed = parseInt(centerStone.count);
                    updateData.main_stone_count = isNaN(parsed) ? 1 : parsed;
                  }
                } else {
                  updateData.main_stone_count = 1;
                }
                updateData.main_stone_size = centerStone.estimatedSize;
              }

              if (extractedData) {
                if (extractedData.ceba) updateData.ceba = extractedData.ceba;
                if (extractedData.weight_925_silver) updateData.weight_925_silver = extractedData.weight_925_silver;
                if (extractedData.weight_10kt_gold) updateData.weight_10kt_gold = extractedData.weight_10kt_gold;
                if (extractedData.weight_14kt_gold) updateData.weight_14kt_gold = extractedData.weight_14kt_gold;
                if (extractedData.weight_18kt_gold) updateData.weight_18kt_gold = extractedData.weight_18kt_gold;
                if (extractedData.stl_volume_mm3) updateData.stl_volume_mm3 = extractedData.stl_volume_mm3;
                if (extractedData.ring_size) updateData.ring_size = extractedData.ring_size;
                if (extractedData.band_width) updateData.band_width = extractedData.band_width;
              }

              updateData.stone_groups = stoneGroups;
              updateData.ai_analysis_confirmed = true;
              updateData.updated_at = new Date().toISOString();

              console.log('Updating stl_files with:', updateData);

              const updateResult = await supabase
                .from('stl_files')
                .update(updateData)
                .eq('id', stoneAnalyzerFile.id);

              if (updateResult.error) {
                console.error('Error updating stl_files:', updateResult.error);
                throw new Error(`Failed to update design: ${updateResult.error.message}`);
              }

              await loadStlFiles();

              setShowStoneAnalyzer(false);
              setStoneAnalyzerFile(null);

              showToast({
                message: `Applied ${stoneGroups.length} stone groups and extracted data to ${stoneAnalyzerFile.model_number}`,
                type: 'success',
                duration: 5000
              });
            } catch (error) {
              console.error('Error applying stone analysis:', error);
              const errorMessage = error instanceof Error ? error.message : 'Unknown error';
              showAlert(`Error applying stone data: ${errorMessage}`, 'error');
            }
          }}
        />
      )}

      {/* Image Selector Modal */}
      {showImageSelector && imageSelectFile && imageSelectFile.photos && (
        <ImageGallerySelector
          images={Array.isArray(imageSelectFile.photos)
            ? imageSelectFile.photos.map((p: any) => typeof p === 'string' ? p : p.url)
            : []
          }
          selectedImages={Array.isArray(imageSelectFile.photos)
            ? imageSelectFile.photos.map((p: any) => typeof p === 'string' ? p : p.url)
            : []
          }
          onSave={(selected) => handleSaveSelectedImages(imageSelectFile, selected)}
          onClose={() => {
            setShowImageSelector(false);
            setImageSelectFile(null);
          }}
          modelName={imageSelectFile.model_number}
        />
      )}

      {/* Image Gallery Modal - IMPROVED */}
      {selectedFileForGallery && (
        <div
          className="fixed inset-0 z-50 bg-black flex items-center justify-center"
          onClick={() => setSelectedFileForGallery(null)}
        >
          <div className="relative w-full h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            {/* Close button */}
            <button
              onClick={() => setSelectedFileForGallery(null)}
              className="absolute top-6 right-6 z-20 p-3 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors shadow-2xl"
            >
              <X className="w-7 h-7 text-slate-700" />
            </button>

            {/* Image counter */}
            {selectedFileForGallery.photos && selectedFileForGallery.photos.length > 0 && (
              <div className="absolute top-6 left-6 z-20 px-5 py-2.5 bg-white/90 backdrop-blur-sm text-slate-900 rounded-full font-bold shadow-2xl">
                {selectedImageIndex + 1} / {selectedFileForGallery.photos.length}
              </div>
            )}

            {/* Main image container */}
            <div className="flex-1 flex items-center justify-center p-20">
              <img
                src={
                  selectedFileForGallery.photos && selectedFileForGallery.photos[selectedImageIndex]
                    ? (typeof selectedFileForGallery.photos[selectedImageIndex] === 'string'
                        ? selectedFileForGallery.photos[selectedImageIndex]
                        : selectedFileForGallery.photos[selectedImageIndex].url)
                    : selectedFileForGallery.foto1_url || ''
                }
                alt={`${selectedFileForGallery.model_number} - Image ${selectedImageIndex + 1}`}
                className="max-w-full max-h-full object-contain shadow-2xl"
              />

            </div>

            {/* Navigation buttons */}
            {selectedFileForGallery.photos && selectedFileForGallery.photos.length > 1 && (
              <>
                <button
                  onClick={() => setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : selectedFileForGallery.photos!.length - 1))}
                  className="absolute left-6 top-1/2 -translate-y-1/2 p-4 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors shadow-2xl z-10"
                >
                  <svg className="w-8 h-8 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => setSelectedImageIndex((prev) => (prev < selectedFileForGallery.photos!.length - 1 ? prev + 1 : 0))}
                  className="absolute right-6 top-1/2 -translate-y-1/2 p-4 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors shadow-2xl z-10"
                >
                  <svg className="w-8 h-8 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/* Thumbnail strip at bottom */}
            {selectedFileForGallery.photos && selectedFileForGallery.photos.length > 1 && (
              <div className="p-6 bg-slate-900/50 backdrop-blur-md border-t border-white/10">
                <div className="flex gap-3 overflow-x-auto pb-2 justify-center">
                  {selectedFileForGallery.photos.map((photo, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden border-3 transition-all ${
                        selectedImageIndex === index
                          ? 'border-white ring-4 ring-blue-500 scale-110'
                          : 'border-white/30 hover:border-white/60 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={typeof photo === 'string' ? photo : photo.url}
                        alt={`Thumbnail ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Model info at bottom */}
            <div className="p-6 bg-slate-900/70 backdrop-blur-md text-white border-t border-white/10">
              <h3 className="text-2xl font-bold">{selectedFileForGallery.model_number}</h3>
              {selectedFileForGallery.description && (
                <p className="text-slate-300 mt-2">{selectedFileForGallery.description}</p>
              )}
              <div className="flex gap-6 mt-4 text-sm">
                {selectedFileForGallery.main_stone_shape && (
                  <span className="text-slate-300">
                    Stone: <strong className="text-white">{selectedFileForGallery.main_stone_shape}</strong>
                  </span>
                )}
                {selectedFileForGallery.ring_size && (
                  <span className="text-slate-300">
                    Size: <strong className="text-white">{selectedFileForGallery.ring_size}</strong>
                  </span>
                )}
                {selectedFileForGallery.band_width && (
                  <span className="text-slate-300">
                    Width: <strong className="text-white">{selectedFileForGallery.band_width}mm</strong>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreateOrderForm && (
        <MultiOrderManager
          onClose={handleCloseCreateOrderForm}
          onSuccess={handleCloseCreateOrderForm}
        />
      )}
    </div>
  );
}

export default StlFilesManager;
