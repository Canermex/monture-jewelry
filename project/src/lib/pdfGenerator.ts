import { jsPDF } from 'jspdf';
import type { StlFile } from './database.types';
import { supabase } from './supabase';

interface StoneRequirement {
  shape: string | null;
  size: string | null;
  quantity: number;
  position: string | null;
  stone_type: string;
  carat_weight?: number | null;
}

async function loadImageAsBase64(url: string): Promise<string | null> {
  try {
    if (!url || url.trim() === '') return null;

    const response = await fetch(url);
    if (!response.ok) return null;

    const blob = await response.blob();
    if (blob.size === 0) return null;

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error loading image:', error);
    return null;
  }
}

export async function generateItemPDFPreview(item: StlFile): Promise<jsPDF> {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 12;
  let yPos = margin;

  pdf.setFillColor(255, 140, 0);
  pdf.rect(0, 0, pageWidth, 22, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text(item.model_number, margin, 13);

  if (item.barcode) {
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Barcode: ${item.barcode}`, pageWidth - margin - 35, 13);
  }

  yPos = 28;

  let allImageUrls: string[] = [];

  try {
    const { data: snapshots, error } = await supabase
      .from('model_snapshots')
      .select('snapshot_image')
      .eq('stl_file_id', item.id)
      .order('created_at', { ascending: true });

    if (!error && snapshots && snapshots.length > 0) {
      allImageUrls = snapshots
        .map(s => s.snapshot_image)
        .filter(url => url && url.trim() !== '');
      console.log('Loaded snapshots from database:', allImageUrls.length);
    }
  } catch (error) {
    console.error('Error loading snapshots:', error);
  }

  if (allImageUrls.length === 0 && item.photos && typeof item.photos === 'object' && !Array.isArray(item.photos)) {
    const photosObj = item.photos as Record<string, any>;
    allImageUrls = Object.values(photosObj)
      .filter(url => typeof url === 'string' && url.trim() !== '') as string[];
  }

  if (allImageUrls.length === 0) {
    allImageUrls = [
      item.foto1_url,
      item.foto2_url,
      item.foto3_url
    ].filter(url => url && url.trim() !== '');
  }

  console.log('PDF Image URLs:', allImageUrls);

  const loadedImages: string[] = [];
  for (const url of allImageUrls) {
    console.log('Loading image:', url);
    const imgData = await loadImageAsBase64(url);
    if (imgData) {
      loadedImages.push(imgData);
      console.log('Successfully loaded image');
    } else {
      console.log('Failed to load image:', url);
    }
  }

  console.log('Total loaded images:', loadedImages.length);

  const galleryWidth = 90;
  const galleryHeight = 85;

  if (loadedImages.length > 0) {
    pdf.setDrawColor(230, 230, 230);
    pdf.setLineWidth(0.2);

    const imagesToDisplay = loadedImages.slice(0, 6);

    if (imagesToDisplay.length === 1) {
      try {
        pdf.rect(margin, yPos, 90, 85);
        pdf.addImage(imagesToDisplay[0], 'JPEG', margin, yPos, 90, 85);
      } catch (error) {
        console.error('Error adding image:', error);
      }
    } else if (imagesToDisplay.length === 2) {
      try {
        pdf.rect(margin, yPos, 44, 85);
        pdf.addImage(imagesToDisplay[0], 'JPEG', margin, yPos, 44, 85);
      } catch (error) {
        console.error('Error adding image 1:', error);
      }

      try {
        pdf.rect(margin + 46, yPos, 44, 85);
        pdf.addImage(imagesToDisplay[1], 'JPEG', margin + 46, yPos, 44, 85);
      } catch (error) {
        console.error('Error adding image 2:', error);
      }
    } else if (imagesToDisplay.length === 3) {
      try {
        pdf.rect(margin, yPos, 44, 55);
        pdf.addImage(imagesToDisplay[0], 'JPEG', margin, yPos, 44, 55);
      } catch (error) {
        console.error('Error adding image 1:', error);
      }

      try {
        pdf.rect(margin + 46, yPos, 44, 55);
        pdf.addImage(imagesToDisplay[1], 'JPEG', margin + 46, yPos, 44, 55);
      } catch (error) {
        console.error('Error adding image 2:', error);
      }

      try {
        pdf.rect(margin, yPos + 57, 90, 28);
        pdf.addImage(imagesToDisplay[2], 'JPEG', margin, yPos + 57, 90, 28);
      } catch (error) {
        console.error('Error adding image 3:', error);
      }
    } else if (imagesToDisplay.length === 4) {
      try {
        pdf.rect(margin, yPos, 44, 42);
        pdf.addImage(imagesToDisplay[0], 'JPEG', margin, yPos, 44, 42);
      } catch (error) {
        console.error('Error adding image 1:', error);
      }

      try {
        pdf.rect(margin + 46, yPos, 44, 42);
        pdf.addImage(imagesToDisplay[1], 'JPEG', margin + 46, yPos, 44, 42);
      } catch (error) {
        console.error('Error adding image 2:', error);
      }

      try {
        pdf.rect(margin, yPos + 43, 44, 42);
        pdf.addImage(imagesToDisplay[2], 'JPEG', margin, yPos + 43, 44, 42);
      } catch (error) {
        console.error('Error adding image 3:', error);
      }

      try {
        pdf.rect(margin + 46, yPos + 43, 44, 42);
        pdf.addImage(imagesToDisplay[3], 'JPEG', margin + 46, yPos + 43, 44, 42);
      } catch (error) {
        console.error('Error adding image 4:', error);
      }
    } else if (imagesToDisplay.length === 5) {
      try {
        pdf.rect(margin, yPos, 44, 42);
        pdf.addImage(imagesToDisplay[0], 'JPEG', margin, yPos, 44, 42);
      } catch (error) {
        console.error('Error adding image 1:', error);
      }

      try {
        pdf.rect(margin + 46, yPos, 44, 42);
        pdf.addImage(imagesToDisplay[1], 'JPEG', margin + 46, yPos, 44, 42);
      } catch (error) {
        console.error('Error adding image 2:', error);
      }

      try {
        pdf.rect(margin, yPos + 43, 29, 42);
        pdf.addImage(imagesToDisplay[2], 'JPEG', margin, yPos + 43, 29, 42);
      } catch (error) {
        console.error('Error adding image 3:', error);
      }

      try {
        pdf.rect(margin + 30, yPos + 43, 30, 42);
        pdf.addImage(imagesToDisplay[3], 'JPEG', margin + 30, yPos + 43, 30, 42);
      } catch (error) {
        console.error('Error adding image 4:', error);
      }

      try {
        pdf.rect(margin + 61, yPos + 43, 29, 42);
        pdf.addImage(imagesToDisplay[4], 'JPEG', margin + 61, yPos + 43, 29, 42);
      } catch (error) {
        console.error('Error adding image 5:', error);
      }
    } else if (imagesToDisplay.length >= 6) {
      try {
        pdf.rect(margin, yPos, 44, 42);
        pdf.addImage(imagesToDisplay[0], 'JPEG', margin, yPos, 44, 42);
      } catch (error) {
        console.error('Error adding image 1:', error);
      }

      try {
        pdf.rect(margin + 46, yPos, 44, 42);
        pdf.addImage(imagesToDisplay[1], 'JPEG', margin + 46, yPos, 44, 42);
      } catch (error) {
        console.error('Error adding image 2:', error);
      }

      try {
        pdf.rect(margin, yPos + 43, 29, 42);
        pdf.addImage(imagesToDisplay[2], 'JPEG', margin, yPos + 43, 29, 42);
      } catch (error) {
        console.error('Error adding image 3:', error);
      }

      try {
        pdf.rect(margin + 30, yPos + 43, 30, 42);
        pdf.addImage(imagesToDisplay[3], 'JPEG', margin + 30, yPos + 43, 30, 42);
      } catch (error) {
        console.error('Error adding image 4:', error);
      }

      try {
        pdf.rect(margin + 61, yPos + 43, 14, 42);
        pdf.addImage(imagesToDisplay[4], 'JPEG', margin + 61, yPos + 43, 14, 42);
      } catch (error) {
        console.error('Error adding image 5:', error);
      }

      try {
        pdf.rect(margin + 76, yPos + 43, 14, 42);
        pdf.addImage(imagesToDisplay[5], 'JPEG', margin + 76, yPos + 43, 14, 42);
      } catch (error) {
        console.error('Error adding image 6:', error);
      }
    }
  }

  const infoX = margin + galleryWidth + 5;
  let infoY = yPos + 2;
  const infoWidth = pageWidth - infoX - margin;

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);

  const basicInfo = [
    { label: 'Main Stone:', value: item.main_stone_shape },
    { label: 'Stone Count:', value: item.main_stone_count },
    { label: 'Stone Size:', value: item.main_stone_size },
  ].filter(info => info.value);

  basicInfo.forEach(info => {
    pdf.setFont('helvetica', 'bold');
    pdf.text(info.label, infoX, infoY);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(info.value), infoX + 28, infoY);
    infoY += 5;
  });

  if (item.ring_size) {
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text(`Size: ${item.ring_size}`, infoX, infoY);
    infoY += 5;
  }

  if (item.stone_requirements && item.stone_requirements.length > 0) {
    const stoneReqs = item.stone_requirements as unknown as StoneRequirement[];

    infoY += 2;
    pdf.setFillColor(240, 245, 255);
    const stonesBoxHeight = Math.min(stoneReqs.length * 3.5 + 8, 40);
    pdf.rect(infoX - 2, infoY - 3, infoWidth + 2, stonesBoxHeight, 'F');

    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 100, 180);
    pdf.text('Additional Stone Requirements:', infoX, infoY);
    infoY += 4;

    pdf.setFontSize(7);
    pdf.setTextColor(0, 0, 0);
    pdf.setFont('helvetica', 'normal');

    stoneReqs.forEach((stone, index) => {
      if (index < 8) {
        const stoneText = `${stone.quantity}x ${stone.stone_type} ${stone.shape || ''} ${stone.size || ''}`;
        pdf.text(stoneText.trim(), infoX + 2, infoY);
        infoY += 3.5;
      }
    });

    infoY += 2;
  }

  const metalWeights = [
    { label: '10kt Gold:', value: item.weight_10kt_gold },
    { label: '14kt Gold:', value: item.weight_14kt_gold },
    { label: '18kt Gold:', value: item.weight_18kt_gold },
    { label: '925 Silver:', value: item.weight_925_silver },
  ].filter(m => m.value);

  if (metalWeights.length > 0) {
    infoY += 3;
    pdf.setFillColor(255, 250, 220);
    const metalBoxHeight = metalWeights.length * 5 + 4;
    pdf.rect(infoX - 2, infoY - 3, infoWidth + 2, metalBoxHeight, 'F');

    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(180, 100, 0);
    pdf.text('METAL WEIGHTS:', infoX, infoY);
    infoY += 5;

    pdf.setFontSize(8);
    pdf.setTextColor(0, 0, 0);
    metalWeights.forEach(metal => {
      pdf.setFont('helvetica', 'bold');
      pdf.text(metal.label, infoX, infoY);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${metal.value}g`, infoX + 22, infoY);
      infoY += 5;
    });
    infoY += 2;
  }

  if (item.band_width || item.piece_type) {
    infoY += 2;
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(100, 100, 100);

    const extraInfo = [];
    if (item.piece_type) extraInfo.push(`Type: ${item.piece_type}`);
    if (item.band_width) extraInfo.push(`Width: ${item.band_width}mm`);

    extraInfo.forEach(text => {
      pdf.text(text, infoX, infoY);
      infoY += 3.5;
    });
  }

  yPos = yPos + galleryHeight + 8;

  if (item.is_part_of_set && item.set_name) {
    pdf.setFillColor(220, 250, 220);
    pdf.rect(margin, yPos, pageWidth - margin * 2, 6, 'F');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 120, 0);
    pdf.text('SET:', margin + 2, yPos + 4);
    pdf.setFont('helvetica', 'normal');
    pdf.text(item.set_name, margin + 14, yPos + 4);
    pdf.setTextColor(0, 0, 0);
    yPos += 8;
  }

  if (item.description) {
    yPos += 2;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text('DESCRIPTION:', margin, yPos);
    yPos += 4;
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'normal');

    let cleanDesc = item.description
      .split('\n')
      .filter((line: string) => {
        const lower = line.toLowerCase().trim();
        const keywords = ['rings', 'love', 'model', 'smoll', 'fashion', 'design', 'diamond', 'gold', 'jewel', 'silver', 'jewellery', 'jewelry', 'illustration', 'business', 'desktop', 'art', 'ring', 'brend', 'trend', 'wedding', 'luxury'];
        return !keywords.includes(lower) && line.trim().length > 0;
      })
      .join('\n')
      .trim();

    if (cleanDesc) {
      const descLines = pdf.splitTextToSize(cleanDesc, pageWidth - margin * 2);
      pdf.text(descLines, margin, yPos);
      yPos += descLines.length * 3.5 + 3;
    }
  }

  if (item.stone_requirements && item.stone_requirements.length > 0) {
    yPos += 2;
    pdf.setDrawColor(255, 140, 0);
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 5;

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 100, 0);
    pdf.text('ADDITIONAL STONE INFORMATION', margin, yPos);

    const stoneReqs = item.stone_requirements as unknown as StoneRequirement[];
    const totalStones = stoneReqs.reduce((sum, stone) => sum + stone.quantity, 0);

    pdf.setFillColor(59, 130, 246);
    pdf.setTextColor(255, 255, 255);
    pdf.rect(margin + 100, yPos - 4, 18, 5, 'F');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${totalStones} Total`, margin + 102, yPos - 0.5);

    yPos += 6;

    pdf.setFontSize(7);
    pdf.setTextColor(0, 0, 0);
    pdf.setFont('helvetica', 'bold');
    pdf.text('QTY', margin + 2, yPos);
    pdf.text('TYPE', margin + 12, yPos);
    pdf.text('SHAPE', margin + 40, yPos);
    pdf.text('SIZE', margin + 65, yPos);
    pdf.text('POSITION', margin + 85, yPos);
    yPos += 4;

    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin, yPos - 1, pageWidth - margin, yPos - 1);

    stoneReqs.forEach((stone, index) => {
      if (yPos > 265) return;

      pdf.setFont('helvetica', 'normal');
      pdf.setFillColor(240, 240, 250);
      if (index % 2 === 0) {
        pdf.rect(margin, yPos - 2.5, pageWidth - margin * 2, 5, 'F');
      }

      pdf.setFont('helvetica', 'bold');
      pdf.text(String(stone.quantity), margin + 3, yPos);

      pdf.setFont('helvetica', 'normal');
      pdf.text((stone.stone_type || 'Stone').toUpperCase(), margin + 12, yPos);
      pdf.text((stone.shape || '').toUpperCase(), margin + 40, yPos);
      pdf.text(stone.size || '', margin + 65, yPos);
      pdf.setFontSize(6);
      const posText = pdf.splitTextToSize(stone.position || '', 60);
      pdf.text(posText[0] || '', margin + 85, yPos);
      pdf.setFontSize(7);

      yPos += 5;
    });

    yPos += 2;
  }

  if (item.stl_volume_mm3 || item.ceba) {
    yPos += 2;
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(100, 100, 100);

    if (item.stl_volume_mm3) {
      pdf.text(`Volume: ${item.stl_volume_mm3} mm³`, margin, yPos);
    }
    if (item.ceba) {
      pdf.text(`Ceba: ${item.ceba}`, margin + 60, yPos);
    }
    yPos += 5;
  }

  pdf.setFontSize(6);
  pdf.setTextColor(150, 150, 150);
  pdf.text(
    `Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
    margin,
    287
  );

  return pdf;
}

