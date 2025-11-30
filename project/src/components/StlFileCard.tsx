import { useState, useEffect } from 'react';
import { Edit2, Trash2, Eye, ImageIcon, Filter, Share2, Box, CheckCircle, ExternalLink, ShoppingCart } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlFile, StlStoneRequirement } from '../lib/database.types';
import ModelCustomizer from './ModelCustomizer';
import { generateItemPDFPreview } from '../lib/pdfGenerator';
import ShareDialog from './ShareDialog';
import type { jsPDF } from 'jspdf';
import { useDialog } from '../lib/useDialog';

interface StlFileCardProps {
  file: StlFile;
  onEdit: (file: StlFile) => void;
  onDelete: (id: string) => void;
  onOpenGallery: (file: StlFile, imageIndex: number) => void;
  onFilterImages: (file: StlFile) => void;
  onAnalyze: (file: StlFile) => void;
  isEditMode?: boolean;
  onToggleSelection?: (id: string) => void;
  isSelected?: boolean;
}

interface StoneGroup {
  type: string;
  stoneType: string;
  shape: string;
  count: number;
  estimatedSize: string;
  position: string;
  confidence: number;
  notes: string;
}

function StlFileCard({ file, onEdit, onDelete, onOpenGallery, onFilterImages, onAnalyze, isEditMode = false, onToggleSelection, isSelected = false }: StlFileCardProps) {
  const { showToast } = useDialog();
  const displayImage = file.photos && file.photos.length > 0
    ? (typeof file.photos[0] === 'string' ? file.photos[0] : file.photos[0].url)
    : file.foto1_url;
  const [stoneRequirements, setStoneRequirements] = useState<StlStoneRequirement[]>([]);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [model3DFilesCount, setModel3DFilesCount] = useState<number>(0);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [pdfData, setPdfData] = useState<{ pdf: jsPDF; filename: string } | null>(null);

  useEffect(() => {
    loadStoneRequirements();
    load3DFilesCount();
  }, [file.id, file.updated_at]);

  async function loadStoneRequirements() {
    try {
      const { data, error } = await supabase
        .from('stl_stone_requirements')
        .select('*')
        .eq('stl_file_id', file.id)
        .order('shape', { ascending: true });

      if (error) throw error;
      setStoneRequirements(data || []);
    } catch (error) {
      console.error('Error loading stone requirements:', error);
    }
  }

  async function load3DFilesCount() {
    try {
      const { count, error } = await supabase
        .from('model_3d_files')
        .select('*', { count: 'exact', head: true })
        .eq('stl_file_id', file.id);

      if (error) throw error;
      setModel3DFilesCount(count || 0);
    } catch (error) {
      console.error('Error loading 3D files count:', error);
    }
  }

  async function handleShare() {
    try {
      showToast({ message: 'Generating PDF...', type: 'info', duration: 2000 });
      const fileWithStones = {
        ...file,
        stone_requirements: stoneRequirements
      };
      const pdf = await generateItemPDFPreview(fileWithStones);
      setPdfData({
        pdf,
        filename: `${file.model_number}_specification.pdf`
      });
      setShowShareDialog(true);
    } catch (error) {
      console.error('Error generating PDF:', error);
      showToast({ message: 'Failed to generate PDF. Please try again.', type: 'error' });
    }
  }

  function generatePDF_OLD() {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to generate PDF');
      return;
    }

    // Get stone data - prioritize AI analysis, fall back to requirements
    const stoneGroups = (file.stone_groups as StoneGroup[]) || [];
    const hasStoneGroups = stoneGroups.length > 0;
    const totalStones = hasStoneGroups
      ? stoneGroups.reduce((sum, group) => {
          const count = Number(group.count);
          return sum + (isNaN(count) ? 0 : count);
        }, 0)
      : stoneRequirements.reduce((sum, req) => {
          const qty = Number(req.quantity);
          return sum + (isNaN(qty) ? 0 : qty);
        }, 0);

    const photos = file.photos || (file.foto1_url ? [file.foto1_url] : []);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${file.model_number} - Specification Sheet</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            padding: 40px;
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            color: #1e293b;
          }
          .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
          }

          .header {
            background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
            padding: 40px;
            color: white;
            border-bottom: 6px solid #3b82f6;
          }
          .header h1 {
            font-size: 48px;
            font-weight: 800;
            margin-bottom: 12px;
            letter-spacing: -1px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
          }
          .header p {
            color: #cbd5e1;
            font-size: 16px;
            line-height: 1.6;
            font-weight: 400;
          }

          .content { display: grid; grid-template-columns: 48% 52%; gap: 40px; padding: 40px; }

          .left-column { display: flex; flex-direction: column; gap: 16px; }
          .main-image {
            width: 100%;
            height: 450px;
            object-fit: contain;
            border: 4px solid #e2e8f0;
            border-radius: 16px;
            padding: 24px;
            background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%);
            box-shadow: 0 8px 24px rgba(0,0,0,0.08);
          }
          .thumbnail-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
          }
          .thumbnail-grid img {
            width: 100%;
            height: 120px;
            object-fit: contain;
            border: 3px solid #e2e8f0;
            border-radius: 12px;
            padding: 12px;
            background: white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.05);
          }

          .right-column { display: flex; flex-direction: column; gap: 24px; }

          /* Primary Specs Section */
          .primary-specs {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
          }
          .spec-box {
            background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
            border: 3px solid #3b82f6;
            border-radius: 12px;
            padding: 20px;
            text-align: center;
          }
          .spec-box-label {
            font-size: 11px;
            font-weight: 800;
            color: #1e40af;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            margin-bottom: 8px;
          }
          .spec-box-value {
            font-size: 32px;
            font-weight: 900;
            color: #1e293b;
            line-height: 1;
          }

          /* Stone Requirements Section */
          .info-section {
            background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
            border: 3px solid #3b82f6;
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 6px 20px rgba(59, 130, 246, 0.15);
          }
          .section-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 20px;
          }
          .section-title {
            font-size: 14px;
            font-weight: 800;
            color: #1e40af;
            text-transform: uppercase;
            letter-spacing: 2px;
          }
          .total-badge {
            background: #3b82f6;
            color: white;
            padding: 6px 16px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 0.5px;
          }

          .stones-list { list-style: none; }
          .stone-item {
            display: flex;
            align-items: center;
            padding: 16px;
            background: white;
            border-radius: 12px;
            margin-bottom: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.06);
            border-left: 6px solid #3b82f6;
          }
          .stone-item:last-child { margin-bottom: 0; }
          .stone-count-badge {
            width: 48px;
            height: 48px;
            background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            font-weight: 900;
            margin-right: 16px;
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
          }
          .stone-details { flex: 1; }
          .stone-shape {
            font-size: 18px;
            font-weight: 700;
            color: #1e293b;
            text-transform: capitalize;
            margin-bottom: 4px;
          }
          .stone-size {
            font-size: 14px;
            color: #64748b;
            font-weight: 500;
          }
          .stone-position {
            font-size: 13px;
            color: #3b82f6;
            font-weight: 600;
            font-style: italic;
          }

          /* Metal Weights Section */
          .metal-section {
            background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
            border: 3px solid #f59e0b;
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 6px 20px rgba(245, 158, 11, 0.15);
          }
          .metal-weights { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 16px; }
          .metal-item {
            background: white;
            border: 3px solid #f59e0b;
            border-radius: 12px;
            padding: 16px;
            text-align: center;
            box-shadow: 0 3px 10px rgba(245, 158, 11, 0.2);
          }
          .metal-label {
            font-size: 11px;
            color: #92400e;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 8px;
          }
          .metal-value {
            font-size: 24px;
            color: #78350f;
            font-weight: 900;
          }

          .footer {
            background: #f8fafc;
            padding: 24px 40px;
            text-align: center;
            color: #94a3b8;
            font-size: 12px;
            border-top: 3px solid #e2e8f0;
            font-weight: 500;
          }

          @media print {
            body { padding: 20px; background: white; }
            .container { box-shadow: none; }
            .main-image { height: 380px; }
            .thumbnail-grid img { height: 100px; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${file.model_number}</h1>
            ${file.description ? `<p>${file.description}</p>` : ''}
          </div>

          <div class="content">
            <div class="left-column">
              ${photos.length > 0 ? `<img src="${photos[0]}" alt="Main product image" class="main-image" />` : ''}
              ${photos.length > 1 ? `<div class="thumbnail-grid">${photos.slice(1, 7).map(photo => `<img src="${photo}" alt="Product thumbnail" />`).join('')}</div>` : ''}
            </div>

            <div class="right-column">
              <!-- Primary Specifications -->
              ${(file.ring_size || file.band_width) ? `
                <div class="primary-specs">
                  ${file.ring_size ? `
                    <div class="spec-box">
                      <div class="spec-box-label">Ring Size</div>
                      <div class="spec-box-value">${file.ring_size}</div>
                    </div>
                  ` : ''}
                  ${file.band_width ? `
                    <div class="spec-box">
                      <div class="spec-box-label">Band Width</div>
                      <div class="spec-box-value">${file.band_width}mm</div>
                    </div>
                  ` : ''}
                </div>
              ` : ''}

              <!-- Stone Requirements -->
              ${(hasStoneGroups || stoneRequirements.length > 0) ? `
                <div class="info-section">
                  <div class="section-header">
                    <div class="section-title">Stone Requirements</div>
                    <div class="total-badge">${totalStones} Total</div>
                  </div>
                  <ul class="stones-list">
                    ${hasStoneGroups ? stoneGroups.map(stone => {
                      const displayCount = Number(stone.count);
                      return `
                      <li class="stone-item">
                        <div class="stone-count-badge">${isNaN(displayCount) ? 0 : displayCount}</div>
                        <div class="stone-details">
                          <div class="stone-shape">${stone.shape}</div>
                          ${stone.estimatedSize ? `<div class="stone-size">${stone.estimatedSize}</div>` : ''}
                          ${stone.position ? `<div class="stone-position">${stone.position}</div>` : ''}
                        </div>
                      </li>
                    `;}).join('') : stoneRequirements.map(req => {
                      const displayQty = Number(req.quantity);
                      return `
                      <li class="stone-item">
                        <div class="stone-count-badge">${isNaN(displayQty) ? 0 : displayQty}</div>
                        <div class="stone-details">
                          <div class="stone-shape">${req.shape || 'Unknown'}</div>
                          ${req.size ? `<div class="stone-size">${req.size}</div>` : ''}
                          ${req.position ? `<div class="stone-position">${req.position}</div>` : ''}
                        </div>
                      </li>
                    `;}).join('')}
                  </ul>
                </div>
              ` : ''}

              <!-- Metal Weights -->
              ${(file.weight_925_silver || file.weight_10kt_gold || file.weight_14kt_gold || file.weight_18kt_gold) ? `
                <div class="metal-section">
                  <div class="section-title" style="color: #92400e;">Metal Weights</div>
                  <div class="metal-weights">
                    ${file.weight_925_silver ? `<div class="metal-item"><div class="metal-label">.925 Silver</div><div class="metal-value">${file.weight_925_silver}g</div></div>` : ''}
                    ${file.weight_10kt_gold ? `<div class="metal-item"><div class="metal-label">10kt Gold</div><div class="metal-value">${file.weight_10kt_gold}g</div></div>` : ''}
                    ${file.weight_14kt_gold ? `<div class="metal-item"><div class="metal-label">14kt Gold</div><div class="metal-value">${file.weight_14kt_gold}g</div></div>` : ''}
                    ${file.weight_18kt_gold ? `<div class="metal-item"><div class="metal-label">18kt Gold</div><div class="metal-value">${file.weight_18kt_gold}g</div></div>` : ''}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="footer">
            Generated on ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at ${new Date().toLocaleTimeString('en-US')}
          </div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 500);
  }


  return (
    <div className="bg-white border-2 border-slate-200 rounded-xl overflow-hidden hover:shadow-2xl hover:border-blue-300 transition-all duration-300">
      {/* Image Section */}
      {displayImage && (
        <div className="relative">
          <div
            className="h-72 bg-gradient-to-br from-slate-50 to-slate-100 cursor-pointer group relative overflow-hidden"
            onClick={() => onOpenGallery(file, 0)}
          >
            <img
              src={displayImage}
              alt={file.model_number}
              className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all flex items-end justify-center pb-6">
              <div className="flex items-center space-x-2 text-white">
                <ImageIcon className="w-5 h-5" />
                <span className="font-semibold">
                  {file.photos?.length || 1} {(file.photos?.length || 1) > 1 ? 'images' : 'image'}
                </span>
              </div>
            </div>
          </div>

          {/* Top Left Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {/* Image count badge */}
            {file.photos && file.photos.length > 1 && (
              <div className="bg-black/75 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{file.photos.length}</span>
              </div>
            )}

            {/* 3D File Status Badge */}
            {(() => {
              const hasUploadedFiles = model3DFilesCount > 0;
              const hasStlFileUrl = file.stl_file_url && file.stl_file_url.includes('supabase.co/storage');
              const hasExternalLink = file.stl_file_url && !hasStlFileUrl;

              if (hasUploadedFiles) {
                return (
                  <div className="bg-emerald-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                    <Box className="w-3.5 h-3.5" />
                    <span>{model3DFilesCount}</span>
                  </div>
                );
              } else if (hasStlFileUrl) {
                return (
                  <div className="bg-emerald-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                    <Box className="w-3.5 h-3.5" />
                    <span>3D File</span>
                  </div>
                );
              } else if (hasExternalLink) {
                return (
                  <div className="bg-amber-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                    <Box className="w-3.5 h-3.5" />
                    <span>STL Link</span>
                  </div>
                );
              } else {
                return (
                  <div className="bg-red-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                    <Box className="w-3.5 h-3.5" />
                    <span>No 3D</span>
                  </div>
                );
              }
            })()}
          </div>

          {/* Filter Images button - only show if not filtered yet */}
          {file.photos && file.photos.length > 1 && !file.images_filtered && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFilterImages(file);
              }}
              className="absolute top-3 right-3 flex items-center space-x-1.5 px-3 py-1.5 backdrop-blur-sm text-xs rounded-full transition-colors shadow-lg font-semibold border bg-white/95 text-slate-700 border-slate-200 hover:bg-white"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter</span>
            </button>
          )}
        </div>
      )}

      {/* Content Section */}
      <div className="p-4">
        {/* Header */}
        <h3 className="text-lg font-bold text-slate-900 mb-3">{file.model_number}</h3>
        {file.description && (
          <p className="text-xs text-slate-600 mb-3 line-clamp-2">{file.description}</p>
        )}

        {file.source_url && (
          <a
            href={file.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800 mb-3"
            title="View original source"
          >
            <ExternalLink className="w-3 h-3" />
            <span>
              View on {file.source_url.includes('ebay.') ? 'eBay' :
                       file.source_url.includes('cgtrader.') ? 'CGTrader' :
                       'Source'}
            </span>
          </a>
        )}

        {/* Primary Information - Ring Size with Metal Weights */}
        {file.ring_size && (
          <div className="mb-3 bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
              <div className="text-xs text-gray-700 font-semibold uppercase tracking-wider">Ring Size</div>
              <div className="text-2xl font-bold text-gray-900">{file.ring_size}</div>
            </div>

            {(file.weight_925_silver || file.weight_10kt_gold || file.weight_14kt_gold || file.weight_18kt_gold) && (
              <div className="space-y-1">
                <div className="text-xs text-gray-600 font-medium mb-1.5">Estimated Metal Weights</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {file.weight_925_silver && (
                    <div className="text-xs text-gray-700">
                      <span className="font-medium">.925 Silver:</span>
                      <span className="font-semibold ml-1">{file.weight_925_silver}g</span>
                    </div>
                  )}
                  {file.weight_10kt_gold && (
                    <div className="text-xs text-gray-700">
                      <span className="font-medium">10kt Gold:</span>
                      <span className="font-semibold ml-1">{file.weight_10kt_gold}g</span>
                    </div>
                  )}
                  {file.weight_14kt_gold && (
                    <div className="text-xs text-gray-700">
                      <span className="font-medium">14kt Gold:</span>
                      <span className="font-semibold ml-1">{file.weight_14kt_gold}g</span>
                    </div>
                  )}
                  {file.weight_18kt_gold && (
                    <div className="text-xs text-gray-700">
                      <span className="font-medium">18kt Gold:</span>
                      <span className="font-semibold ml-1">{file.weight_18kt_gold}g</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Band Width if no ring size */}
        {!file.ring_size && file.band_width && (
          <div className="mb-3 bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
            <div className="text-xs text-gray-700 font-semibold uppercase tracking-wider mb-1">Band Width</div>
            <div className="text-2xl font-bold text-gray-900">{file.band_width}mm</div>
          </div>
        )}

        {/* Stone Requirements - Combined Display */}
        {(() => {
          const stoneGroupsArray = (file.stone_groups as StoneGroup[]) || [];
          const hasStoneGroups = Array.isArray(stoneGroupsArray) && stoneGroupsArray.length > 0 && stoneGroupsArray.some(g => g.count > 0);
          const hasStoneRequirements = stoneRequirements.length > 0;

          // Priority: Show AI stone_groups if available, otherwise show stone requirements
          if (hasStoneGroups) {
            const stoneGroups = file.stone_groups as StoneGroup[];
            const totalStones = stoneGroups.reduce((sum, group) => {
              const count = Number(group.count);
              return sum + (isNaN(count) ? 0 : count);
            }, 0);

            return (
              <div className="mb-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-3 border-2 border-blue-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-blue-700 font-bold uppercase tracking-wide">Stone Requirements</div>
                  <div className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full font-bold">
                    {totalStones} Total
                  </div>
                </div>
                <ul className="space-y-1.5">
                  {stoneGroups.map((group, idx) => {
                    const displayCount = Number(group.count);
                    return (
                      <li key={idx} className="flex items-center text-sm">
                        <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs mr-2">
                          {isNaN(displayCount) ? 0 : displayCount}
                        </span>
                      <div className="flex-1">
                        <div className="font-bold text-slate-900">
                          {group.stoneType && <span className="text-blue-700">{group.stoneType} </span>}
                          {group.shape}
                          {group.estimatedSize && <span className="text-slate-600 font-normal ml-1">({group.estimatedSize})</span>}
                        </div>
                        {group.position && (
                          <div className="text-xs text-blue-600 font-medium">{group.position}</div>
                        )}
                      </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          } else if (hasStoneRequirements) {
            const totalStones = stoneRequirements.reduce((sum, req) => {
              const qty = Number(req.quantity);
              return sum + (isNaN(qty) ? 0 : qty);
            }, 0);

            const totalCarats = stoneRequirements.reduce((sum, req) => {
              const carat = Number(req.carat_weight);
              return sum + (isNaN(carat) ? 0 : carat);
            }, 0);

            return (
              <div className="mb-3 bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
                  <div className="text-xs text-gray-700 font-semibold uppercase tracking-wider">Stone Requirements</div>
                  <div className="text-xs bg-gray-800 text-white px-2.5 py-1 rounded font-semibold">
                    {totalStones} Stones
                  </div>
                </div>
                <div className="space-y-2.5">
                  {stoneRequirements.map((req) => {
                    const qty = Number(req.quantity);
                    const displayQty = isNaN(qty) ? 0 : qty;
                    const caratWeight = req.carat_weight ? Number(req.carat_weight) : null;

                    return (
                      <div key={req.id} className="flex items-start gap-3 p-2 bg-gray-50 rounded-md">
                        <div className="flex-shrink-0 w-9 h-9 bg-gray-800 text-white rounded-md flex items-center justify-center font-bold text-sm">
                          {displayQty}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-semibold text-gray-900 text-sm">
                              {req.stone_type}
                            </span>
                            <span className="font-medium text-gray-700 text-sm">
                              {req.shape ? req.shape.toUpperCase() : 'UNKNOWN'}
                            </span>
                            {req.size && (
                              <span className="text-xs text-gray-500 font-medium">
                                {req.size}
                              </span>
                            )}
                            {caratWeight !== null && (
                              <span className="text-xs font-semibold text-gray-700 bg-gray-200 px-2 py-0.5 rounded">
                                {caratWeight.toFixed(2)} ct
                              </span>
                            )}
                          </div>
                          {req.position && (
                            <div className="text-xs text-gray-600 mt-1">{req.position}</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {totalCarats > 0 && (
                  <div className="mt-3 pt-2 border-t border-gray-200 flex justify-between items-center">
                    <span className="text-xs text-gray-600 font-medium">Total Weight</span>
                    <span className="text-sm font-bold text-gray-900">{totalCarats.toFixed(2)} ct</span>
                  </div>
                )}
              </div>
            );
          }
          return null;
        })()}


        {/* Action Buttons */}
        <div className="space-y-2.5 pt-4 border-t-2 border-slate-100">
          {/* 3D Customizer Button */}
          {file.stl_file_url && (
            <button
              onClick={() => setShowCustomizer(true)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg hover:from-amber-600 hover:to-orange-600 transition-all shadow-md hover:shadow-lg font-bold text-sm"
            >
              <Box className="w-5 h-5" />
              <span>3D Customizer</span>
            </button>
          )}

          {/* AI Analysis button - only show if not analyzed yet */}
          {file.photos && file.photos.length > 0 && !file.ai_analysis_confirmed && (
            <button
              onClick={() => onAnalyze(file)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3.5 rounded-lg transition-all shadow-md hover:shadow-lg font-bold text-sm bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
            >
              <Eye className="w-5 h-5" />
              <span>AI Stone Analysis</span>
            </button>
          )}

          {/* View Analysis Report button - only show if analyzed */}
          {file.ai_analysis_confirmed && (
            <button
              onClick={() => onAnalyze(file)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3.5 rounded-lg transition-all shadow-md hover:shadow-lg font-bold text-sm bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700"
            >
              <CheckCircle className="w-5 h-5" />
              <span>View Analysis Report</span>
            </button>
          )}

          {/* Add to Order Button */}
          {onToggleSelection && (
            <button
              onClick={() => onToggleSelection(file.id)}
              className={`w-full flex items-center justify-center space-x-2 px-4 py-3.5 rounded-lg transition-all shadow-md hover:shadow-lg font-bold text-sm ${
                isSelected
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
                  : 'bg-gradient-to-r from-orange-600 to-red-600 text-white hover:from-orange-700 hover:to-red-700'
              }`}
            >
              <ShoppingCart className="w-5 h-5" />
              <span>{isSelected ? 'Added to Order' : 'Add to Order'}</span>
            </button>
          )}

          {/* Share Button */}
          <button
            onClick={handleShare}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all font-semibold shadow-lg shadow-blue-500/30"
          >
            <Share2 className="w-5 h-5" />
            <span>Share</span>
          </button>

          {/* Edit mode buttons */}
          {isEditMode && file.ai_analysis_confirmed && (
            <button
              onClick={() => onAnalyze(file)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 rounded-lg hover:from-green-100 hover:to-emerald-100 transition-colors font-semibold border-2 border-green-300"
            >
              <Eye className="w-4 h-4" />
              <span>View Analysis Report</span>
            </button>
          )}

          <div className={isEditMode ? "grid grid-cols-2 gap-2.5" : "flex"}>
            <button
              onClick={() => onEdit(file)}
              className="flex items-center justify-center space-x-2 px-4 py-3 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-semibold border border-slate-300"
            >
              <Edit2 className="w-4 h-4" />
              <span>Edit</span>
            </button>
            {/* Show Delete button only in edit mode */}
            {isEditMode && (
              <button
                onClick={() => onDelete(file.id)}
                className="flex items-center justify-center space-x-2 px-4 py-3 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors font-semibold border border-red-200"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {showCustomizer && (
        <ModelCustomizer
          file={file}
          onClose={() => setShowCustomizer(false)}
        />
      )}

      {showShareDialog && pdfData && (
        <ShareDialog
          isOpen={showShareDialog}
          onClose={() => setShowShareDialog(false)}
          pdf={pdfData.pdf}
          filename={pdfData.filename}
          modelNumber={file.model_number}
        />
      )}
    </div>
  );
}

export default StlFileCard;
