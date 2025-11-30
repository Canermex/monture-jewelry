import { useState, useEffect } from 'react';
import { Filter, Download, X, CheckSquare, Square, Eye, FileImage } from 'lucide-react';
import { supabase } from '../lib/supabase';
import jsPDF from 'jspdf';

interface CatalogFilters {
  itemType: 'stl_files' | 'loose_stones';
  category: string;
  dateFrom: string;
  dateTo: string;
}

interface CatalogItem {
  id: string;
  type: 'stl' | 'stone';
  name: string;
  description: string;
  price: number;
  images: string[];
  specs: Record<string, string>;
}

export default function CatalogReport() {
  const [filters, setFilters] = useState<CatalogFilters>({
    itemType: 'stl_files',
    category: '',
    dateFrom: '',
    dateTo: '',
  });

  const [allItems, setAllItems] = useState<CatalogItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [catalogTitle, setCatalogTitle] = useState('Jewelry Collection Catalog');
  const [catalogSubtitle, setCatalogSubtitle] = useState('Premium Jewelry Designs');

  const loadItems = async () => {
    setLoading(true);
    try {
      const items: CatalogItem[] = [];

      if (filters.itemType === 'stl_files') {
        let query = supabase.from('stl_files').select('*');

        if (filters.category) {
          query = query.eq('category', filters.category);
        }
        if (filters.dateFrom) {
          query = query.gte('created_at', filters.dateFrom);
        }
        if (filters.dateTo) {
          query = query.lte('created_at', filters.dateTo);
        }

        const { data } = await query.order('created_at', { ascending: false });

        if (data) {
          data.forEach(item => {
            const photos = item.photos || [];
            items.push({
              id: item.id,
              type: 'stl',
              name: item.name || item.file_name || 'Untitled Design',
              description: item.description || '',
              price: parseFloat(item.price) || 0,
              images: Array.isArray(photos) ? photos : [],
              specs: {
                'Category': item.category || 'N/A',
                'Piece Type': item.piece_type || 'N/A',
                'Metal Type': item.metal_type || 'N/A',
                'Weight': item.weight_grams ? `${item.weight_grams}g` : 'N/A',
              }
            });
          });
        }
      } else {
        let query = supabase.from('loose_stones').select('*');

        if (filters.dateFrom) {
          query = query.gte('created_at', filters.dateFrom);
        }
        if (filters.dateTo) {
          query = query.lte('created_at', filters.dateTo);
        }

        const { data } = await query.order('created_at', { ascending: false });

        if (data) {
          data.forEach(stone => {
            const photos = [
              stone.photo_url,
              stone.photo1_url,
              stone.photo2_url,
              stone.photo3_url,
              stone.photo4_url,
            ].filter(Boolean);

            items.push({
              id: stone.id,
              type: 'stone',
              name: `${stone.carat_weight || ''}ct ${stone.stone_type || ''} ${stone.shape || ''}`.trim(),
              description: stone.notes || '',
              price: parseFloat(stone.total_cost) || 0,
              images: photos,
              specs: {
                'Type': stone.stone_type || 'N/A',
                'Shape': stone.shape || 'N/A',
                'Carat': stone.carat_weight ? `${stone.carat_weight}ct` : 'N/A',
                'Color': stone.color || 'N/A',
                'Clarity': stone.clarity || 'N/A',
                'Certificate': stone.certificate_number || 'N/A',
              }
            });
          });
        }
      }

      setAllItems(items);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const toggleItemSelection = (id: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedItems(newSelection);
  };

  const selectAll = () => {
    setSelectedItems(new Set(allItems.map(item => item.id)));
  };

  const clearSelection = () => {
    setSelectedItems(new Set());
  };

  const generateCatalogPDF = async () => {
    if (selectedItems.size === 0) {
      alert('Please select at least one item to include in the catalog');
      return;
    }

    const selectedItemsData = allItems.filter(item => selectedItems.has(item.id));
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);

    let yPosition = margin;

    pdf.setFillColor(30, 41, 59);
    pdf.rect(0, 0, pageWidth, 50, 'F');

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(28);
    pdf.setFont('helvetica', 'bold');
    pdf.text(catalogTitle, pageWidth / 2, 25, { align: 'center' });

    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'normal');
    pdf.text(catalogSubtitle, pageWidth / 2, 35, { align: 'center' });

    pdf.setFontSize(10);
    pdf.text(new Date().toLocaleDateString(), pageWidth / 2, 43, { align: 'center' });

    yPosition = 65;

    for (let i = 0; i < selectedItemsData.length; i++) {
      const item = selectedItemsData[i];

      if (yPosition > pageHeight - 80) {
        pdf.addPage();
        yPosition = margin;
      }

      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.5);
      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 5;

      if (item.images.length > 0) {
        try {
          const imgData = await fetch(item.images[0]).then(r => r.blob()).then(b => {
            return new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(b);
            });
          });

          const imgWidth = 50;
          const imgHeight = 50;
          pdf.addImage(imgData, 'JPEG', margin, yPosition, imgWidth, imgHeight);
        } catch (error) {
          console.error('Error loading image:', error);
          pdf.setFillColor(226, 232, 240);
          pdf.rect(margin, yPosition, 50, 50, 'F');
        }
      } else {
        pdf.setFillColor(226, 232, 240);
        pdf.rect(margin, yPosition, 50, 50, 'F');
        pdf.setTextColor(100, 116, 139);
        pdf.setFontSize(10);
        pdf.text('No Image', margin + 25, yPosition + 25, { align: 'center' });
      }

      const textStartX = margin + 60;
      let textY = yPosition + 5;

      pdf.setTextColor(30, 41, 59);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text(item.name, textStartX, textY);
      textY += 8;

      if (item.price > 0) {
        pdf.setTextColor(34, 197, 94);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`$${item.price.toFixed(2)}`, textStartX, textY);
        textY += 8;
      }

      pdf.setTextColor(71, 85, 105);
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');

      Object.entries(item.specs).forEach(([key, value]) => {
        if (textY > yPosition + 50) return;
        pdf.text(`${key}: ${value}`, textStartX, textY);
        textY += 5;
      });

      if (item.description && textY <= yPosition + 50) {
        textY += 3;
        pdf.setTextColor(100, 116, 139);
        pdf.setFontSize(9);
        const descLines = pdf.splitTextToSize(item.description, contentWidth - 60);
        const maxLines = Math.floor((yPosition + 55 - textY) / 4);
        const displayLines = descLines.slice(0, maxLines);
        pdf.text(displayLines, textStartX, textY);
      }

      yPosition += 65;
    }

    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    const totalPages = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);
      pdf.text(
        `Page ${i} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
      );
    }

    pdf.save(`catalog-${catalogTitle.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const selectedCount = selectedItems.size;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Catalog Title
            </label>
            <input
              type="text"
              value={catalogTitle}
              onChange={(e) => setCatalogTitle(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter catalog title"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Catalog Subtitle
            </label>
            <input
              type="text"
              value={catalogSubtitle}
              onChange={(e) => setCatalogSubtitle(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter catalog subtitle"
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 rounded-lg hover:bg-slate-50 transition-colors border border-slate-300"
          >
            <Filter className="w-4 h-4" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>

          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-600">
              {selectedCount} item{selectedCount !== 1 ? 's' : ''} selected
            </span>
            {selectedCount > 0 && (
              <button
                onClick={clearSelection}
                className="text-sm text-slate-600 hover:text-slate-800"
              >
                Clear
              </button>
            )}
            <button
              onClick={selectAll}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Select All
            </button>
            <button
              onClick={generateCatalogPDF}
              disabled={selectedCount === 0}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed"
            >
              <FileImage className="w-4 h-4" />
              Generate Catalog PDF
            </button>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Filter Items</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Item Type
              </label>
              <select
                value={filters.itemType}
                onChange={(e) => setFilters({ ...filters, itemType: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="stl_files">Jewelry Designs</option>
                <option value="loose_stones">Loose Stones</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Date From
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Date To
              </label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={loadItems}
                disabled={loading}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-300"
              >
                {loading ? 'Loading...' : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-slate-600 mt-4">Loading items...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allItems.map(item => (
            <div
              key={item.id}
              onClick={() => toggleItemSelection(item.id)}
              className={`bg-white rounded-xl border-2 cursor-pointer transition-all hover:shadow-lg ${
                selectedItems.has(item.id)
                  ? 'border-blue-500 shadow-md'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="relative">
                {item.images.length > 0 ? (
                  <img
                    src={item.images[0]}
                    alt={item.name}
                    className="w-full h-48 object-cover rounded-t-xl"
                  />
                ) : (
                  <div className="w-full h-48 bg-gradient-to-br from-slate-100 to-slate-200 rounded-t-xl flex items-center justify-center">
                    <Eye className="w-12 h-12 text-slate-400" />
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  {selectedItems.has(item.id) ? (
                    <CheckSquare className="w-6 h-6 text-blue-600 bg-white rounded" />
                  ) : (
                    <Square className="w-6 h-6 text-slate-400 bg-white rounded" />
                  )}
                </div>
              </div>

              <div className="p-4">
                <h3 className="font-semibold text-slate-800 mb-1 truncate">{item.name}</h3>
                {item.price > 0 && (
                  <p className="text-lg font-bold text-green-600 mb-2">${item.price.toFixed(2)}</p>
                )}
                <div className="space-y-1 text-sm text-slate-600">
                  {Object.entries(item.specs).slice(0, 3).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="font-medium">{key}:</span>
                      <span className="text-slate-700">{value}</span>
                    </div>
                  ))}
                </div>
                {item.description && (
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2">{item.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && allItems.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-slate-200">
          <p className="text-slate-600">No items found. Try adjusting your filters.</p>
        </div>
      )}
    </div>
  );
}
