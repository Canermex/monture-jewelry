import { useState } from 'react';
import { X, Package, Ruler, Gem, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import type { StlFile } from '../lib/database.types';
import CleanStlViewer from './CleanStlViewer';

interface Props {
  item: StlFile;
  onClose: () => void;
}

export default function ItemPreviewModal({ item, onClose }: Props) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showImageZoom, setShowImageZoom] = useState(false);

  const getAllPhotos = () => {
    const photos: string[] = [];

    if (item.foto1_url) photos.push(item.foto1_url);
    if (item.foto2_url) photos.push(item.foto2_url);
    if (item.foto3_url) photos.push(item.foto3_url);
    if (item.foto4_url) photos.push(item.foto4_url);

    if (item.photos && Array.isArray(item.photos)) {
      item.photos.forEach((photo: any) => {
        const url = typeof photo === 'string' ? photo : photo.url;
        if (url && !photos.includes(url)) {
          photos.push(url);
        }
      });
    }

    return photos;
  };

  const photos = getAllPhotos();
  const currentPhoto = photos[currentPhotoIndex] || null;

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const getStoneDetails = () => {
    const stones: Array<{
      shape: string;
      count: number;
      size: string;
      carats: number;
    }> = [];

    if (item.stone_groups && Array.isArray(item.stone_groups)) {
      item.stone_groups.forEach((group: any) => {
        stones.push({
          shape: group.shape || 'Stone',
          count: group.quantity || 1,
          size: group.size || '',
          carats: parseFloat(group.total_carats || group.carats || '0') || 0,
        });
      });
    }

    if (item.main_stone_shape) {
      stones.unshift({
        shape: item.main_stone_shape,
        count: item.main_stone_count || 1,
        size: item.main_stone_size || '',
        carats: parseFloat(item.main_stone_approx_ct || '0') || 0,
      });
    }

    return stones;
  };

  const stones = getStoneDetails();
  const totalCarats = stones.reduce((sum, stone) => sum + stone.carats, 0);

  return (
    <>
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[95vw] h-[90vh] overflow-hidden flex flex-col">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-bold text-white">{item.model_number}</h2>
              {item.barcode && (
                <span className="text-blue-100 text-sm">Barcode: {item.barcode}</span>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          <div className="flex-1 grid grid-cols-2 gap-4 p-4 overflow-hidden">
            <div className="flex flex-col gap-3 overflow-hidden">
              <div
                className="bg-slate-100 rounded-xl overflow-hidden border-2 border-slate-200 relative cursor-pointer group"
                style={{ height: '40%' }}
                onClick={() => setShowImageZoom(true)}
              >
                {currentPhoto ? (
                  <>
                    <img
                      src={currentPhoto}
                      alt={item.model_number}
                      className="w-full h-full object-contain transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                      <ZoomIn className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    {photos.length > 1 && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors z-10"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors z-10"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1 rounded-full text-xs">
                          {currentPhotoIndex + 1} / {photos.length}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-16 h-16 text-slate-300" />
                  </div>
                )}
              </div>

              <div className="flex-1 grid grid-cols-2 gap-3 overflow-auto">
                {stones.length > 0 && (
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-300 h-fit">
                    <h3 className="font-bold text-blue-900 text-base mb-3">STONES</h3>
                    <div className="space-y-2">
                      {stones.map((stone, idx) => (
                        <div key={idx} className="border-b border-blue-200 pb-2 last:border-0">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-bold text-blue-900 text-sm">
                                {stone.count}x {stone.shape}
                              </div>
                              {stone.size && (
                                <div className="text-xs text-blue-700 mt-0.5">{stone.size}</div>
                              )}
                            </div>
                            {stone.carats > 0 && (
                              <div className="font-bold text-blue-900 text-sm">{stone.carats.toFixed(2)}ct</div>
                            )}
                          </div>
                          {stone.carats > 0 && stone.count > 0 && (
                            <div className="text-xs text-blue-600 mt-1">
                              ≈{(stone.carats / stone.count).toFixed(4)}ct each
                            </div>
                          )}
                        </div>
                      ))}
                      {totalCarats > 0 && (
                        <div className="pt-2 border-t-2 border-blue-400 flex justify-between items-center">
                          <span className="font-bold text-blue-900">TOTAL</span>
                          <span className="font-bold text-blue-900 text-lg">{totalCarats.toFixed(2)}ct</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(item.weight_14kt_gold || item.weight_18kt_gold || item.weight_10kt_gold || item.weight_925_silver) && (
                  <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-lg p-4 border-2 border-amber-300 h-fit">
                    <h3 className="font-bold text-amber-900 text-base mb-3">METALS</h3>
                    <div className="space-y-2">
                      {item.weight_10kt_gold && (
                        <div className="flex justify-between">
                          <span className="text-amber-800 font-medium">10kt:</span>
                          <span className="font-bold text-amber-900">{item.weight_10kt_gold}g</span>
                        </div>
                      )}
                      {item.weight_14kt_gold && (
                        <div className="flex justify-between">
                          <span className="text-amber-800 font-medium">14kt:</span>
                          <span className="font-bold text-amber-900">{item.weight_14kt_gold}g</span>
                        </div>
                      )}
                      {item.weight_18kt_gold && (
                        <div className="flex justify-between">
                          <span className="text-amber-800 font-medium">18kt:</span>
                          <span className="font-bold text-amber-900">{item.weight_18kt_gold}g</span>
                        </div>
                      )}
                      {item.weight_925_silver && (
                        <div className="flex justify-between">
                          <span className="text-amber-800 font-medium">925 Silver:</span>
                          <span className="font-bold text-amber-900">{item.weight_925_silver}g</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(item.ring_size || item.band_width) && (
                  <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border-2 border-slate-300 h-fit">
                    <h3 className="font-bold text-slate-900 text-base mb-3 flex items-center gap-1">
                      <Ruler className="w-4 h-4" />
                      SPECS
                    </h3>
                    <div className="space-y-2">
                      {item.ring_size && (
                        <div className="flex justify-between">
                          <span className="text-slate-700 font-medium">Ring Size:</span>
                          <span className="font-bold text-slate-900">{item.ring_size}</span>
                        </div>
                      )}
                      {item.band_width && (
                        <div className="flex justify-between">
                          <span className="text-slate-700 font-medium">Band Width:</span>
                          <span className="font-bold text-slate-900">{item.band_width}mm</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {item.description && (
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-300 col-span-2">
                    <h3 className="font-bold text-green-900 text-base mb-2">DESCRIPTION</h3>
                    <p className="text-green-800 text-sm leading-relaxed">{item.description}</p>
                  </div>
                )}

                {item.notes && (
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border-2 border-purple-300 col-span-2">
                    <h3 className="font-bold text-purple-900 text-base mb-2">NOTES</h3>
                    <p className="text-purple-800 text-sm leading-relaxed whitespace-pre-wrap">{item.notes}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-xl border-2 border-blue-300 flex-1 flex flex-col overflow-hidden">
                <div className="px-4 py-2 border-b border-blue-200 bg-white/50">
                  <h3 className="font-semibold text-blue-900 text-sm flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    3D Model Preview
                  </h3>
                </div>
                <div className="flex-1 bg-gradient-to-br from-slate-100 to-slate-200 relative">
                  {item.stl_file_url ? (
                    <CleanStlViewer
                      stlUrl={item.stl_file_url}
                      modelId={item.id}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <div className="text-center">
                        <Package className="w-16 h-16 mx-auto mb-2" />
                        <p className="text-sm">No 3D model available</p>
                      </div>
                    </div>
                  )}
                </div>
                {item.stl_file_url && (
                  <div className="px-3 py-2 bg-blue-50 border-t border-blue-200">
                    <p className="text-xs text-blue-600 text-center">
                      💡 Rotate: Left Click | Zoom: Scroll | Pan: Right Click
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showImageZoom && currentPhoto && (
        <div
          className="fixed inset-0 bg-black/95 flex items-center justify-center z-[60] p-8"
          onClick={() => setShowImageZoom(false)}
        >
          <button
            onClick={() => setShowImageZoom(false)}
            className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>
          <img
            src={currentPhoto}
            alt={item.model_number}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {photos.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
              >
                <ChevronRight className="w-8 h-8" />
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded-full">
                {currentPhotoIndex + 1} / {photos.length}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
