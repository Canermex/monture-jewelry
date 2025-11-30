import type { FabricationOrder, StlFile } from './database.types';

interface OrderItem {
  stl_files: StlFile;
  quantity: number;
  metal_type: string | null;
  metal_color: string | null;
  size: string | null;
  weight: number | null;
  notes: string | null;
}

interface Workshop {
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
}

export function generateThermalReceipt(
  order: FabricationOrder,
  orderItems: OrderItem[],
  workshop: Workshop | null
): string {
  const lines: string[] = [];
  const width = 42;

  const center = (text: string) => {
    const padding = Math.max(0, Math.floor((width - text.length) / 2));
    return ' '.repeat(padding) + text;
  };

  const line = () => '='.repeat(width);
  const dottedLine = () => '-'.repeat(width);

  lines.push(center('WORKSHOP ORDER RECEIPT'));
  lines.push(line());
  lines.push('');

  lines.push(`Order: ${order.order_number}`);
  if (order.operation_number) {
    lines.push(`Op. #: ${order.operation_number}`);
  }
  lines.push(`Date: ${new Date(order.created_at).toLocaleDateString()}`);
  lines.push('');

  if (workshop) {
    lines.push(dottedLine());
    lines.push('WORKSHOP:');
    lines.push(workshop.name);
    if (workshop.contact_person) {
      lines.push(`Contact: ${workshop.contact_person}`);
    }
    if (workshop.phone) {
      lines.push(`Phone: ${workshop.phone}`);
    }
    lines.push('');
  }

  lines.push(dottedLine());
  lines.push('ORDER DETAILS:');
  lines.push('');
  lines.push(`Status: ${order.status}`);
  if (order.expected_delivery_date) {
    lines.push(`Expected: ${new Date(order.expected_delivery_date).toLocaleDateString()}`);
  }
  if (order.return_date) {
    lines.push(`Return: ${new Date(order.return_date).toLocaleDateString()}`);
  }
  lines.push('');

  lines.push(line());
  lines.push(center(`ITEMS (${orderItems.length})`));
  lines.push(line());

  orderItems.forEach((item, index) => {
    lines.push('');
    lines.push(`#${index + 1} ${item.stl_files.name}`);
    lines.push(`   Qty: ${item.quantity}`);

    if (item.metal_type) {
      let metalInfo = item.metal_type;
      if (item.metal_color) metalInfo += ` ${item.metal_color}`;
      lines.push(`   Metal: ${metalInfo}`);
    }

    if (item.size) {
      lines.push(`   Size: ${item.size}`);
    }

    if (item.weight) {
      lines.push(`   Weight: ${item.weight}g`);
    }

    if (item.notes) {
      lines.push(`   Notes: ${item.notes}`);
    }
  });

  lines.push('');
  lines.push(line());

  if (order.notes) {
    lines.push('');
    lines.push('ADDITIONAL NOTES:');
    const wrappedNotes = wrapText(order.notes, width);
    wrappedNotes.forEach(noteLine => lines.push(noteLine));
    lines.push('');
  }

  if (order.total_price) {
    lines.push('');
    lines.push(dottedLine());
    const totalText = `TOTAL: $${order.total_price.toFixed(2)}`;
    lines.push(center(totalText));
    lines.push(dottedLine());
  }

  lines.push('');
  lines.push(center('Thank you!'));
  lines.push('');
  lines.push('');
  lines.push('');
  lines.push('');

  return lines.join('\n');
}

function wrapText(text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  words.forEach(word => {
    if ((currentLine + ' ' + word).trim().length <= maxWidth) {
      currentLine = (currentLine + ' ' + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  });

  if (currentLine) lines.push(currentLine);
  return lines;
}

export function printThermalReceipt(receiptText: string) {
  const printContainer = document.createElement('div');
  printContainer.id = 'thermal-receipt-print';
  printContainer.style.display = 'none';

  const escapedText = receiptText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  printContainer.innerHTML = `
    <style id="thermal-print-styles">
      @media print {
        body * {
          visibility: hidden;
        }

        #thermal-receipt-print,
        #thermal-receipt-print * {
          visibility: visible;
        }

        #thermal-receipt-print {
          position: absolute;
          left: 0;
          top: 0;
          width: 80mm;
        }

        @page {
          size: 80mm auto;
          margin: 0;
        }
      }

      #thermal-receipt-print pre {
        font-family: 'Courier New', Courier, monospace;
        font-size: 12px;
        line-height: 1.4;
        white-space: pre-wrap;
        word-wrap: break-word;
        margin: 0;
        padding: 10px;
      }
    </style>
    <pre>${escapedText}</pre>
  `;

  document.body.appendChild(printContainer);

  window.print();

  setTimeout(() => {
    const element = document.getElementById('thermal-receipt-print');
    const styles = document.getElementById('thermal-print-styles');
    if (element) element.remove();
    if (styles) styles.remove();
  }, 1000);
}
