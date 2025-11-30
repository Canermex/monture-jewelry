import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Gem, Filter, Image as ImageIcon, CheckCircle2, AlertCircle, Package, Ruler, Palette, Eye, Sparkles, ChevronDown, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { LooseStone } from '../lib/database.types';
import LooseStoneForm from './LooseStoneForm';
import ImageViewerModal from './ImageViewerModal';

function LooseStonesManager() {
  const [stones, setStones] = useState<LooseStone[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [stoneTypeFilter, setStoneTypeFilter] = useState<string>('all');
  const [shapeFilter, setShapeFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingStone, setEditingStone] = useState<LooseStone | null>(null);
  const [selectedImageStone, setSelectedImageStone] = useState<LooseStone | null>(null);
  const [availableStoneTypes, setAvailableStoneTypes] = useState<string[]>([]);
  const [availableShapes, setAvailableShapes] = useState<string[]>([]);

  useEffect(() => {
    loadStones();
  }, []);

  async function loadStones() {
    try {
      const { data, error } = await supabase
        .from('loose_stones')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStones(data || []);

      const types = [...new Set(data?.map(s => s.stone_type) || [])].sort();
      const shapes = [...new Set(data?.map(s => s.shape).filter(s => s) || [])].sort();
      setAvailableStoneTypes(types);
      setAvailableShapes(shapes);
    } catch (error) {
      console.error('Error loading stones:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this stone?')) return;

    try {
      const { error } = await supabase.from('loose_stones').delete().eq('id', id);
      if (error) throw error;
      await loadStones();
    } catch (error) {
      console.error('Error deleting stone:', error);
      alert('Error deleting stone');
    }
  }

  function handleEdit(stone: LooseStone) {
    setEditingStone(stone);
    setShowForm(true);
  }

  function handleCloseForm() {
    setShowForm(false);
    setEditingStone(null);
    loadStones();
  }

  function calculateCompleteness(stone: LooseStone): number {
    const fields = [
      stone.stone_type,
      stone.shape,
      stone.size,
      stone.color,
      stone.clarity,
      stone.carat_weight,
      stone.photo_url,
      stone.price_per_ct,
      stone.total_price,
      stone.queen_id,
    ];
    const filledFields = fields.filter(field => field !== null && field !== undefined && field !== '').length;
    return Math.round((filledFields / fields.length) * 100);
  }

  const filteredStones = stones.filter((stone) => {
    const matchesSearch =
      stone.stone_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stone.shape?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stone.queen_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stone.barcode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stone.color?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stone.size?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || stone.status === statusFilter;
    const matchesStoneType = stoneTypeFilter === 'all' || stone.stone_type === stoneTypeFilter;
    const matchesShape = shapeFilter === 'all' || stone.shape === shapeFilter;
    const matchesSize = !sizeFilter || stone.size?.toLowerCase().includes(sizeFilter.toLowerCase());

    return matchesSearch && matchesStatus && matchesStoneType && matchesShape && matchesSize;
  });

  const hasActiveFilters = stoneTypeFilter !== 'all' || shapeFilter !== 'all' || sizeFilter !== '';

  function clearAllFilters() {
    setStoneTypeFilter('all');
    setShapeFilter('all');
    setSizeFilter('');
  }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200', label: 'Available' };
      case 'RESERVED':
        return { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200', label: 'Reserved' };
      case 'USED':
        return { bg: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-200', label: 'Used' };
      case 'ON_HAND':
        return { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200', label: 'On Hand' };
      default:
        return { bg: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-200', label: status };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (showForm) {
    return <LooseStoneForm stone={editingStone} onClose={handleCloseForm} />;
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 bg-slate-900 -mx-6 px-6 py-4 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Loose Stone Inventory</h2>
            <p className="text-slate-300 mt-1">Manage your gemstone and diamond inventory</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center space-x-2 px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm hover:shadow-md"
          >
            <Plus className="w-5 h-5" />
            <span>Add Stone</span>
          </button>
        </div>
      </div>

      <div className="sticky top-[120px] z-10 bg-white rounded-xl shadow-md border border-slate-200 p-5 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by reference, barcode, Queen ID, type, shape, or dimensions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
            >
              <option value="all">All Status</option>
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="USED">Used</option>
              <option value="ON_HAND">On Hand</option>
            </select>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 border rounded-lg transition-colors text-sm font-medium ${
                showFilters || hasActiveFilters
                  ? 'bg-blue-50 border-blue-300 text-blue-800'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>More Filters</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              {hasActiveFilters && (
                <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {[stoneTypeFilter !== 'all', shapeFilter !== 'all', sizeFilter !== ''].filter(Boolean).length}
                </span>
              )}
            </button>
          </div>

          <span className="text-sm font-medium text-slate-600">
            Showing {filteredStones.length} of {stones.length} stones
          </span>
        </div>

        {showFilters && (
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  <Gem className="w-3 h-3 inline mr-1" />
                  Stone Type
                </label>
                <select
                  value={stoneTypeFilter}
                  onChange={(e) => setStoneTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                >
                  <option value="all">All Types</option>
                  {availableStoneTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  Shape / Cut
                </label>
                <select
                  value={shapeFilter}
                  onChange={(e) => setShapeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                >
                  <option value="all">All Shapes</option>
                  {availableShapes.map(shape => (
                    <option key={shape} value={shape}>{shape}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  <Ruler className="w-3 h-3 inline mr-1" />
                  Dimensions / Size
                </label>
                <input
                  type="text"
                  placeholder="e.g., 5mm, 3x3x2"
                  value={sizeFilter}
                  onChange={(e) => setSizeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex justify-end">
                <button
                  onClick={clearAllFilters}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-700 hover:text-blue-800 font-medium"
                >
                  <X className="w-4 h-4" />
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {filteredStones.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <Gem className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No stones found</h3>
          <p className="text-slate-600 mb-4">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Get started by adding stones to your inventory'}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Add First Stone</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredStones.map((stone) => {
            const statusConfig = getStatusConfig(stone.status);
            const completeness = calculateCompleteness(stone);
            const hasImage = !!stone.photo_url;

            return (
              <div
                key={stone.id}
                className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all hover:border-slate-300 overflow-hidden"
              >
                <div className="flex items-stretch">
                  <div
                    className={`w-32 h-32 bg-gradient-to-br from-slate-50 to-slate-100 flex-shrink-0 relative group ${hasImage ? 'cursor-pointer' : ''}`}
                    onClick={() => hasImage && setSelectedImageStone(stone)}
                  >
                    {hasImage ? (
                      <>
                        <img
                          src={stone.photo_url}
                          alt={`${stone.stone_type} ${stone.shape || ''}`}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        <div className="absolute top-2 left-2 bg-green-500 text-white rounded-full p-1">
                          <ImageIcon className="w-3 h-3" />
                        </div>
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                          <div className="text-white opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold">
                            Click to view
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-full h-full flex items-center justify-center">
                          <Gem className="w-12 h-12 text-slate-300" />
                        </div>
                        <div className="absolute top-2 left-2 bg-slate-400 text-white rounded-full p-1">
                          <ImageIcon className="w-3 h-3" />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex-1 p-4 flex items-center gap-6">
                    <div className="flex-1 grid grid-cols-12 gap-4 items-center">
                      <div className="col-span-3 space-y-1">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0" />
                          <h3 className="text-base font-bold text-slate-900 truncate">
                            {stone.stone_type}
                          </h3>
                        </div>
                        {stone.queen_id && (
                          <p className="text-xs font-medium text-slate-500 pl-6">
                            ID: {stone.queen_id}
                          </p>
                        )}
                        <div className="pl-6">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusConfig.bg} ${statusConfig.text}`}
                          >
                            {statusConfig.label}
                          </span>
                        </div>
                      </div>

                      <div className="col-span-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                        {stone.shape && (
                          <div className="flex items-center gap-2">
                            <Gem className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="text-slate-500">Shape:</span>
                            <span className="font-medium text-slate-900 truncate">{stone.shape}</span>
                          </div>
                        )}

                        {stone.color && (
                          <div className="flex items-center gap-2">
                            <Palette className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="text-slate-500">Color:</span>
                            <span className="font-medium text-slate-900 truncate">{stone.color}</span>
                          </div>
                        )}

                        {stone.carat_weight && (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 flex-shrink-0 font-bold text-xs">ct</span>
                            <span className="text-slate-500">Weight:</span>
                            <span className="font-medium text-slate-900">{stone.carat_weight} ct</span>
                          </div>
                        )}

                        {stone.clarity && (
                          <div className="flex items-center gap-2">
                            <Eye className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="text-slate-500">Clarity:</span>
                            <span className="font-medium text-slate-900 truncate">{stone.clarity}</span>
                          </div>
                        )}

                        {stone.size && (
                          <div className="flex items-center gap-2 col-span-2">
                            <Ruler className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="text-slate-500">Dimensions:</span>
                            <span className="font-medium text-slate-900">{stone.size}</span>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <Package className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="text-slate-500">Qty:</span>
                          <span className="font-medium text-slate-900">{stone.quantity}</span>
                        </div>
                      </div>

                      <div className="col-span-2 space-y-1">
                        {stone.total_price ? (
                          <>
                            <div className="text-right">
                              <div className="text-xs text-slate-500">Total Price</div>
                              <div className="text-lg font-bold text-green-600">
                                ${Number(stone.total_price).toFixed(2)}
                              </div>
                            </div>
                            {stone.price_per_ct && (
                              <div className="text-right text-xs text-slate-500">
                                ${Number(stone.price_per_ct).toFixed(2)}/ct
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-right">
                            <div className="text-xs text-slate-400">No price</div>
                          </div>
                        )}
                      </div>

                      <div className="col-span-2 flex flex-col items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          {completeness >= 80 ? (
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-amber-500" />
                          )}
                          <span className={`text-xs font-semibold ${
                            completeness >= 80 ? 'text-green-600' : 'text-amber-600'
                          }`}>
                            {completeness}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              completeness >= 80 ? 'bg-green-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${completeness}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500">Complete</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleEdit(stone)}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium"
                        title="Edit stone"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(stone.id)}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                        title="Delete stone"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedImageStone && selectedImageStone.photo_url && (
        <ImageViewerModal
          images={[selectedImageStone.photo_url]}
          startIndex={0}
          onClose={() => setSelectedImageStone(null)}
          title={`${selectedImageStone.stone_type} ${selectedImageStone.shape || ''} - ${selectedImageStone.queen_id || 'No ID'}`}
        />
      )}
    </div>
  );
}

export default LooseStonesManager;
