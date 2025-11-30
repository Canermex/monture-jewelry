import { useState } from 'react';
import { Search, Filter, Gem } from 'lucide-react';
import { getAllGemCuts, getGemCutsByCategory, GemCut } from '../lib/gemCatalog';

function GemCutsCatalog() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const allCuts = getAllGemCuts();

  const filteredCuts = allCuts.filter(cut => {
    const matchesSearch = cut.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         cut.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || cut.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const categories = [
    { id: 'all', name: 'All Cuts', count: allCuts.length },
    { id: 'brilliant', name: 'Brilliant Cuts', count: getGemCutsByCategory('brilliant').length },
    { id: 'step', name: 'Step Cuts', count: getGemCutsByCategory('step').length },
    { id: 'mixed', name: 'Mixed Cuts', count: getGemCutsByCategory('mixed').length },
    { id: 'fancy', name: 'Fancy Cuts', count: getGemCutsByCategory('fancy').length },
    { id: 'rose', name: 'Rose Cuts', count: getGemCutsByCategory('rose').length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Gem Cuts Catalog</h2>
        <p className="text-slate-600">
          Comprehensive catalog of {allCuts.length} professional gemstone cuts with accurate dimensions
        </p>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search gem cuts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors appearance-none bg-white cursor-pointer"
            >
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-900">{filteredCuts.length}</span> of{' '}
          <span className="font-semibold text-slate-900">{allCuts.length}</span> cuts
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredCuts.map(cut => (
          <GemCutCard key={cut.id} cut={cut} />
        ))}
      </div>
    </div>
  );
}

function GemCutCard({ cut }: { cut: GemCut }) {
  const categoryColors: Record<string, { bg: string; text: string; border: string }> = {
    brilliant: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    step: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    mixed: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    fancy: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
    rose: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  };

  const colors = categoryColors[cut.category] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };

  return (
    <div className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all overflow-hidden border-2 border-slate-200 hover:border-blue-400">
      <div className={`${colors.bg} p-4 border-b-2 ${colors.border}`}>
        <div className="flex items-start justify-between mb-2">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">{cut.name}</h3>
            <p className={`text-xs font-semibold ${colors.text} uppercase tracking-wide`}>{cut.category}</p>
          </div>
          <Gem className={`w-6 h-6 ${colors.text}`} />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{cut.description}</p>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-50 rounded-lg p-2">
            <p className="text-slate-500 mb-1">Facets</p>
            <p className="font-bold text-slate-900">{cut.facetCount}</p>
          </div>
          <div className="bg-slate-50 rounded-lg p-2">
            <p className="text-slate-500 mb-1">Depth %</p>
            <p className="font-bold text-slate-900">{cut.depthPercentage}%</p>
          </div>
          <div className="bg-slate-50 rounded-lg p-2">
            <p className="text-slate-500 mb-1">Table %</p>
            <p className="font-bold text-slate-900">{cut.tablePercentage}%</p>
          </div>
          <div className="bg-slate-50 rounded-lg p-2">
            <p className="text-slate-500 mb-1">Ratio</p>
            <p className="font-bold text-slate-900">{cut.aspectRatio.toFixed(2)}</p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-3">
          <p className="text-xs text-slate-500 font-semibold mb-2">Common Sizes</p>
          <div className="flex flex-wrap gap-1">
            {cut.commonSizes.slice(0, 6).map((size, idx) => (
              <span
                key={idx}
                className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-md font-medium border border-blue-200"
              >
                {size}
              </span>
            ))}
            {cut.commonSizes.length > 6 && (
              <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-md">
                +{cut.commonSizes.length - 6}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <span className="text-xs text-slate-500">Price Factor</span>
          <span className="font-bold text-slate-900">{cut.priceMultiplier.toFixed(2)}x</span>
        </div>
      </div>
    </div>
  );
}

export default GemCutsCatalog;