export async function generateOrderPDFPreview(order: any, orderItems: any[], workshop?: any, orderStones?: any[]): Promise<jsPDF> {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 12;
  let yPos = margin;

  pdf.setFillColor(255, 140, 0);
  pdf.rect(0, 0, pageWidth, 22, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text('WORKSHOP ORDER', margin, 12);

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`${order.order_number}`, margin, 18);
  pdf.text(`Op: ${order.operation_number}`, pageWidth - margin - 45, 18);

  yPos = 28;

  pdf.setFillColor(240, 240, 250);
  pdf.rect(margin, yPos, pageWidth - margin * 2, 18, 'F');

  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text('Workshop:', margin + 3, yPos + 5);
  pdf.setFont('helvetica', 'normal');
  pdf.text(workshop?.name || 'N/A', margin + 25, yPos + 5);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Sent:', margin + 3, yPos + 10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(order.sent_to_workshop_date || 'N/A', margin + 25, yPos + 10);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Return:', margin + 3, yPos + 15);
  pdf.setFont('helvetica', 'normal');
  pdf.text(order.expected_return_date || 'N/A', margin + 25, yPos + 15);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Status:', pageWidth - margin - 35, yPos + 5);
  pdf.setFont('helvetica', 'bold');

  if (order.status === 'COMPLETED') pdf.setTextColor(34, 197, 94);
  else if (order.status === 'IN_PROGRESS') pdf.setTextColor(59, 130, 246);
  else pdf.setTextColor(251, 191, 36);

  pdf.text(order.status, pageWidth - margin - 20, yPos + 5);
  pdf.setTextColor(0, 0, 0);

  yPos += 22;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 100, 0);
  pdf.text(`ORDER ITEMS (${orderItems.length})`, margin, yPos);
  yPos += 6;

  for (let i = 0; i < orderItems.length; i++) {
    const item = orderItems[i];
    const stlFile = item.stl_files;

    if (!stlFile) continue;
    if (yPos > 270) break;

    pdf.setFillColor(245, 245, 250);
    const itemBoxHeight = 32;
    pdf.rect(margin, yPos - 3, pageWidth - margin * 2, itemBoxHeight, 'F');

    if (stlFile.foto1_url) {
      const imgData = await loadImageAsBase64(stlFile.foto1_url);
      if (imgData) {
        try {
          pdf.addImage(imgData, 'JPEG', margin + 2, yPos - 1, 20, 20);
        } catch (error) {
          console.error('Error adding image:', error);
        }
      }
    }

    pdf.setFillColor(255, 140, 0);
    pdf.setTextColor(255, 255, 255);
    pdf.rect(margin + 2, yPos - 1, 8, 5, 'F');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`#${i + 1}`, margin + 4, yPos + 2);

    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text(stlFile.model_number, margin + 25, yPos + 2);

    const itemConfig = item.item_notes ? JSON.parse(item.item_notes) : {};

    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Qty: ${item.quantity}`, margin + 25, yPos + 8);
    pdf.text(`${itemConfig.metalKarat || ''} ${itemConfig.metalColor || ''}`, margin + 25, yPos + 12);

    if (stlFile.ring_size) {
      pdf.text(`Size: ${stlFile.ring_size}`, margin + 25, yPos + 16);
    }

    if (stlFile.weight_14kt_gold || stlFile.weight_18kt_gold || stlFile.weight_925_silver) {
      const weight = stlFile.weight_14kt_gold || stlFile.weight_18kt_gold || stlFile.weight_925_silver;
      pdf.text(`Weight: ${weight}g`, margin + 25, yPos + 20);
    }

    const itemStones = orderStones?.filter((s: any) => s.order_item_id === item.id) || [];

    if (itemStones.length > 0) {
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Stones:', margin + 90, yPos + 2);
      pdf.setFont('helvetica', 'normal');

      let stoneY = yPos + 6;
      itemStones.slice(0, 3).forEach((stone: any) => {
        const stoneText = `${stone.quantity}x ${stone.stone_type} ${stone.shape} ${stone.size || ''}`.trim();
        pdf.text(stoneText, margin + 90, stoneY);
        stoneY += 3;
      });

      if (itemStones.length > 3) {
        pdf.setFont('helvetica', 'italic');
        pdf.text(`+ ${itemStones.length - 3} more...`, margin + 90, stoneY);
      }
    } else if (itemConfig.stones) {
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Stones:', margin + 90, yPos + 2);
      pdf.setFont('helvetica', 'normal');
      const stoneLines = pdf.splitTextToSize(itemConfig.stones, 85);
      pdf.text(stoneLines.slice(0, 3), margin + 90, yPos + 6);
    }

    yPos += itemBoxHeight + 2;
  }

  if (orderStones && orderStones.length > 0) {
    if (yPos > 240) {
      pdf.addPage();
      yPos = margin;
    }

    yPos += 5;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 100, 0);
    pdf.text('STONES DETAILS', margin, yPos);
    yPos += 6;

    pdf.setFontSize(8);
    pdf.setTextColor(0, 0, 0);

    orderStones.forEach((stone: any) => {
      if (yPos > 275) {
        pdf.addPage();
        yPos = margin;
      }

      pdf.setFillColor(250, 250, 255);
      pdf.rect(margin, yPos - 3, pageWidth - margin * 2, 15, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.text(`${stone.quantity}x ${stone.stone_type} ${stone.shape}`, margin + 2, yPos + 2);

      pdf.setFont('helvetica', 'normal');
      let detailsX = margin + 2;
      let detailsY = yPos + 7;

      if (stone.size) {
        pdf.text(`Size: ${stone.size}`, detailsX, detailsY);
        detailsX += 30;
      }

      if (stone.dimensions) {
        pdf.text(`Dim: ${stone.dimensions}`, detailsX, detailsY);
        detailsX += 35;
      }

      if (stone.color) {
        pdf.text(`Color: ${stone.color}`, detailsX, detailsY);
      }

      detailsX = margin + 2;
      detailsY += 4;

      if (stone.clarity) {
        pdf.text(`Clarity: ${stone.clarity}`, detailsX, detailsY);
        detailsX += 30;
      }

      if (stone.carat_weight) {
        pdf.text(`${stone.carat_weight}ct`, detailsX, detailsY);
        detailsX += 20;
      }

      if (stone.position) {
        pdf.text(`Pos: ${stone.position}`, detailsX, detailsY);
      }

      if (stone.barcode) {
        pdf.setFontSize(7);
        pdf.setTextColor(100, 100, 100);
        pdf.text(`ID: ${stone.barcode}`, pageWidth - margin - 40, yPos + 2);
        pdf.setTextColor(0, 0, 0);
        pdf.setFontSize(8);
      }

      yPos += 17;
    });
  }

  pdf.setFontSize(7);
  pdf.setTextColor(150, 150, 150);
  pdf.text(
    `Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
    margin,
    287
  );

  return pdf;
}

export function downloadPDF(pdf: jsPDF, filename: string) {
  pdf.save(filename);
}

export function getPDFDataUrl(pdf: jsPDF): string {
  return pdf.output('dataurlstring');
}
