import { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCw, RotateCcw, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';

interface Photo360 {
  url: string;
  index: number;
}

interface Props {
  photos: { url: string }[];
  autoRotate?: boolean;
  rotationSpeed?: number;
}

export default function Viewer360({ photos, autoRotate = false, rotationSpeed = 100 }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRotating, setIsRotating] = useState(autoRotate);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStartIndex = useRef(0);

  useEffect(() => {
    if (isRotating && photos.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
      }, rotationSpeed);
      return () => clearInterval(interval);
    }
  }, [isRotating, photos.length, rotationSpeed]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.clientX);
    dragStartIndex.current = currentIndex;
    setIsRotating(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || photos.length <= 1) return;

    const deltaX = e.clientX - startX;
    const sensitivity = 2; // pixels per photo
    const photosDelta = Math.floor(deltaX / sensitivity);

    let newIndex = (dragStartIndex.current + photosDelta) % photos.length;
    if (newIndex < 0) newIndex = photos.length + newIndex;

    setCurrentIndex(newIndex);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartX(e.touches[0].clientX);
    dragStartIndex.current = currentIndex;
    setIsRotating(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || photos.length <= 1) return;

    const deltaX = e.touches[0].clientX - startX;
    const sensitivity = 2;
    const photosDelta = Math.floor(deltaX / sensitivity);

    let newIndex = (dragStartIndex.current + photosDelta) % photos.length;
    if (newIndex < 0) newIndex = photos.length + newIndex;

    setCurrentIndex(newIndex);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen();
      setFullscreen(true);
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  const currentAngle = photos.length > 0 ? (currentIndex / photos.length) * 360 : 0;

  if (photos.length === 0) {
    return (
      <div className="bg-slate-100 rounded-lg p-8 text-center">
        <RotateCw className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <p className="text-slate-600">No photos for 360° view</p>
        <p className="text-sm text-slate-500 mt-2">
          Capture photos using 360° turntable mode
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`bg-slate-900 rounded-lg overflow-hidden ${fullscreen ? 'fixed inset-0 z-50' : ''}`}
    >
      {/* 360 Viewer */}
      <div
        className="relative select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        <img
          ref={imageRef}
          src={photos[currentIndex]?.url}
          alt={`360° view - frame ${currentIndex + 1}`}
          className="w-full h-auto transition-transform"
          style={{
            transform: `scale(${zoom})`,
            maxHeight: fullscreen ? '100vh' : '600px',
            objectFit: 'contain'
          }}
          draggable={false}
        />

        {/* Rotation Indicator */}
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white px-4 py-2 rounded-full text-sm">
          {currentAngle.toFixed(0)}° - Frame {currentIndex + 1}/{photos.length}
        </div>

        {/* Drag Hint */}
        {!isDragging && !isRotating && (
          <div className="absolute bottom-1/2 left-1/2 transform -translate-x-1/2 translate-y-1/2 pointer-events-none">
            <div className="bg-black bg-opacity-50 text-white px-6 py-3 rounded-full text-sm animate-pulse">
              ← Drag to rotate →
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-slate-800 p-4 space-y-4">
        {/* Playback Controls */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length)}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={() => setIsRotating(!isRotating)}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2"
          >
            {isRotating ? (
              <>
                <Pause className="w-5 h-5" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Auto Rotate
              </>
            )}
          </button>

          <button
            onClick={() => setCurrentIndex((prev) => (prev + 1) % photos.length)}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg"
          >
            <RotateCw className="w-5 h-5" />
          </button>
        </div>

        {/* Zoom and Fullscreen */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setZoom(Math.max(1, zoom - 0.25))}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg"
            disabled={zoom <= 1}
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="text-white text-sm w-16 text-center">
            {(zoom * 100).toFixed(0)}%
          </span>

          <button
            onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg"
            disabled={zoom >= 3}
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-slate-600 mx-2" />

          <button
            onClick={toggleFullscreen}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={photos.length - 1}
            value={currentIndex}
            onChange={(e) => {
              setCurrentIndex(Number(e.target.value));
              setIsRotating(false);
            }}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>0°</span>
            <span>90°</span>
            <span>180°</span>
            <span>270°</span>
            <span>360°</span>
          </div>
        </div>
      </div>
    </div>
  );
}
