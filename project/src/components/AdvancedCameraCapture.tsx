import { useState, useRef, useEffect } from 'react';
import { Camera, Grid3x3, Trash2, RotateCcw, Focus, Image as ImageIcon, Play, Pause, Check, X, ZoomIn } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface CapturedPhoto {
  id: string;
  url: string;
  blob: Blob;
  timestamp: number;
  cropArea?: { x: number; y: number; width: number; height: number };
  selected?: boolean;
}

interface Props {
  onPhotosChange: (photos: CapturedPhoto[]) => void;
  maxPhotos?: number;
  enable360Mode?: boolean;
}

export default function AdvancedCameraCapture({ onPhotosChange, maxPhotos = 50, enable360Mode = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<string>('');

  const [manualPhotos, setManualPhotos] = useState<CapturedPhoto[]>([]);
  const [turntablePhotos, setTurntablePhotos] = useState<CapturedPhoto[]>([]);
  const [captureMode, setCaptureMode] = useState<'manual' | 'turntable'>('manual');

  const [gridType, setGridType] = useState<'3x3' | '4x4' | 'none'>('3x3');
  const [selectedGridSquare, setSelectedGridSquare] = useState<number | null>(null);
  const [autoFocus, setAutoFocus] = useState(true);
  const [focusPoint, setFocusPoint] = useState({ x: 0.5, y: 0.5 });

  const [turntable360Active, setTurntable360Active] = useState(false);
  const [turntableInterval, setTurntableInterval] = useState(5);
  const [turntablePhotos360, setTurntablePhotos360] = useState(36);
  const [turntableCountdown, setTurntableCountdown] = useState(0);
  const [turntableCaptured, setTurntableCaptured] = useState(0);

  const [previewPhoto, setPreviewPhoto] = useState<CapturedPhoto | null>(null);

  useEffect(() => {
    loadCameras();
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (cameraActive && selectedCamera && !streamRef.current) {
      startCamera(selectedCamera);
    }
  }, [cameraActive, selectedCamera]);

  useEffect(() => {
    if (turntable360Active && turntableCountdown > 0) {
      const timer = setTimeout(() => {
        setTurntableCountdown(turntableCountdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (turntable360Active && turntableCountdown === 0 && turntableCaptured < turntablePhotos360) {
      capturePhoto();
      setTurntableCaptured(turntableCaptured + 1);
      if (turntableCaptured + 1 < turntablePhotos360) {
        setTurntableCountdown(turntableInterval);
      } else {
        setTurntable360Active(false);
      }
    }
  }, [turntable360Active, turntableCountdown, turntableCaptured, turntablePhotos360]);

  useEffect(() => {
    const allPhotos = [...manualPhotos.filter(p => p.selected), ...turntablePhotos.filter(p => p.selected)];
    onPhotosChange(allPhotos);
  }, [manualPhotos, turntablePhotos]);

  async function loadCameras() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setCameras(videoDevices);
      if (videoDevices.length > 0) {
        setSelectedCamera(videoDevices[0].deviceId);
      }
    } catch (error) {
      console.error('Error loading cameras:', error);
    }
  }

  async function startCamera(deviceId?: string) {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported on this browser');
      }

      setCameraActive(true);
      setCameraReady(false);

      await new Promise(resolve => setTimeout(resolve, 100));

      let constraints: MediaStreamConstraints;
      if (deviceId) {
        constraints = {
          video: {
            deviceId: { exact: deviceId },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          }
        };
      } else {
        constraints = {
          video: {
            facingMode: 'environment',
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          }
        };
      }

      console.log('Requesting camera with constraints:', constraints);
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('Camera stream obtained:', stream.getVideoTracks()[0].label);

      if (!videoRef.current) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error('Video element not ready');
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      videoRef.current.muted = true;
      videoRef.current.playsInline = true;
      videoRef.current.setAttribute('playsinline', '');

      videoRef.current.onloadedmetadata = () => {
        console.log('Video metadata loaded, dimensions:', videoRef.current?.videoWidth, 'x', videoRef.current?.videoHeight);
        if (videoRef.current && videoRef.current.videoWidth > 0) {
          console.log('Video has valid dimensions, setting camera ready');
          setCameraReady(true);
        } else {
          console.warn('⚠️ Video dimensions are 0x0 - WebContainer camera limitation detected');
          console.warn('💡 Solution: Use "Upload Photo" button to select image from your HD USB Camera software');
          setCameraReady(true);
        }
      };

      videoRef.current.onplay = () => {
        console.log('Video started playing');
        setCameraReady(true);
      };

      videoRef.current.onplaying = () => {
        console.log('Video is now playing smoothly');
        setCameraReady(true);
      };

      try {
        await videoRef.current.play();
        console.log('Video play() called successfully');
      } catch (playError) {
        console.error('Video play() failed:', playError);
      }

    } catch (error) {
      console.error('Error starting camera:', error);
      alert('Could not access camera. Please use Upload Photo instead.');
      setCameraActive(false);
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCameraReady(false);
  }

  function getGridSquareBounds(squareIndex: number): { x: number; y: number; width: number; height: number } {
    const cols = gridType === '3x3' ? 3 : 4;
    const rows = cols;

    const col = squareIndex % cols;
    const row = Math.floor(squareIndex / cols);

    return {
      x: col / cols,
      y: row / rows,
      width: 1 / cols,
      height: 1 / rows
    };
  }

  async function capturePhoto() {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = video.videoWidth || 1920;
    canvas.height = video.videoHeight || 1080;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    let cropArea = null;
    if (selectedGridSquare !== null) {
      cropArea = getGridSquareBounds(selectedGridSquare);
      const cropX = cropArea.x * canvas.width;
      const cropY = cropArea.y * canvas.height;
      const cropWidth = cropArea.width * canvas.width;
      const cropHeight = cropArea.height * canvas.height;

      const imageData = ctx.getImageData(cropX, cropY, cropWidth, cropHeight);
      canvas.width = cropWidth;
      canvas.height = cropHeight;
      ctx.putImageData(imageData, 0, 0);
    }

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.95);
    });

    const photo: CapturedPhoto = {
      id: `photo-${Date.now()}-${Math.random()}`,
      url: URL.createObjectURL(blob),
      blob,
      timestamp: Date.now(),
      cropArea: selectedGridSquare !== null ? cropArea : undefined,
      selected: true
    };

    const scrollY = window.scrollY;
    const cameraScrollPosition = cameraContainerRef.current?.offsetTop || 0;

    if (captureMode === 'manual') {
      const updatedPhotos = [...manualPhotos, photo];
      setManualPhotos(updatedPhotos);
    } else {
      const updatedPhotos = [...turntablePhotos, photo];
      setTurntablePhotos(updatedPhotos);
    }

    if (containerRef.current) {
      containerRef.current.style.opacity = '0.5';
      setTimeout(() => {
        if (containerRef.current) containerRef.current.style.opacity = '1';
      }, 100);
    }

    requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    });
  }

  function openPhotoPreview(photo: CapturedPhoto, e: React.MouseEvent) {
    e.stopPropagation();
    setPreviewPhoto(photo);
  }

  function deletePhoto(id: string) {
    if (captureMode === 'manual') {
      setManualPhotos(manualPhotos.filter(p => p.id !== id));
    } else {
      setTurntablePhotos(turntablePhotos.filter(p => p.id !== id));
    }
  }

  function clearPhotos(mode: 'manual' | 'turntable') {
    const photos = mode === 'manual' ? manualPhotos : turntablePhotos;
    if (confirm(`Delete all ${photos.length} ${mode} photos?`)) {
      photos.forEach(p => URL.revokeObjectURL(p.url));
      if (mode === 'manual') {
        setManualPhotos([]);
      } else {
        setTurntablePhotos([]);
        setTurntableCaptured(0);
      }
    }
  }

  function togglePhotoSelection(id: string) {
    if (captureMode === 'manual') {
      setManualPhotos(manualPhotos.map(p =>
        p.id === id ? { ...p, selected: !p.selected } : p
      ));
    } else {
      setTurntablePhotos(turntablePhotos.map(p =>
        p.id === id ? { ...p, selected: !p.selected } : p
      ));
    }
  }

  function selectAllPhotos() {
    if (captureMode === 'manual') {
      setManualPhotos(manualPhotos.map(p => ({ ...p, selected: true })));
    } else {
      setTurntablePhotos(turntablePhotos.map(p => ({ ...p, selected: true })));
    }
  }

  function deselectAllPhotos() {
    if (captureMode === 'manual') {
      setManualPhotos(manualPhotos.map(p => ({ ...p, selected: false })));
    } else {
      setTurntablePhotos(turntablePhotos.map(p => ({ ...p, selected: false })));
    }
  }

  function start360Capture() {
    setCaptureMode('turntable');
    setTurntableCaptured(0);
    setTurntableCountdown(5);
    setTurntable360Active(true);
  }

  function stop360Capture() {
    setTurntable360Active(false);
    setTurntableCountdown(0);
  }

  function handleVideoClick(e: React.MouseEvent<HTMLVideoElement>) {
    if (gridType !== 'none') {
      const rect = videoRef.current!.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      const cols = gridType === '3x3' ? 3 : 4;
      const rows = cols;
      const col = Math.floor(x * cols);
      const row = Math.floor(y * rows);
      const squareIndex = row * cols + col;

      setSelectedGridSquare(squareIndex === selectedGridSquare ? null : squareIndex);
    } else if (!autoFocus) {
      const rect = videoRef.current!.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      setFocusPoint({ x, y });
    }
  }

  const currentPhotos = captureMode === 'manual' ? manualPhotos : turntablePhotos;
  const selectedCount = currentPhotos.filter(p => p.selected).length;
  const degreesPerPhoto = turntablePhotos360 > 0 ? 360 / turntablePhotos360 : 10;
  const totalSquares = gridType === '3x3' ? 9 : gridType === '4x4' ? 16 : 0;

  return (
    <div ref={cameraContainerRef} className="space-y-4">
      <div className="flex gap-2 bg-slate-200 p-2 rounded-lg">
        <button
          onClick={() => setCaptureMode('manual')}
          className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-colors ${
            captureMode === 'manual'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Camera className="w-5 h-5 inline mr-2" />
          Manual Capture ({manualPhotos.length})
        </button>
        <button
          onClick={() => setCaptureMode('turntable')}
          className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-colors ${
            captureMode === 'turntable'
              ? 'bg-purple-600 text-white shadow-lg'
              : 'bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <RotateCcw className="w-5 h-5 inline mr-2" />
          360° Turntable ({turntablePhotos.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-2 items-center justify-between bg-slate-100 p-3 rounded-lg">
        <div className="flex gap-2 items-center">
          <select
            value={selectedCamera}
            onChange={(e) => {
              setSelectedCamera(e.target.value);
              if (cameraActive) {
                startCamera(e.target.value);
              }
            }}
            disabled={cameraActive}
            className="px-3 py-2 border rounded-lg text-sm"
          >
            {cameras.map((cam, idx) => (
              <option key={cam.deviceId} value={cam.deviceId}>
                {cam.label || `Camera ${idx + 1}`}
              </option>
            ))}
          </select>

          {!cameraActive ? (
            <button
              onClick={() => setCameraActive(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Camera className="w-4 h-4" />
              Start Camera
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              <Pause className="w-4 h-4" />
              Stop Camera
            </button>
          )}
        </div>

        <div className="flex gap-2 items-center text-sm">
          <span className="font-semibold">{currentPhotos.length} photos</span>
          {selectedCount > 0 && (
            <span className="px-2 py-1 bg-green-100 text-green-700 rounded font-semibold">
              {selectedCount} selected
            </span>
          )}
          {currentPhotos.length > 0 && (
            <button
              onClick={() => clearPhotos(captureMode)}
              className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {cameraActive && (
        <div ref={containerRef} className="relative bg-black rounded-lg overflow-hidden transition-opacity">
          <video
            ref={videoRef}
            onClick={handleVideoClick}
            autoPlay
            muted
            playsInline
            className="w-full h-auto cursor-pointer"
            style={{ minHeight: '500px', maxHeight: '800px', objectFit: 'contain' }}
          />

          {gridType !== 'none' && (
            <div className="absolute inset-0 pointer-events-none">
              {Array.from({ length: totalSquares }).map((_, index) => {
                const bounds = getGridSquareBounds(index);
                const isSelected = selectedGridSquare === index;
                return (
                  <div
                    key={index}
                    className={`absolute border transition-all ${
                      isSelected
                        ? 'border-4 border-yellow-400 bg-yellow-400 bg-opacity-20'
                        : 'border border-white opacity-30'
                    }`}
                    style={{
                      left: `${bounds.x * 100}%`,
                      top: `${bounds.y * 100}%`,
                      width: `${bounds.width * 100}%`,
                      height: `${bounds.height * 100}%`
                    }}
                  >
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-yellow-400 text-4xl font-bold">✓</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!autoFocus && gridType === 'none' && (
            <div
              className="absolute w-16 h-16 border-2 border-green-400 rounded-full pointer-events-none"
              style={{
                left: `${focusPoint.x * 100}%`,
                top: `${focusPoint.y * 100}%`,
                transform: 'translate(-50%, -50%)'
              }}
            />
          )}

          {!cameraReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 bg-opacity-90">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-3"></div>
                <p className="text-white text-sm">Initializing camera...</p>
              </div>
            </div>
          )}

          {turntable360Active && turntableCountdown > 0 && (
            <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center">
              <div className="text-center">
                <div className="text-8xl font-bold text-white mb-4">{turntableCountdown}</div>
                <div className="text-2xl text-white">Get Ready...</div>
              </div>
            </div>
          )}

          {turntable360Active && turntableCountdown === 0 && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-purple-600 text-white px-6 py-3 rounded-full shadow-lg">
              <div className="text-center">
                <div className="text-2xl font-bold">{turntableCaptured} / {turntablePhotos360}</div>
                <div className="text-sm">Every {degreesPerPhoto.toFixed(1)}°</div>
              </div>
            </div>
          )}

          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
            {captureMode === 'manual' ? (
              <button
                onClick={capturePhoto}
                disabled={currentPhotos.length >= maxPhotos}
                className="w-16 h-16 bg-white rounded-full shadow-lg hover:bg-gray-100 disabled:opacity-50 flex items-center justify-center border-4 border-blue-500"
              >
                <div className="w-12 h-12 bg-blue-500 rounded-full" />
              </button>
            ) : !turntable360Active ? (
              <button
                onClick={start360Capture}
                className="px-6 py-3 bg-purple-600 text-white rounded-full shadow-lg hover:bg-purple-700 flex items-center gap-2 font-semibold"
              >
                <Play className="w-5 h-5" />
                Start 360° Auto-Capture
              </button>
            ) : (
              <button
                onClick={stop360Capture}
                className="px-6 py-3 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 flex items-center gap-2 font-semibold"
              >
                <Pause className="w-5 h-5" />
                Stop 360°
              </button>
            )}
          </div>
        </div>
      )}

      {cameraActive && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-lg">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <Grid3x3 className="w-4 h-4" />
              Grid & Crop
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => { setGridType('none'); setSelectedGridSquare(null); }}
                className={`flex-1 px-3 py-2 text-sm rounded ${gridType === 'none' ? 'bg-blue-600 text-white' : 'bg-white'}`}
              >
                Off
              </button>
              <button
                onClick={() => { setGridType('3x3'); setSelectedGridSquare(null); }}
                className={`flex-1 px-3 py-2 text-sm rounded ${gridType === '3x3' ? 'bg-blue-600 text-white' : 'bg-white'}`}
              >
                3×3
              </button>
              <button
                onClick={() => { setGridType('4x4'); setSelectedGridSquare(null); }}
                className={`flex-1 px-3 py-2 text-sm rounded ${gridType === '4x4' ? 'bg-blue-600 text-white' : 'bg-white'}`}
              >
                4×4
              </button>
            </div>
            {gridType !== 'none' && (
              <p className="text-xs text-slate-600">
                {selectedGridSquare !== null
                  ? `Square ${selectedGridSquare + 1} selected - will capture only this area`
                  : 'Click a grid square to select crop area'}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <Focus className="w-4 h-4" />
              Focus
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={autoFocus}
                onChange={(e) => setAutoFocus(e.target.checked)}
                className="rounded"
              />
              Auto Focus
            </label>
          </div>

          {captureMode === 'turntable' && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <RotateCcw className="w-4 h-4" />
                360° Settings
              </label>
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-slate-600">Photos:</label>
                  <input
                    type="number"
                    value={turntablePhotos360}
                    onChange={(e) => setTurntablePhotos360(Number(e.target.value))}
                    min={8}
                    max={72}
                    disabled={turntable360Active}
                    className="w-full px-2 py-1 text-sm border rounded disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600">Interval (sec):</label>
                  <input
                    type="number"
                    value={turntableInterval}
                    onChange={(e) => setTurntableInterval(Number(e.target.value))}
                    min={2}
                    max={30}
                    disabled={turntable360Active}
                    className="w-full px-2 py-1 text-sm border rounded disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {currentPhotos.length > 0 && (
        <div className="space-y-3 bg-slate-50 p-4 rounded-lg border-2 border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              {captureMode === 'manual' ? 'Manual' : '360° Turntable'} Photos ({currentPhotos.length})
            </h3>
            <div className="flex gap-2">
              <button
                onClick={selectAllPhotos}
                className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
              >
                Select All
              </button>
              <button
                onClick={deselectAllPhotos}
                className="px-3 py-1 text-sm bg-slate-200 text-slate-700 rounded hover:bg-slate-300"
              >
                Deselect All
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600">
            Click photos to select/deselect for 360° viewer. Click the zoom icon to preview full size.
          </p>

          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 p-3 bg-white rounded-lg" style={{ maxHeight: '500px', overflowY: 'auto' }}>
            {currentPhotos.map((photo, index) => (
              <div
                key={photo.id}
                className="relative group aspect-square cursor-pointer"
                onClick={() => togglePhotoSelection(photo.id)}
              >
                <img
                  src={photo.url}
                  alt={`Capture ${index + 1}`}
                  className={`w-full h-full object-cover rounded transition-all ${
                    photo.selected
                      ? 'border-4 border-green-500 ring-2 ring-green-300'
                      : 'border-2 border-slate-300 group-hover:border-blue-500'
                  }`}
                />
                {photo.selected && (
                  <div className="absolute top-1 right-1 bg-green-500 text-white rounded-full p-1">
                    <Check className="w-4 h-4" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-opacity rounded flex items-center justify-center gap-2">
                  <button
                    onClick={(e) => openPhotoPreview(photo, e)}
                    className="opacity-0 group-hover:opacity-100 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePhoto(photo.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-2 bg-red-600 text-white rounded-full hover:bg-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="absolute top-1 left-1 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
                  {index + 1}
                </div>
              </div>
            ))}
          </div>

          {selectedCount > 0 && (
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800 font-semibold">
                ✓ {selectedCount} photo{selectedCount !== 1 ? 's' : ''} selected for 360° viewer
                {selectedCount > 1 && ` (${(360 / selectedCount).toFixed(1)}° per photo)`}
              </p>
            </div>
          )}
        </div>
      )}

      {previewPhoto && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-w-6xl max-h-[90vh] w-full h-full flex items-center justify-center">
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-4 right-4 p-3 bg-white text-slate-900 rounded-full shadow-lg hover:bg-slate-100 z-10"
            >
              <X className="w-6 h-6" />
            </button>

            <img
              src={previewPhoto.url}
              alt="Preview"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white px-6 py-3 rounded-full shadow-lg">
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-700">
                  Photo #{currentPhotos.findIndex(p => p.id === previewPhoto.id) + 1}
                </span>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={previewPhoto.selected}
                    onChange={() => togglePhotoSelection(previewPhoto.id)}
                    className="rounded"
                  />
                  <span className="text-slate-700">Selected for 360°</span>
                </label>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePhoto(previewPhoto.id);
                    setPreviewPhoto(null);
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
