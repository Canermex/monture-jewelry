import { useState, useEffect } from 'react';
import { X, Check, Trash2, Save, Grid3x3, Image as ImageIcon } from 'lucide-react';

interface ImageGallerySelectorProps {
  images: string[];
  selectedImages: string[];
  onSave: (selectedImages: string[]) => void;
  onClose: () => void;
  modelName: string;
}

function ImageGallerySelector({
  images,
  selectedImages: initialSelected,
  onSave,
  onClose,
  modelName
}: ImageGallerySelectorProps) {
  const [selectedImages, setSelectedImages] = useState<Set<string>>(
    new Set(initialSelected)
  );
  const [viewMode, setViewMode] = useState<'grid' | 'large'>('grid');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const toggleImage = (imageUrl: string) => {
    const newSelected = new Set(selectedImages);
    if (newSelected.has(imageUrl)) {
      newSelected.delete(imageUrl);
    } else {
      newSelected.add(imageUrl);
    }
    setSelectedImages(newSelected);
  };

  const selectAll = () => {
    setSelectedImages(new Set(images));
  };

  const deselectAll = () => {
    setSelectedImages(new Set());
  };

  const handleSave = () => {
    onSave(Array.from(selectedImages));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-75 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 border-b border-slate-600 p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">{modelName}</h2>
            <p className="text-slate-400 text-sm mt-1">
              Select relevant images ({selectedImages.size} of {images.length} selected)
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex bg-slate-700 rounded-lg p-1 border border-slate-600">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Grid3x3 className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('large')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'large'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ImageIcon className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={selectAll}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-md"
            >
              Select All
            </button>

            <button
              onClick={deselectAll}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-md"
            >
              Clear All
            </button>

            <button
              onClick={handleSave}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-md font-semibold"
            >
              <Save className="w-5 h-5" />
              <span>Save Selection</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors shadow-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {viewMode === 'grid' ? (
          <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {images.map((imageUrl, index) => {
              const isSelected = selectedImages.has(imageUrl);
              return (
                <div
                  key={index}
                  onClick={() => toggleImage(imageUrl)}
                  className={`relative cursor-pointer rounded-lg overflow-hidden border-4 transition-all ${
                    isSelected
                      ? 'border-blue-500 ring-2 ring-blue-300'
                      : 'border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div className="aspect-square bg-slate-800">
                    <img
                      src={imageUrl}
                      alt={`Image ${index + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  {/* Selection overlay */}
                  <div
                    className={`absolute inset-0 transition-opacity ${
                      isSelected
                        ? 'bg-blue-500 bg-opacity-20'
                        : 'bg-black bg-opacity-0 hover:bg-opacity-30'
                    }`}
                  >
                    <div className="absolute top-2 right-2">
                      {isSelected ? (
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                          <Check className="w-5 h-5 text-white" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 bg-slate-700 rounded-full border-2 border-slate-500" />
                      )}
                    </div>
                  </div>

                  {/* Image number */}
                  <div className="absolute bottom-2 left-2 px-2 py-1 bg-black bg-opacity-70 text-white text-xs rounded">
                    #{index + 1}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            <div className="bg-slate-800 rounded-lg overflow-hidden">
              <img
                src={images[currentImageIndex]}
                alt={`Image ${currentImageIndex + 1}`}
                className="w-full h-auto max-h-[70vh] object-contain"
              />

              {/* Large view controls */}
              <div className="p-4 bg-slate-900 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => toggleImage(images[currentImageIndex])}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      selectedImages.has(images[currentImageIndex])
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 text-white hover:bg-slate-600'
                    }`}
                  >
                    {selectedImages.has(images[currentImageIndex]) ? (
                      <>
                        <Check className="w-5 h-5" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <span>Select This Image</span>
                    )}
                  </button>

                  <span className="text-white">
                    Image {currentImageIndex + 1} of {images.length}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentImageIndex(Math.max(0, currentImageIndex - 1))}
                    disabled={currentImageIndex === 0}
                    className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentImageIndex(Math.min(images.length - 1, currentImageIndex + 1))}
                    disabled={currentImageIndex === images.length - 1}
                    className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnail strip */}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {images.map((imageUrl, index) => {
                const isSelected = selectedImages.has(imageUrl);
                return (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                      currentImageIndex === index
                        ? 'border-blue-500 ring-2 ring-blue-300'
                        : 'border-slate-600 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={imageUrl}
                      alt={`Thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {isSelected && (
                      <div className="absolute top-1 right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ImageGallerySelector;
