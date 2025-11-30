import { useState, useEffect } from 'react';
import { X, Plus, Search, Package, Filter, Sparkles, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface LooseStone {
  id: string;
  stone_type: string;
  shape: string;
  size: string | null;
  color: string | null;
  clarity: string | null;
  quantity: number;
  status: string;
  photo_url: string | null;
  barcode: string | null;
  notes: string | null;
  carat_weight: number | null;
  price_per_carat: number | null;
  total_price: number | null;
  dimensions: string | null;
  queen_id: string | null;
}

interface StoneRequirement {
  stoneType?: string;
  shape?: string;
  estimatedSize?: string;
  count?: number;
}

interface StoneInventorySelectorProps {
  onClose: () => void;
  onSelect: (stone: LooseStone) => void;
  onAddNew: () => void;
  stoneRequirements?: StoneRequirement[];
}

export default function StoneInventorySelector({ onClose, onSelect, onAddNew, stoneRequirements }: StoneInventorySelectorProps) {
  const [stones, setStones] = useState<LooseStone[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stoneTypeFilter, setStoneTypeFilter] = useState<string>('');
  const [shapeFilter, setShapeFilter] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [availableStoneTypes, setAvailableStoneTypes] = useState<string[]>([]);
  const [availableShapes, setAvailableShapes] = useState<string[]>([]);

  useEffect(() => {
    loadStones();
  }, []);

  async function loadStones() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('loose_stones')
        .select('*')
        .eq('status', 'AVAILABLE')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStones(data || []);

      const types = [...new Set(data?.map(s => s.stone_type) || [])].sort();
      const shapes = [...new Set(data?.map(s => s.shape) || [])].sort();
      setAvailableStoneTypes(types);
      setAvailableShapes(shapes);
    } catch (error) {
      console.error('Error loading stones:', error);
      alert('Failed to load stone inventory');
    } finally {
      setLoading(false);
    }
  }

  function calculateMatchScore(stone: LooseStone): number {
    if (!stoneRequirements || stoneRequirements.length === 0) return 0;

    let bestScore = 0;
    for (const req of stoneRequirements) {
      let score = 0;

      if (req.stoneType && stone.stone_type.toUpperCase() === req.stoneType.toUpperCase()) {
        score += 50;
      }

      if (req.shape && stone.shape.toUpperCase() === req.shape.toUpperCase()) {
        score += 30;
      }

      if (req.estimatedSize && stone.size) {
        const reqSize = parseFloat(req.estimatedSize);
        const stoneSize = parseFloat(stone.size);
        if (!isNaN(reqSize) && !isNaN(stoneSize)) {
          const sizeDiff = Math.abs(reqSize - stoneSize);
          if (sizeDiff < 0.5) score += 20;
          else if (sizeDiff < 1.0) score += 10;
        }
      }

      bestScore = Math.max(bestScore, score);
    }
    return bestScore;
  }

  const filteredStones = stones
    .filter(stone => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = (
        stone.stone_type.toLowerCase().includes(query) ||
        stone.shape.toLowerCase().includes(query) ||
        (stone.size && stone.size.toLowerCase().includes(query)) ||
        (stone.barcode && stone.barcode.toLowerCase().includes(query)) ||
        (stone.queen_id && stone.queen_id.toLowerCase().includes(query))
      );

      const matchesType = !stoneTypeFilter || stone.stone_type === stoneTypeFilter;
      const matchesShape = !shapeFilter || stone.shape === shapeFilter;

      return matchesSearch && matchesType && matchesShape;
    })
    .map(stone => ({
      ...stone,
      matchScore: calculateMatchScore(stone)
    }))
    .sort((a, b) => b.matchScore - a.matchScore);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Package className="w-6 h-6 text-emerald-600" />
              Stone Inventory
            </h2>
            <p className="text-sm text-slate-600 mt-1">Select stones to add to this workshop order</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-slate-600" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          {stoneRequirements && stoneRequirements.length > 0 && (
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-sm">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span className="font-semibold text-purple-900">Smart Matching:</span>
                <span className="text-purple-700">
                  Showing stones matching your model requirements (best matches first)
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by ID, type, shape, size, or barcode..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-2 border rounded-lg flex items-center gap-2 font-medium transition-colors ${
                showFilters || stoneTypeFilter || shapeFilter
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-5 h-5" />
              Filters
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>
            <button
              onClick={onAddNew}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-2 font-medium"
            >
              <Plus className="w-5 h-5" />
              Add New
            </button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Stone Type</label>
                <select
                  value={stoneTypeFilter}
                  onChange={(e) => setStoneTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="">All Types</option>
                  {availableStoneTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Shape</label>
                <select
                  value={shapeFilter}
                  onChange={(e) => setShapeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="">All Shapes</option>
                  {availableShapes.map(shape => (
                    <option key={shape} value={shape}>{shape}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">
              {filteredStones.length} stone{filteredStones.length !== 1 ? 's' : ''} available
            </span>
            {(stoneTypeFilter || shapeFilter) && (
              <button
                onClick={() => {
                  setStoneTypeFilter('');
                  setShapeFilter('');
                }}
                className="text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Stones List */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="text-center py-12 text-slate-500">Loading stones...</div>
          ) : filteredStones.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 font-medium">No stones found</p>
              <p className="text-sm text-slate-500 mt-1">
                {searchQuery ? 'Try adjusting your search' : 'Add new stones to your inventory'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredStones.map((stone) => (
                <button
                  key={stone.id}
                  onClick={() => onSelect(stone)}
                  className={`bg-gradient-to-br from-slate-50 to-white border-2 rounded-xl p-4 text-left transition-all hover:shadow-lg relative ${
                    stone.matchScore >= 80
                      ? 'border-purple-300 ring-2 ring-purple-100'
                      : stone.matchScore >= 50
                      ? 'border-emerald-300'
                      : 'border-slate-200 hover:border-emerald-500'
                  }`}
                >
                  {stone.matchScore > 0 && (
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <Sparkles className={`w-3 h-3 ${stone.matchScore >= 80 ? 'text-purple-600' : 'text-emerald-600'}`} />
                      <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                        stone.matchScore >= 80
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {stone.matchScore >= 80 ? 'Perfect Match' : 'Good Match'}
                      </span>
                    </div>
                  )}

                  <div className="flex gap-3">
                    {stone.photo_url ? (
                      <img
                        src={stone.photo_url}
                        alt={stone.stone_type}
                        className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Package className="w-8 h-8 text-emerald-600" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <div className="font-semibold text-slate-800 text-sm">
                            {stone.stone_type} - {stone.shape}
                          </div>
                          {stone.queen_id && (
                            <div className="text-xs font-mono text-slate-500">ID: {stone.queen_id}</div>
                          )}
                        </div>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-xs rounded-full flex-shrink-0">
                          {stone.quantity} pcs
                        </span>
                      </div>

                      {stone.size && (
                        <div className="text-sm font-semibold text-purple-700 bg-purple-50 px-2 py-1 rounded mb-2 inline-block">
                          📏 {stone.size}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-slate-600">
                        {stone.carat_weight && (
                          <div><span className="font-medium">Weight:</span> {stone.carat_weight} ct</div>
                        )}
                        {stone.color && (
                          <div><span className="font-medium">Color:</span> {stone.color}</div>
                        )}
                        {stone.clarity && (
                          <div><span className="font-medium">Clarity:</span> {stone.clarity}</div>
                        )}
                        {stone.barcode && (
                          <div><span className="font-medium">Barcode:</span> {stone.barcode}</div>
                        )}
                      </div>

                      {(stone.price_per_carat || stone.total_price) && (
                        <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                          {stone.price_per_carat && (
                            <div className="text-slate-700">
                              <span className="font-medium">${stone.price_per_carat.toFixed(2)}</span>/ct
                            </div>
                          )}
                          {stone.total_price && (
                            <div className="font-semibold text-emerald-700">
                              ${stone.total_price.toFixed(2)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
