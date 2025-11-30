import { X, Download, Printer, Mail } from 'lucide-react';
import { generateInventoryReportPDF, generateOrdersReportPDF, generateFinancialReportPDF } from '../lib/reportGenerator';

interface ReportPreviewModalProps {
  reportData: any;
  reportType: 'inventory' | 'orders' | 'financial';
  onClose: () => void;
}

export default function ReportPreviewModal({ reportData, reportType, onClose }: ReportPreviewModalProps) {
  const handleDownloadPDF = async () => {
    try {
      if (reportType === 'inventory') {
        await generateInventoryReportPDF(reportData);
      } else if (reportType === 'orders') {
        await generateOrdersReportPDF(reportData);
      } else if (reportType === 'financial') {
        await generateFinancialReportPDF(reportData);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF');
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(getPreviewHTML());
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleEmail = () => {
    alert('Email functionality coming soon. Report will be sent to configured email.');
  };

  const getPreviewHTML = () => {
    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${reportType.toUpperCase()} Report</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 40px;
            color: #333;
          }
          h1 {
            text-align: center;
            color: #1e40af;
            margin-bottom: 10px;
          }
          .generated-date {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-bottom: 30px;
          }
          .summary {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
          }
          .summary h2 {
            font-size: 18px;
            margin-bottom: 15px;
            color: #1e40af;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
          }
          .summary-item {
            background: white;
            padding: 12px;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
          }
          .summary-label {
            font-size: 12px;
            color: #64748b;
            font-weight: 600;
            margin-bottom: 4px;
          }
          .summary-value {
            font-size: 20px;
            font-weight: bold;
            color: #1e293b;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          th {
            background: #1e40af;
            color: white;
            padding: 12px;
            text-align: left;
            font-size: 12px;
            font-weight: 600;
          }
          td {
            padding: 10px 12px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 12px;
          }
          tr:hover {
            background: #f8f9fa;
          }
          .filters {
            background: #fef3c7;
            padding: 15px;
            border-radius: 6px;
            margin-bottom: 20px;
            border-left: 4px solid #f59e0b;
          }
          .filters h3 {
            font-size: 14px;
            margin-bottom: 10px;
            color: #92400e;
          }
          .filters p {
            font-size: 12px;
            color: #78350f;
            margin: 4px 0;
          }
        </style>
      </head>
      <body>
    `;

    html += `<h1>${reportType.toUpperCase()} Report</h1>`;
    html += `<div class="generated-date">Generated: ${new Date(reportData.generatedAt).toLocaleString()}</div>`;

    if (reportType === 'inventory') {
      html += `
        <div class="summary">
          <h2>Summary</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <div class="summary-label">Total Stones</div>
              <div class="summary-value">${reportData.summary.totalStones}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Total Value</div>
              <div class="summary-value">$${reportData.summary.totalValue.toFixed(2)}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Total Carats</div>
              <div class="summary-value">${reportData.summary.totalCarats.toFixed(2)}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Average Value</div>
              <div class="summary-value">$${reportData.summary.averageValue.toFixed(2)}</div>
            </div>
          </div>
        </div>
      `;

      if (Object.values(reportData.filters).some((v: any) => v)) {
        html += '<div class="filters"><h3>Applied Filters</h3>';
        if (reportData.filters.stoneType) html += `<p>Stone Type: ${reportData.filters.stoneType}</p>`;
        if (reportData.filters.shape) html += `<p>Shape: ${reportData.filters.shape}</p>`;
        if (reportData.filters.supplier) html += `<p>Supplier: ${reportData.filters.supplier}</p>`;
        html += '</div>';
      }

      html += `
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Shape</th>
              <th>Carat</th>
              <th>Color</th>
              <th>Clarity</th>
              <th>Supplier</th>
              <th style="text-align: right;">Value</th>
            </tr>
          </thead>
          <tbody>
      `;

      reportData.stones.forEach((stone: any) => {
        html += `
          <tr>
            <td>${stone.stone_type || '-'}</td>
            <td>${stone.shape || '-'}</td>
            <td>${stone.carat_weight?.toFixed(2) || '-'}</td>
            <td>${stone.color || '-'}</td>
            <td>${stone.clarity || '-'}</td>
            <td>${stone.supplier || '-'}</td>
            <td style="text-align: right; font-weight: 600;">$${stone.total_cost?.toFixed(2) || '0'}</td>
          </tr>
        `;
      });

      html += '</tbody></table>';
    } else if (reportType === 'orders') {
      html += `
        <div class="summary">
          <h2>Summary</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <div class="summary-label">Total Orders</div>
              <div class="summary-value">${reportData.summary.totalOrders}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Total Revenue</div>
              <div class="summary-value">$${reportData.summary.totalRevenue.toFixed(2)}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Average Order Value</div>
              <div class="summary-value">$${reportData.summary.averageOrderValue.toFixed(2)}</div>
            </div>
          </div>
        </div>
      `;

      if (Object.values(reportData.filters).some((v: any) => v)) {
        html += '<div class="filters"><h3>Applied Filters</h3>';
        if (reportData.filters.workshopId) html += `<p>Workshop: ${reportData.filters.workshopId}</p>`;
        if (reportData.filters.status) html += `<p>Status: ${reportData.filters.status}</p>`;
        if (reportData.filters.metalType) html += `<p>Metal Type: ${reportData.filters.metalType}</p>`;
        html += '</div>';
      }

      html += `
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Workshop</th>
              <th>Status</th>
              <th>Date</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
      `;

      reportData.orders.forEach((order: any) => {
        html += `
          <tr>
            <td>${order.operation_number || '-'}</td>
            <td>${order.customer_name || '-'}</td>
            <td>${order.workshop_assignments?.[0]?.workshop_name || '-'}</td>
            <td>${order.status || '-'}</td>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
            <td style="text-align: right; font-weight: 600;">$${order.total_price?.toFixed(2) || '0'}</td>
          </tr>
        `;
      });

      html += '</tbody></table>';
    } else if (reportType === 'financial') {
      html += `
        <div class="summary">
          <h2>Financial Summary</h2>
          <div class="summary-grid">
            <div class="summary-item" style="background: #dcfce7;">
              <div class="summary-label" style="color: #166534;">Total Income</div>
              <div class="summary-value" style="color: #15803d;">$${reportData.summary.totalIncome.toFixed(2)}</div>
            </div>
            <div class="summary-item" style="background: #fee2e2;">
              <div class="summary-label" style="color: #991b1b;">Total Expenses</div>
              <div class="summary-value" style="color: #dc2626;">$${reportData.summary.totalExpense.toFixed(2)}</div>
            </div>
            <div class="summary-item" style="background: ${reportData.summary.netProfit >= 0 ? '#dbeafe' : '#fed7aa'};">
              <div class="summary-label" style="color: ${reportData.summary.netProfit >= 0 ? '#1e40af' : '#ea580c'};">Net Profit/Loss</div>
              <div class="summary-value" style="color: ${reportData.summary.netProfit >= 0 ? '#1e40af' : '#ea580c'};">$${reportData.summary.netProfit.toFixed(2)}</div>
            </div>
            <div class="summary-item" style="background: #f3e8ff;">
              <div class="summary-label" style="color: #6b21a8;">Profit Margin</div>
              <div class="summary-value" style="color: #7c3aed;">${reportData.summary.profitMargin.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      `;

      if (reportData.filters.transactionType !== 'all' || reportData.filters.category || reportData.filters.dateFrom || reportData.filters.dateTo) {
        html += '<div class="filters"><h3>Applied Filters</h3>';
        if (reportData.filters.transactionType !== 'all') html += `<p>Transaction Type: ${reportData.filters.transactionType}</p>`;
        if (reportData.filters.category) html += `<p>Category: ${reportData.filters.category}</p>`;
        if (reportData.filters.dateFrom || reportData.filters.dateTo) {
          html += `<p>Date Range: ${reportData.filters.dateFrom || 'Start'} - ${reportData.filters.dateTo || 'End'}</p>`;
        }
        html += '</div>';
      }

      html += `
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Category</th>
              <th>Description</th>
              <th>Reference</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
      `;

      reportData.transactions.forEach((transaction: any) => {
        const amountColor = transaction.type === 'income' ? '#15803d' : '#dc2626';
        html += `
          <tr>
            <td>${new Date(transaction.date).toLocaleDateString()}</td>
            <td><span style="color: ${amountColor}; font-weight: 600;">${transaction.type}</span></td>
            <td>${transaction.category || '-'}</td>
            <td>${transaction.description || '-'}</td>
            <td>${transaction.reference || '-'}</td>
            <td style="text-align: right; font-weight: 600; color: ${amountColor};">
              ${transaction.type === 'income' ? '+' : '-'}$${transaction.amount.toFixed(2)}
            </td>
          </tr>
        `;
      });

      html += '</tbody></table>';
    }

    html += '</body></html>';
    return html;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h2 className="text-2xl font-bold text-slate-800">Report Preview</h2>
          <div className="flex items-center flex-wrap gap-2">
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
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors ml-2"
              title="Close"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div
            className="bg-white shadow-lg rounded-lg p-8"
            dangerouslySetInnerHTML={{ __html: getPreviewHTML().replace(/<!DOCTYPE html>|<html>|<head>.*?<\/head>|<body>|<\/body>|<\/html>/gs, '') }}
          />
        </div>
      </div>
    </div>
  );
}
