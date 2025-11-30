import { useState, useEffect } from 'react';
import { Filter, Download, Printer, Mail, Eye, X, FileSpreadsheet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import ReportPreviewModal from './ReportPreviewModal';
import { generateInventoryReportPDF } from '../lib/reportGenerator';

interface InventoryFilters {
  stoneType: string;
  shape: string;
  minCarat: string;
  maxCarat: string;
  minValue: string;
  maxValue: string;
  supplier: string;
  dateFrom: string;
  dateTo: string;
}

interface StoneData {
  id: string;
  stone_type: string;
  shape: string;
  carat_weight: number;
  cost_per_carat: number;
  total_cost: number;
  supplier: string;
  created_at: string;
  color?: string;
  clarity?: string;
  certificate_number?: string;
}

export default function InventoryReport() {
  const [filters, setFilters] = useState<InventoryFilters>({
    stoneType: '',
    shape: '',
    minCarat: '',
    maxCarat: '',
    minValue: '',
    maxValue: '',
    supplier: '',
    dateFrom: '',
    dateTo: '',
  });

  const [stones, setStones] = useState<StoneData[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(true);

  const [availableTypes, setAvailableTypes] = useState<string[]>([]);
  const [availableShapes, setAvailableShapes] = useState<string[]>([]);
  const [availableSuppliers, setAvailableSuppliers] = useState<string[]>([]);

  useEffect(() => {
    loadFilterOptions();
  }, []);

  const loadFilterOptions = async () => {
    const { data } = await supabase
      .from('loose_stones')
      .select('stone_type, shape, supplier');

    if (data) {
      const types = [...new Set(data.map(s => s.stone_type).filter(Boolean))];
      const shapes = [...new Set(data.map(s => s.shape).filter(Boolean))];
      const suppliers = [...new Set(data.map(s => s.supplier).filter(Boolean))];

      setAvailableTypes(types as string[]);
      setAvailableShapes(shapes as string[]);
      setAvailableSuppliers(suppliers as string[]);
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      let query = supabase.from('loose_stones').select('*');

      if (filters.stoneType) {
        query = query.eq('stone_type', filters.stoneType);
      }
      if (filters.shape) {
        query = query.eq('shape', filters.shape);
      }
      if (filters.minCarat) {
        query = query.gte('carat_weight', parseFloat(filters.minCarat));
      }
      if (filters.maxCarat) {
        query = query.lte('carat_weight', parseFloat(filters.maxCarat));
      }
      if (filters.minValue) {
        query = query.gte('total_cost', parseFloat(filters.minValue));
      }
      if (filters.maxValue) {
        query = query.lte('total_cost', parseFloat(filters.maxValue));
      }
      if (filters.supplier) {
        query = query.eq('supplier', filters.supplier);
      }
      if (filters.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }
      if (filters.dateTo) {
        query = query.lte('created_at', filters.dateTo + 'T23:59:59');
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      setStones(data || []);

      const totalValue = (data || []).reduce((sum, stone) => sum + (stone.total_cost || 0), 0);
      const totalCarats = (data || []).reduce((sum, stone) => sum + (stone.carat_weight || 0), 0);

      setReportData({
        stones: data || [],
        filters: filters,
        summary: {
          totalStones: data?.length || 0,
          totalValue: totalValue,
          totalCarats: totalCarats,
          averageValue: data?.length ? totalValue / data.length : 0,
        },
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Error generating report');
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = () => {
    if (reportData) {
      setShowPreview(true);
    }
  };

  const handleDownloadPDF = async () => {
    if (!reportData) return;
    try {
      await generateInventoryReportPDF(reportData);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF');
    }
  };

  const handlePrint = () => {
    if (!reportData) return;
    window.print();
  };

  const handleEmail = () => {
    if (!reportData) return;
    alert('Email functionality coming soon. Report will be sent to configured email.');
  };

  const clearFilters = () => {
    setFilters({
      stoneType: '',
      shape: '',
      minCarat: '',
      maxCarat: '',
      minValue: '',
      maxValue: '',
      supplier: '',
      dateFrom: '',
      dateTo: '',
    });
    setStones([]);
    setReportData(null);
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <Filter className="w-4 h-4" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
          {Object.values(filters).some(v => v) && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
            >
              <X className="w-4 h-4" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Filter Options</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Stone Type
              </label>
              <select
                value={filters.stoneType}
                onChange={(e) => setFilters({ ...filters, stoneType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                {availableTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Shape
              </label>
              <select
                value={filters.shape}
                onChange={(e) => setFilters({ ...filters, shape: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Shapes</option>
                {availableShapes.map(shape => (
                  <option key={shape} value={shape}>{shape}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Supplier
              </label>
              <select
                value={filters.supplier}
                onChange={(e) => setFilters({ ...filters, supplier: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Suppliers</option>
                {availableSuppliers.map(supplier => (
                  <option key={supplier} value={supplier}>{supplier}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Min Carat
              </label>
              <input
                type="number"
                step="0.01"
                value={filters.minCarat}
                onChange={(e) => setFilters({ ...filters, minCarat: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Max Carat
              </label>
              <input
                type="number"
                step="0.01"
                value={filters.maxCarat}
                onChange={(e) => setFilters({ ...filters, maxCarat: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Min Value ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={filters.minValue}
                onChange={(e) => setFilters({ ...filters, minValue: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Max Value ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={filters.maxValue}
                onChange={(e) => setFilters({ ...filters, maxValue: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Date From
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="mt-6">
            <button
              onClick={handleGenerateReport}
              disabled={loading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
            >
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>
      )}

      {reportData && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-800">Report Summary</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handlePreview}
                  className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm text-sm font-medium"
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Preview</span>
                </button>
                <button
                  onClick={handleDownloadPDF}
                  className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm text-sm font-medium"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">PDF</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 px-3 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors shadow-sm text-sm font-medium"
                >
                  <Printer className="w-4 h-4" />
                  <span className="hidden sm:inline">Print</span>
                </button>
                <button
                  onClick={handleEmail}
                  className="flex items-center gap-2 px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors shadow-sm text-sm font-medium"
                >
                  <Mail className="w-4 h-4" />
                  <span className="hidden sm:inline">Email</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-sm text-blue-600 font-medium">Total Stones</div>
                <div className="text-2xl font-bold text-blue-900">{reportData.summary.totalStones}</div>
              </div>
              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-sm text-green-600 font-medium">Total Value</div>
                <div className="text-2xl font-bold text-green-900">${reportData.summary.totalValue.toFixed(2)}</div>
              </div>
              <div className="bg-purple-50 rounded-lg p-4">
                <div className="text-sm text-purple-600 font-medium">Total Carats</div>
                <div className="text-2xl font-bold text-purple-900">{reportData.summary.totalCarats.toFixed(2)}</div>
              </div>
              <div className="bg-amber-50 rounded-lg p-4">
                <div className="text-sm text-amber-600 font-medium">Avg Value</div>
                <div className="text-2xl font-bold text-amber-900">${reportData.summary.averageValue.toFixed(2)}</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Shape</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Carat</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Color</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Clarity</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Supplier</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {stones.map((stone) => (
                    <tr key={stone.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm text-slate-800">{stone.stone_type}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{stone.shape}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{stone.carat_weight?.toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{stone.color || '-'}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{stone.clarity || '-'}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{stone.supplier || '-'}</td>
                      <td className="px-4 py-3 text-sm text-slate-800 text-right font-medium">
                        ${stone.total_cost?.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showPreview && reportData && (
        <ReportPreviewModal
          reportData={reportData}
          reportType="inventory"
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}
