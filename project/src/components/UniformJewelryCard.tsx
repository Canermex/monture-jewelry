import { useState, useEffect } from 'react';
import { Edit2, Trash2, Eye, ImageIcon, Share2, Box, CheckCircle, ExternalLink, ShoppingCart, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlFile, StlStoneRequirement } from '../lib/database.types';
import ModelCustomizer from './ModelCustomizer';
import { generateItemPDFPreview } from '../lib/pdfGenerator';
import ShareDialog from './ShareDialog';
import type { jsPDF } from 'jspdf';
import { useDialog } from '../lib/useDialog';

interface UniformJewelryCardProps {
  file: StlFile;
  onEdit: (file: StlFile) => void;
  onDelete: (id: string) => void;
  onOpenGallery: (file: StlFile, imageIndex: number) => void;
  onFilterImages?: (file: StlFile) => void;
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

function UniformJewelryCard({
  file,
  onEdit,
  onDelete,
  onOpenGallery,
  onFilterImages,
  onAnalyze,
  isEditMode = false,
  onToggleSelection,
  isSelected = false
}: UniformJewelryCardProps) {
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

  const stoneGroupsArray = (file.stone_groups as StoneGroup[]) || [];
  const hasStoneGroups = Array.isArray(stoneGroupsArray) && stoneGroupsArray.length > 0 && stoneGroupsArray.some(g => g.count > 0);
  const hasStoneRequirements = stoneRequirements.length > 0;

  const totalStones = hasStoneGroups
    ? stoneGroupsArray.reduce((sum, group) => sum + Number(group.count || 0), 0)
    : stoneRequirements.reduce((sum, req) => sum + Number(req.quantity || 0), 0);

  const totalCarats = stoneRequirements.reduce((sum, req) => {
    const totalCtForType = Number(req.carat_weight || 0);
    return sum + totalCtForType;
  }, 0);

  const jewelryType = file.piece_type || 'Ring';

  // Extract eBay price from notes and convert to USD
  const extractAndConvertPrice = (notes: string | null): string | null => {
    if (!notes) return null;
    const priceMatch = notes.match(/Price:\s*([\d.,]+)\s*([A-Z]{3})/i);
    if (!priceMatch) return null;

    const amount = parseFloat(priceMatch[1].replace(',', ''));
    const currency = priceMatch[2].toUpperCase();

    // Approximate conversion rates (you may want to update these periodically)
    const conversionRates: { [key: string]: number } = {
      'USD': 1.0,
      'GBP': 1.27,    // 1 GBP = ~1.27 USD
      'EUR': 1.09,    // 1 EUR = ~1.09 USD
      'CAD': 0.74,    // 1 CAD = ~0.74 USD
      'AUD': 0.66,    // 1 AUD = ~0.66 USD
      'JPY': 0.0067,  // 1 JPY = ~0.0067 USD
    };

    const rate = conversionRates[currency] || 1.0;
    const usdAmount = amount * rate;

    return `$${usdAmount.toFixed(2)} USD`;
  };

  const ebayPrice = file.source_url?.includes('ebay') ? extractAndConvertPrice(file.notes) : null;

  const hasUploadedFiles = model3DFilesCount > 0;
  const hasStlFileUrl = file.stl_file_url && file.stl_file_url.includes('supabase.co/storage');
  const hasExternalLink = file.stl_file_url && !hasStlFileUrl;
  const has3DFile = hasUploadedFiles || hasStlFileUrl;

  return (
    <div className="bg-white border-2 border-slate-200 rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300">
      <div className="flex flex-row">
        {/* Left: Image Section - Fixed 280px width */}
        <div className="relative w-[280px] flex-shrink-0">
          {displayImage ? (
            <div
              className="h-full bg-gradient-to-br from-slate-50 to-slate-100 cursor-pointer group relative overflow-hidden"
              onClick={() => onOpenGallery(file, 0)}
            >
              <img
                src={displayImage}
                alt={file.model_number}
                className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all flex items-end justify-center pb-4">
                <div className="flex items-center space-x-2 text-white">
                  <ImageIcon className="w-4 h-4" />
                  <span className="font-semibold text-sm">
                    {file.photos?.length || 1} {(file.photos?.length || 1) > 1 ? 'images' : 'image'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
              <ImageIcon className="w-12 h-12 text-slate-400" />
            </div>
          )}

          {/* Status Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {file.photos && file.photos.length > 1 && (
              <div className="bg-black/75 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{file.photos.length}</span>
              </div>
            )}

            {hasUploadedFiles ? (
              <div className="bg-emerald-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                <Box className="w-3.5 h-3.5" />
                <span>{model3DFilesCount} Files</span>
              </div>
            ) : hasStlFileUrl ? (
              <div className="bg-emerald-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                <Box className="w-3.5 h-3.5" />
                <span>3D File</span>
              </div>
            ) : hasExternalLink ? (
              <div className="bg-amber-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                <Box className="w-3.5 h-3.5" />
                <span>STL Link</span>
              </div>
            ) : (
              <div className="bg-slate-400 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
                <Box className="w-3.5 h-3.5" />
                <span>No 3D</span>
              </div>
            )}
          </div>

          {file.ai_analysis_confirmed && (
            <div className="absolute top-3 right-3 bg-green-500 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-lg">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>AI Analyzed</span>
            </div>
          )}
        </div>

        {/* Right: Content Section - Flexible width */}
        <div className="flex-1 p-5 flex flex-col">
          {/* Header Row */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="text-xl font-bold text-slate-900">{file.model_number}</h3>
                <span className="px-2.5 py-1 bg-slate-200 text-slate-700 text-xs font-bold rounded-md uppercase">
                  {jewelryType}
                </span>
              </div>
              {file.source_url && (
                <div className="flex items-center gap-2">
                  <a
                    href={file.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                    title="View original source"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>
                      {file.source_url.includes('ebay.') ? 'eBay' :
                       file.source_url.includes('cgtrader.') ? 'CGTrader' :
                       'Source'}
                    </span>
                  </a>
                  {ebayPrice && (
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded">
                      {ebayPrice}
                    </span>
                  )}
                </div>
              )}
            </div>
            {file.ring_size && (
              <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-lg border border-slate-300">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Size</span>
                <span className="text-2xl font-bold text-slate-900">{file.ring_size}</span>
              </div>
            )}
          </div>

          {/* Description */}
          {file.description && (
            <p className="text-sm text-slate-600 mb-4 line-clamp-2">{file.description}</p>
          )}

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Stones List with Carat Details */}
            {hasStoneRequirements && (
              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3">
                <div className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-2">Stones</div>
                <div className="space-y-1.5 max-h-24 overflow-y-auto">
                  {stoneRequirements.map((stone, idx) => {
                    const totalCtForType = Number(stone.carat_weight || 0);
                    const qty = Number(stone.quantity || 1);
                    const individualCt = qty > 0 ? totalCtForType / qty : 0;
                    return (
                      <div key={idx} className="text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-blue-900 font-semibold">
                            {stone.quantity}x {stone.shape} {stone.stone_type}
                          </span>
                          {totalCtForType > 0 && (
                            <span className="text-blue-700 font-bold">
                              {totalCtForType.toFixed(2)}ct
                            </span>
                          )}
                        </div>
                        <div className="text-blue-600 text-[10px] ml-1 flex items-center gap-2">
                          {stone.size && <span>{stone.size}</span>}
                          {individualCt > 0 && (
                            <span>≈{individualCt.toFixed(3)}ct each</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {totalCarats > 0 && (
                  <div className="mt-2 pt-2 border-t-2 border-blue-300 flex justify-between items-center">
                    <span className="text-xs font-bold text-blue-700 uppercase">Total</span>
                    <span className="text-lg font-bold text-blue-900">{totalCarats.toFixed(2)}ct</span>
                  </div>
                )}
              </div>
            )}

            {/* Alternative: AI Detected Stones (when no manual entry) */}
            {!hasStoneRequirements && hasStoneGroups && (
              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3">
                <div className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-1">Stones</div>
                <div className="text-2xl font-bold text-blue-900">{totalStones}</div>
                <div className="text-xs text-blue-600 mt-1">AI Detected</div>
              </div>
            )}

            {/* Metal Weights */}
            {(file.weight_925_silver || file.weight_10kt_gold || file.weight_14kt_gold || file.weight_18kt_gold) && (
              <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-3">
                <div className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-2">Metals</div>
                <div className="text-xs text-amber-900 space-y-1">
                  {file.weight_925_silver && <div className="font-semibold">.925: {file.weight_925_silver}g</div>}
                  {file.weight_10kt_gold && <div className="font-semibold">10kt: {file.weight_10kt_gold}g</div>}
                  {file.weight_14kt_gold && <div className="font-semibold">14kt: {file.weight_14kt_gold}g</div>}
                  {file.weight_18kt_gold && <div className="font-semibold">18kt: {file.weight_18kt_gold}g</div>}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons Row */}
          <div className="grid grid-cols-4 gap-2 mt-auto">
            {/* 3D Customizer - Only if has 3D files */}
            {has3DFile && (
              <button
                onClick={() => setShowCustomizer(true)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg hover:from-amber-600 hover:to-orange-600 transition-all shadow-md hover:shadow-lg font-semibold text-sm"
              >
                <Box className="w-4 h-4" />
                <span>3D View</span>
              </button>
            )}

            {/* AI Analysis or Report */}
            {!file.ai_analysis_confirmed ? (
              <button
                onClick={() => onAnalyze(file)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg font-semibold text-sm"
              >
                <Eye className="w-4 h-4" />
                <span>Analyze</span>
              </button>
            ) : (
              <button
                onClick={() => onAnalyze(file)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg font-semibold text-sm"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Report</span>
              </button>
            )}

            {/* Add to Order - Only in edit mode */}
            {onToggleSelection && (
              <button
                onClick={() => onToggleSelection(file.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm ${
                  isSelected
                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
                    : 'bg-gradient-to-r from-orange-600 to-red-600 text-white hover:from-orange-700 hover:to-red-700'
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{isSelected ? 'Added' : 'Order'}</span>
              </button>
            )}

            {/* Filter Images - Only if has multiple photos */}
            {onFilterImages && file.photos && file.photos.length > 1 && (
              <button
                onClick={() => onFilterImages(file)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg hover:from-violet-600 hover:to-purple-700 transition-all shadow-md hover:shadow-lg font-semibold text-sm"
              >
                <Filter className="w-4 h-4" />
                <span>Filter</span>
              </button>
            )}

            {/* Share */}
            <button
              onClick={handleShare}
              className="flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-indigo-500 to-blue-600 text-white rounded-lg hover:from-indigo-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg font-semibold text-sm"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>

            {/* Edit */}
            <button
              onClick={() => onEdit(file)}
              className="flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-semibold border border-slate-300 text-sm"
            >
              <Edit2 className="w-4 h-4" />
              <span>Edit</span>
            </button>

            {/* Delete - Only in edit mode */}
            {isEditMode && (
              <button
                onClick={() => onDelete(file.id)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors font-semibold border border-red-200 text-sm"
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

export default UniformJewelryCard;
