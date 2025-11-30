import { useState, useEffect } from 'react';
import { Filter, Download, Printer, Mail, Eye, X, TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import ReportPreviewModal from './ReportPreviewModal';
import { generateFinancialReportPDF } from '../lib/reportGenerator';

interface FinancialFilters {
  transactionType: 'all' | 'income' | 'expense';
  category: string;
  dateFrom: string;
  dateTo: string;
}

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  date: string;
  reference?: string;
}

export default function FinancialReport() {
  const [filters, setFilters] = useState<FinancialFilters>({
    transactionType: 'all',
    category: '',
    dateFrom: '',
    dateTo: '',
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(true);

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const incomeTransactions: Transaction[] = [];
      const expenseTransactions: Transaction[] = [];

      if (filters.transactionType === 'all' || filters.transactionType === 'income') {
        let orderQuery = supabase
          .from('workshop_orders')
          .select('id, operation_number, customer_name, total_price, created_at, status');

        if (filters.dateFrom) {
          orderQuery = orderQuery.gte('created_at', filters.dateFrom);
        }
        if (filters.dateTo) {
          orderQuery = orderQuery.lte('created_at', filters.dateTo + 'T23:59:59');
        }

        const { data: orders } = await orderQuery;

        if (orders) {
          orders.forEach(order => {
            incomeTransactions.push({
              id: order.id,
              type: 'income',
              category: 'Sales',
              amount: order.total_price || 0,
              description: `Order ${order.operation_number} - ${order.customer_name}`,
              date: order.created_at,
              reference: order.operation_number,
            });
          });
        }
      }

      if (filters.transactionType === 'all' || filters.transactionType === 'expense') {
        let stoneQuery = supabase
          .from('loose_stones')
          .select('id, stone_type, shape, carat_weight, total_cost, supplier, created_at');

        if (filters.dateFrom) {
          stoneQuery = stoneQuery.gte('created_at', filters.dateFrom);
        }
        if (filters.dateTo) {
          stoneQuery = stoneQuery.lte('created_at', filters.dateTo + 'T23:59:59');
        }

        const { data: stones } = await stoneQuery;

        if (stones) {
          stones.forEach(stone => {
            expenseTransactions.push({
              id: stone.id,
              type: 'expense',
              category: 'Stone Inventory',
              amount: stone.total_cost || 0,
              description: `${stone.stone_type} ${stone.shape} ${stone.carat_weight}ct - ${stone.supplier}`,
              date: stone.created_at,
            });
          });
        }
      }

      let allTransactions = [...incomeTransactions, ...expenseTransactions];

      if (filters.category) {
        allTransactions = allTransactions.filter(t => t.category === filters.category);
      }

      allTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setTransactions(allTransactions);

      const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
      const netProfit = totalIncome - totalExpense;

      const categoryBreakdown = allTransactions.reduce((acc, t) => {
        if (!acc[t.category]) {
          acc[t.category] = { income: 0, expense: 0 };
        }
        if (t.type === 'income') {
          acc[t.category].income += t.amount;
        } else {
          acc[t.category].expense += t.amount;
        }
        return acc;
      }, {} as Record<string, { income: number; expense: number }>);

      setReportData({
        transactions: allTransactions,
        filters: filters,
        summary: {
          totalIncome,
          totalExpense,
          netProfit,
          profitMargin: totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0,
          transactionCount: allTransactions.length,
          categoryBreakdown,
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
      await generateFinancialReportPDF(reportData);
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
      transactionType: 'all',
      category: '',
      dateFrom: '',
      dateTo: '',
    });
    setTransactions([]);
    setReportData(null);
  };

  const categories = ['Sales', 'Stone Inventory', 'Labor Costs', 'Materials', 'Overhead', 'Other'];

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
          {(filters.transactionType !== 'all' || filters.category || filters.dateFrom || filters.dateTo) && (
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Transaction Type
              </label>
              <select
                value={filters.transactionType}
                onChange={(e) => setFilters({ ...filters, transactionType: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Transactions</option>
                <option value="income">Income Only</option>
                <option value="expense">Expenses Only</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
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
              <h3 className="text-xl font-bold text-slate-800">Financial Summary</h3>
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
              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <div className="text-sm text-green-600 font-medium">Total Income</div>
                </div>
                <div className="text-2xl font-bold text-green-900">
                  ${reportData.summary.totalIncome.toFixed(2)}
                </div>
              </div>

              <div className="bg-red-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingDown className="w-4 h-4 text-red-600" />
                  <div className="text-sm text-red-600 font-medium">Total Expenses</div>
                </div>
                <div className="text-2xl font-bold text-red-900">
                  ${reportData.summary.totalExpense.toFixed(2)}
                </div>
              </div>

              <div className={`rounded-lg p-4 ${
                reportData.summary.netProfit >= 0 ? 'bg-blue-50' : 'bg-orange-50'
              }`}>
                <div className={`text-sm font-medium mb-1 ${
                  reportData.summary.netProfit >= 0 ? 'text-blue-600' : 'text-orange-600'
                }`}>
                  Net Profit/Loss
                </div>
                <div className={`text-2xl font-bold ${
                  reportData.summary.netProfit >= 0 ? 'text-blue-900' : 'text-orange-900'
                }`}>
                  ${reportData.summary.netProfit.toFixed(2)}
                </div>
              </div>

              <div className="bg-purple-50 rounded-lg p-4">
                <div className="text-sm text-purple-600 font-medium mb-1">Profit Margin</div>
                <div className="text-2xl font-bold text-purple-900">
                  {reportData.summary.profitMargin.toFixed(1)}%
                </div>
              </div>
            </div>

            {Object.keys(reportData.summary.categoryBreakdown).length > 0 && (
              <div className="mb-6 p-4 bg-slate-50 rounded-lg">
                <h4 className="text-sm font-semibold text-slate-700 mb-3">Category Breakdown</h4>
                <div className="space-y-2">
                  {Object.entries(reportData.summary.categoryBreakdown).map(([category, amounts]: [string, any]) => (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-sm text-slate-700 font-medium">{category}</span>
                      <div className="flex gap-4">
                        {amounts.income > 0 && (
                          <span className="text-sm text-green-600">+${amounts.income.toFixed(2)}</span>
                        )}
                        {amounts.expense > 0 && (
                          <span className="text-sm text-red-600">-${amounts.expense.toFixed(2)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Category</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Description</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Reference</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {new Date(transaction.date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          transaction.type === 'income'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {transaction.type === 'income' ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {transaction.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">{transaction.category}</td>
                      <td className="px-4 py-3 text-sm text-slate-800">{transaction.description}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{transaction.reference || '-'}</td>
                      <td className={`px-4 py-3 text-sm text-right font-medium ${
                        transaction.type === 'income' ? 'text-green-700' : 'text-red-700'
                      }`}>
                        {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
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
          reportType="financial"
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}
