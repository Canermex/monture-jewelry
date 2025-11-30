import { useState } from 'react';
import { FileText, Package, DollarSign, FileBarChart, BookOpen } from 'lucide-react';
import InventoryReport from './InventoryReport';
import OrdersReport from './OrdersReport';
import FinancialReport from './FinancialReport';
import CatalogReport from './CatalogReport';

type ReportType = 'inventory' | 'orders' | 'financial' | 'catalog';

export default function ReportsManager() {
  const [activeReport, setActiveReport] = useState<ReportType>('inventory');

  const reportTypes = [
    { id: 'inventory' as ReportType, label: 'Inventory Reports', icon: Package },
    { id: 'orders' as ReportType, label: 'Order Reports', icon: FileText },
    { id: 'financial' as ReportType, label: 'Financial Reports', icon: DollarSign },
    { id: 'catalog' as ReportType, label: 'Catalog Export', icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileBarChart className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Reports & Analytics</h1>
            <p className="text-slate-600">Generate detailed reports with custom filters</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="border-b border-slate-200">
          <div className="flex space-x-1 p-2">
            {reportTypes.map((report) => {
              const Icon = report.icon;
              return (
                <button
                  key={report.id}
                  onClick={() => setActiveReport(report.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    activeReport === report.id
                      ? 'bg-blue-50 text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {report.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {activeReport === 'inventory' && <InventoryReport />}
          {activeReport === 'orders' && <OrdersReport />}
          {activeReport === 'financial' && <FinancialReport />}
          {activeReport === 'catalog' && <CatalogReport />}
        </div>
      </div>
    </div>
  );
}
