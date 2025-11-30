import { useState, useEffect } from 'react';
import { Filter, Download, Printer, Mail, Eye, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import ReportPreviewModal from './ReportPreviewModal';
import { generateOrdersReportPDF } from '../lib/reportGenerator';

interface OrderFilters {
  workshopId: string;
  status: string;
  metalType: string;
  dateFrom: string;
  dateTo: string;
  minTotal: string;
  maxTotal: string;
}

interface OrderData {
  id: string;
  operation_number: string;
  customer_name: string;
  customer_email: string;
  total_price: number;
  status: string;
  workshop_assignments?: {
    workshop_name: string;
    assigned_at: string;
    status: string;
  }[];
  workshop_order_items?: {
    stl_file_id: string;
    quantity: number;
    stl_files?: {
      model_number: string;
      piece_type: string;
    };
  }[];
  created_at: string;
}

export default function OrdersReport() {
  const [filters, setFilters] = useState<OrderFilters>({
    workshopId: '',
    status: '',
    metalType: '',
    dateFrom: '',
    dateTo: '',
    minTotal: '',
    maxTotal: '',
  });

  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(true);

  const [workshops, setWorkshops] = useState<{ id: string; workshop_name: string }[]>([]);

  useEffect(() => {
    loadWorkshops();
  }, []);

  const loadWorkshops = async () => {
    const { data } = await supabase
      .from('workshop_assignments')
      .select('workshop_name')
      .order('workshop_name');

    if (data) {
      const uniqueWorkshops = Array.from(
        new Map(data.map(w => [w.workshop_name, w])).values()
      );
      setWorkshops(uniqueWorkshops.map((w, i) => ({ id: w.workshop_name, workshop_name: w.workshop_name })));
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('workshop_orders')
        .select(`
          *,
          workshop_assignments (
            workshop_name,
            assigned_at,
            status
          ),
          workshop_order_items (
            stl_file_id,
            quantity,
            stl_files (
              model_number,
              piece_type
            )
          )
        `);

      if (filters.workshopId) {
        query = query.eq('workshop_assignments.workshop_name', filters.workshopId);
      }
      if (filters.status) {
        query = query.eq('status', filters.status);
      }
      if (filters.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }
      if (filters.dateTo) {
        query = query.lte('created_at', filters.dateTo + 'T23:59:59');
      }
      if (filters.minTotal) {
        query = query.gte('total_price', parseFloat(filters.minTotal));
      }
      if (filters.maxTotal) {
        query = query.lte('total_price', parseFloat(filters.maxTotal));
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      let filteredData = data || [];

      if (filters.metalType) {
        filteredData = filteredData.filter(order =>
          order.metal_type === filters.metalType
        );
      }

      setOrders(filteredData);

      const totalRevenue = filteredData.reduce((sum, order) => sum + (order.total_price || 0), 0);
      const statusCounts = filteredData.reduce((acc, order) => {
        acc[order.status] = (acc[order.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      setReportData({
        orders: filteredData,
        filters: filters,
        summary: {
          totalOrders: filteredData.length,
          totalRevenue: totalRevenue,
          averageOrderValue: filteredData.length ? totalRevenue / filteredData.length : 0,
          statusBreakdown: statusCounts,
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
      await generateOrdersReportPDF(reportData);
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
      workshopId: '',
      status: '',
      metalType: '',
      dateFrom: '',
      dateTo: '',
      minTotal: '',
      maxTotal: '',
    });
    setOrders([]);
    setReportData(null);
  };

  const statusOptions = ['pending', 'in_production', 'quality_check', 'ready_for_delivery', 'delivered', 'cancelled'];
  const metalTypes = ['14K Yellow Gold', '14K White Gold', '14K Rose Gold', '18K Yellow Gold', '18K White Gold', '18K Rose Gold', 'Platinum', 'Silver'];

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
                Workshop
              </label>
              <select
                value={filters.workshopId}
                onChange={(e) => setFilters({ ...filters, workshopId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Workshops</option>
                {workshops.map(workshop => (
                  <option key={workshop.id} value={workshop.workshop_name}>{workshop.workshop_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Statuses</option>
                {statusOptions.map(status => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Metal Type
              </label>
              <select
                value={filters.metalType}
                onChange={(e) => setFilters({ ...filters, metalType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Metals</option>
                {metalTypes.map(metal => (
                  <option key={metal} value={metal}>{metal}</option>
                ))}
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

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Min Total ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={filters.minTotal}
                onChange={(e) => setFilters({ ...filters, minTotal: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Max Total ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={filters.maxTotal}
                onChange={(e) => setFilters({ ...filters, maxTotal: e.target.value })}
                placeholder="0.00"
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-sm text-blue-600 font-medium">Total Orders</div>
                <div className="text-2xl font-bold text-blue-900">{reportData.summary.totalOrders}</div>
              </div>
              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-sm text-green-600 font-medium">Total Revenue</div>
                <div className="text-2xl font-bold text-green-900">${reportData.summary.totalRevenue.toFixed(2)}</div>
              </div>
              <div className="bg-purple-50 rounded-lg p-4">
                <div className="text-sm text-purple-600 font-medium">Avg Order Value</div>
                <div className="text-2xl font-bold text-purple-900">${reportData.summary.averageOrderValue.toFixed(2)}</div>
              </div>
            </div>

            {Object.keys(reportData.summary.statusBreakdown).length > 0 && (
              <div className="mb-6 p-4 bg-slate-50 rounded-lg">
                <h4 className="text-sm font-semibold text-slate-700 mb-3">Status Breakdown</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(reportData.summary.statusBreakdown).map(([status, count]) => (
                    <div key={status} className="text-center">
                      <div className="text-xs text-slate-600 capitalize">{status.replace(/_/g, ' ')}</div>
                      <div className="text-lg font-bold text-slate-800">{count as number}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Order #</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Customer</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Workshop</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Date</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">{order.operation_number}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{order.customer_name}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {order.workshop_assignments?.[0]?.workshop_name || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                          order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                          order.status === 'in_production' ? 'bg-blue-100 text-blue-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {order.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-800 text-right font-medium">
                        ${order.total_price?.toFixed(2)}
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
          reportType="orders"
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}
