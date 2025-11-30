import jsPDF from 'jspdf';

export async function generateInventoryReportPDF(reportData: any) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPosition = 20;

  doc.setFontSize(20);
  doc.text('Inventory Report', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  doc.setFontSize(10);
  doc.text(`Generated: ${new Date(reportData.generatedAt).toLocaleString()}`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;

  doc.setFontSize(14);
  doc.text('Summary', 20, yPosition);
  yPosition += 8;

  doc.setFontSize(10);
  doc.text(`Total Stones: ${reportData.summary.totalStones}`, 20, yPosition);
  yPosition += 6;
  doc.text(`Total Value: $${reportData.summary.totalValue.toFixed(2)}`, 20, yPosition);
  yPosition += 6;
  doc.text(`Total Carats: ${reportData.summary.totalCarats.toFixed(2)}`, 20, yPosition);
  yPosition += 6;
  doc.text(`Average Value: $${reportData.summary.averageValue.toFixed(2)}`, 20, yPosition);
  yPosition += 12;

  if (Object.values(reportData.filters).some((v: any) => v)) {
    doc.setFontSize(12);
    doc.text('Applied Filters:', 20, yPosition);
    yPosition += 6;
    doc.setFontSize(9);

    if (reportData.filters.stoneType) {
      doc.text(`Stone Type: ${reportData.filters.stoneType}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.shape) {
      doc.text(`Shape: ${reportData.filters.shape}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.minCarat || reportData.filters.maxCarat) {
      doc.text(`Carat Range: ${reportData.filters.minCarat || '0'} - ${reportData.filters.maxCarat || '∞'}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.supplier) {
      doc.text(`Supplier: ${reportData.filters.supplier}`, 25, yPosition);
      yPosition += 5;
    }
    yPosition += 10;
  }

  doc.setFontSize(14);
  doc.text('Detailed Inventory', 20, yPosition);
  yPosition += 8;

  doc.setFontSize(8);
  const headers = ['Type', 'Shape', 'Carat', 'Color', 'Clarity', 'Supplier', 'Value'];
  const colWidths = [30, 25, 15, 15, 15, 30, 20];
  let xPosition = 15;

  headers.forEach((header, i) => {
    doc.text(header, xPosition, yPosition);
    xPosition += colWidths[i];
  });
  yPosition += 5;

  doc.line(15, yPosition, pageWidth - 15, yPosition);
  yPosition += 5;

  reportData.stones.forEach((stone: any, index: number) => {
    if (yPosition > 270) {
      doc.addPage();
      yPosition = 20;
    }

    xPosition = 15;
    doc.text(stone.stone_type?.substring(0, 12) || '-', xPosition, yPosition);
    xPosition += colWidths[0];
    doc.text(stone.shape?.substring(0, 10) || '-', xPosition, yPosition);
    xPosition += colWidths[1];
    doc.text(stone.carat_weight?.toFixed(2) || '0', xPosition, yPosition);
    xPosition += colWidths[2];
    doc.text(stone.color?.substring(0, 6) || '-', xPosition, yPosition);
    xPosition += colWidths[3];
    doc.text(stone.clarity?.substring(0, 6) || '-', xPosition, yPosition);
    xPosition += colWidths[4];
    doc.text(stone.supplier?.substring(0, 12) || '-', xPosition, yPosition);
    xPosition += colWidths[5];
    doc.text(`$${stone.total_cost?.toFixed(2) || '0'}`, xPosition, yPosition);

    yPosition += 6;
  });

  doc.save(`inventory-report-${Date.now()}.pdf`);
}

export async function generateOrdersReportPDF(reportData: any) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPosition = 20;

  doc.setFontSize(20);
  doc.text('Orders Report', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  doc.setFontSize(10);
  doc.text(`Generated: ${new Date(reportData.generatedAt).toLocaleString()}`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;

  doc.setFontSize(14);
  doc.text('Summary', 20, yPosition);
  yPosition += 8;

  doc.setFontSize(10);
  doc.text(`Total Orders: ${reportData.summary.totalOrders}`, 20, yPosition);
  yPosition += 6;
  doc.text(`Total Revenue: $${reportData.summary.totalRevenue.toFixed(2)}`, 20, yPosition);
  yPosition += 6;
  doc.text(`Average Order Value: $${reportData.summary.averageOrderValue.toFixed(2)}`, 20, yPosition);
  yPosition += 12;

  if (Object.keys(reportData.summary.statusBreakdown).length > 0) {
    doc.setFontSize(12);
    doc.text('Status Breakdown:', 20, yPosition);
    yPosition += 6;
    doc.setFontSize(9);

    Object.entries(reportData.summary.statusBreakdown).forEach(([status, count]) => {
      doc.text(`${status.replace(/_/g, ' ')}: ${count}`, 25, yPosition);
      yPosition += 5;
    });
    yPosition += 5;
  }

  if (Object.values(reportData.filters).some((v: any) => v)) {
    doc.setFontSize(12);
    doc.text('Applied Filters:', 20, yPosition);
    yPosition += 6;
    doc.setFontSize(9);

    if (reportData.filters.workshopId) {
      doc.text(`Workshop: ${reportData.filters.workshopId}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.status) {
      doc.text(`Status: ${reportData.filters.status}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.metalType) {
      doc.text(`Metal Type: ${reportData.filters.metalType}`, 25, yPosition);
      yPosition += 5;
    }
    yPosition += 10;
  }

  doc.setFontSize(14);
  doc.text('Order Details', 20, yPosition);
  yPosition += 8;

  doc.setFontSize(8);
  const headers = ['Order #', 'Customer', 'Workshop', 'Status', 'Date', 'Total'];
  const colWidths = [25, 40, 35, 30, 25, 25];
  let xPosition = 15;

  headers.forEach((header, i) => {
    doc.text(header, xPosition, yPosition);
    xPosition += colWidths[i];
  });
  yPosition += 5;

  doc.line(15, yPosition, pageWidth - 15, yPosition);
  yPosition += 5;

  reportData.orders.forEach((order: any) => {
    if (yPosition > 270) {
      doc.addPage();
      yPosition = 20;
    }

    xPosition = 15;
    doc.text(order.operation_number?.substring(0, 10) || '-', xPosition, yPosition);
    xPosition += colWidths[0];
    doc.text(order.customer_name?.substring(0, 18) || '-', xPosition, yPosition);
    xPosition += colWidths[1];
    doc.text(order.workshop_assignments?.[0]?.workshop_name?.substring(0, 15) || '-', xPosition, yPosition);
    xPosition += colWidths[2];
    doc.text(order.status?.substring(0, 12) || '-', xPosition, yPosition);
    xPosition += colWidths[3];
    doc.text(new Date(order.created_at).toLocaleDateString(), xPosition, yPosition);
    xPosition += colWidths[4];
    doc.text(`$${order.total_price?.toFixed(2) || '0'}`, xPosition, yPosition);

    yPosition += 6;
  });

  doc.save(`orders-report-${Date.now()}.pdf`);
}

export async function generateFinancialReportPDF(reportData: any) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPosition = 20;

  doc.setFontSize(20);
  doc.text('Financial Report', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  doc.setFontSize(10);
  doc.text(`Generated: ${new Date(reportData.generatedAt).toLocaleString()}`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;

  doc.setFontSize(14);
  doc.text('Financial Summary', 20, yPosition);
  yPosition += 8;

  doc.setFontSize(10);
  doc.text(`Total Income: $${reportData.summary.totalIncome.toFixed(2)}`, 20, yPosition);
  yPosition += 6;
  doc.text(`Total Expenses: $${reportData.summary.totalExpense.toFixed(2)}`, 20, yPosition);
  yPosition += 6;

  const profitColor = reportData.summary.netProfit >= 0 ? [0, 128, 0] : [255, 0, 0];
  doc.setTextColor(profitColor[0], profitColor[1], profitColor[2]);
  doc.text(`Net Profit/Loss: $${reportData.summary.netProfit.toFixed(2)}`, 20, yPosition);
  doc.setTextColor(0, 0, 0);
  yPosition += 6;

  doc.text(`Profit Margin: ${reportData.summary.profitMargin.toFixed(1)}%`, 20, yPosition);
  yPosition += 12;

  if (Object.keys(reportData.summary.categoryBreakdown).length > 0) {
    doc.setFontSize(12);
    doc.text('Category Breakdown:', 20, yPosition);
    yPosition += 6;
    doc.setFontSize(9);

    Object.entries(reportData.summary.categoryBreakdown).forEach(([category, amounts]: [string, any]) => {
      let line = `${category}: `;
      if (amounts.income > 0) {
        line += `Income $${amounts.income.toFixed(2)} `;
      }
      if (amounts.expense > 0) {
        line += `Expense $${amounts.expense.toFixed(2)}`;
      }
      doc.text(line, 25, yPosition);
      yPosition += 5;
    });
    yPosition += 10;
  }

  if (reportData.filters.transactionType !== 'all' || reportData.filters.category || reportData.filters.dateFrom || reportData.filters.dateTo) {
    doc.setFontSize(12);
    doc.text('Applied Filters:', 20, yPosition);
    yPosition += 6;
    doc.setFontSize(9);

    if (reportData.filters.transactionType !== 'all') {
      doc.text(`Transaction Type: ${reportData.filters.transactionType}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.category) {
      doc.text(`Category: ${reportData.filters.category}`, 25, yPosition);
      yPosition += 5;
    }
    if (reportData.filters.dateFrom || reportData.filters.dateTo) {
      doc.text(`Date Range: ${reportData.filters.dateFrom || 'Start'} - ${reportData.filters.dateTo || 'End'}`, 25, yPosition);
      yPosition += 5;
    }
    yPosition += 10;
  }

  doc.setFontSize(14);
  doc.text('Transaction Details', 20, yPosition);
  yPosition += 8;

  doc.setFontSize(8);
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
  const colWidths = [25, 20, 30, 70, 25];
  let xPosition = 15;

  headers.forEach((header, i) => {
    doc.text(header, xPosition, yPosition);
    xPosition += colWidths[i];
  });
  yPosition += 5;

  doc.line(15, yPosition, pageWidth - 15, yPosition);
  yPosition += 5;

  reportData.transactions.forEach((transaction: any) => {
    if (yPosition > 270) {
      doc.addPage();
      yPosition = 20;
    }

    xPosition = 15;
    doc.text(new Date(transaction.date).toLocaleDateString(), xPosition, yPosition);
    xPosition += colWidths[0];

    const typeColor = transaction.type === 'income' ? [0, 128, 0] : [255, 0, 0];
    doc.setTextColor(typeColor[0], typeColor[1], typeColor[2]);
    doc.text(transaction.type, xPosition, yPosition);
    doc.setTextColor(0, 0, 0);
    xPosition += colWidths[1];

    doc.text(transaction.category?.substring(0, 12) || '-', xPosition, yPosition);
    xPosition += colWidths[2];
    doc.text(transaction.description?.substring(0, 30) || '-', xPosition, yPosition);
    xPosition += colWidths[3];

    doc.setTextColor(typeColor[0], typeColor[1], typeColor[2]);
    doc.text(`${transaction.type === 'income' ? '+' : '-'}$${transaction.amount.toFixed(2)}`, xPosition, yPosition);
    doc.setTextColor(0, 0, 0);

    yPosition += 6;
  });

  doc.save(`financial-report-${Date.now()}.pdf`);
}
