import { useState, useEffect, useRef } from 'react';
import { X, Upload, Camera } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { LooseStone } from '../lib/database.types';
import AdvancedCameraCapture from './AdvancedCameraCapture';
import Viewer360 from './Viewer360';
import NotificationDialog from './NotificationDialog';

interface Props {
  stone: LooseStone | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const STONE_TYPES = [
  'DIAMOND',
  'EMERALD',
  'RUBY',
  'SAPPHIRE',
  'MOISSANITE',
  'AQUAMARINE',
  'AMETHYST',
  'TOPAZ',
  'PEARL',
  'OPAL',
  'GARNET',
  'PERIDOT',
  'TANZANITE',
  'CITRINE',
  'TOURMALINE',
  'ONYX',
  'CUBIC ZIRCONIA'
];

const SHAPES = [
  'ROUND',
  'OVAL',
  'MARQUISE',
  'PEAR',
  'CUSHION',
  'EMERALD CUT',
  'PRINCESS',
  'ASSCHER',
  'RADIANT',
  'HEART',
  'BAGUETTE',
  'TRILLION',
  'SQUARE',
  'ROSE CUT'
];

const COLORS = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];

const CLARITIES = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1', 'I2', 'I3'];

function LooseStoneForm({ stone, onClose, onSuccess }: Props) {
  const [formData, setFormData] = useState({
    queen_id: '',
    fecha_alta: '',
    fecha_baja: '',
    fecha_taller: '',
    referans: '',
    barcode: '',
    stone_type: '',
    shape: '',
    size_length: '',
    size_width: '',
    size_height: '',
    color: '',
    clarity: '',
    carat_weight: '',
    quantity: '1',
    photo_url: '',
    price_per_ct: '',
    total_price: '',
    notes: '',
    status: 'AVAILABLE',
  });
  const [previewImage, setPreviewImage] = useState<string>('');

  const [customStoneType, setCustomStoneType] = useState('');
  const [customShape, setCustomShape] = useState('');
  const [showCustomStoneType, setShowCustomStoneType] = useState(false);
  const [showCustomShape, setShowCustomShape] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedPhotos, setCapturedPhotos] = useState<any[]>([]);
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  async function generateQueenId(): Promise<string> {
    const prefix = 'Q';
    const year = new Date().getFullYear().toString().slice(-2);

    const { data, error } = await supabase
      .from('loose_stones')
      .select('queen_id')
      .like('queen_id', `${prefix}${year}%`)
      .order('queen_id', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching last Queen ID:', error);
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      return `${prefix}${year}${random}`;
    }

    if (data && data.length > 0) {
      const lastId = data[0].queen_id;
      const match = lastId?.match(/Q\d{2}(\d+)/);
      if (match) {
        const nextNumber = (parseInt(match[1]) + 1).toString().padStart(4, '0');
        return `${prefix}${year}${nextNumber}`;
      }
    }

    return `${prefix}${year}0001`;
  }

  useEffect(() => {
    if (stone) {
      const sizeMatch = stone.size?.match(/(\d+\.?\d*)\s*mm\s*\*\s*(\d+\.?\d*)\s*mm(?:\s*\*\s*(\d+\.?\d*)\s*mm)?/i);

      const stoneTypeInList = STONE_TYPES.includes(stone.stone_type);
      const shapeInList = SHAPES.includes(stone.shape);

      setFormData({
        queen_id: stone.queen_id || '',
        fecha_alta: stone.fecha_alta || '',
        fecha_baja: stone.fecha_baja || '',
        fecha_taller: stone.fecha_taller || '',
        referans: stone.referans || '',
        barcode: stone.barcode || '',
        stone_type: stoneTypeInList ? stone.stone_type : 'OTHER',
        shape: shapeInList ? stone.shape : 'OTHER',
        size_length: sizeMatch ? sizeMatch[1] : '',
        size_width: sizeMatch ? sizeMatch[2] : '',
        size_height: sizeMatch && sizeMatch[3] ? sizeMatch[3] : '',
        color: stone.color || '',
        clarity: stone.clarity || '',
        carat_weight: stone.carat_weight?.toString() || '',
        quantity: stone.quantity.toString(),
        photo_url: stone.photo_url || '',
        price_per_ct: stone.price_per_ct?.toString() || '',
        total_price: stone.total_price?.toString() || '',
        notes: stone.notes || '',
        status: stone.status,
      });
      setPreviewImage(stone.photo_url || '');

      if (!stoneTypeInList) {
        setCustomStoneType(stone.stone_type);
        setShowCustomStoneType(true);
      }
      if (!shapeInList) {
        setCustomShape(stone.shape);
        setShowCustomShape(true);
      }
    } else {
      const today = new Date().toISOString().split('T')[0];
      generateQueenId().then(queenId => {
        setFormData(prev => ({ ...prev, fecha_alta: today, queen_id: queenId }));
      });
    }
  }, [stone]);

  useEffect(() => {
    const caratWeight = parseFloat(formData.carat_weight);
    const pricePerCt = parseFloat(formData.price_per_ct);
    if (!isNaN(caratWeight) && !isNaN(pricePerCt)) {
      const totalPrice = (caratWeight * pricePerCt).toFixed(2);
      setFormData(prev => ({ ...prev, total_price: totalPrice }));
    }
  }, [formData.carat_weight, formData.price_per_ct]);

  useEffect(() => {
    async function loadCameras() {
      try {
        console.log('Step 1: Requesting camera permission...');
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
        tempStream.getTracks().forEach(track => track.stop());
        console.log('Step 2: Permission granted, enumerating devices...');

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');

        console.log(`Step 3: Found ${videoDevices.length} camera(s):`);
        videoDevices.forEach((device, index) => {
          console.log(`  Camera ${index + 1}: ${device.label} (ID: ${device.deviceId.substring(0, 20)}...)`);
        });

        if (videoDevices.length === 0) {
          console.error('No cameras found on this device');
          setNotification({
            type: 'warning',
            title: 'No Cameras Detected',
            message: 'Please ensure your USB camera is connected and permissions are granted.'
          });
          return;
        }

        const usbCamera = videoDevices.find(device => {
          const label = device.label.toLowerCase();
          return label.includes('usb') ||
                 label.includes('external') ||
                 (!label.includes('integrated') &&
                  !label.includes('built-in') &&
                  !label.includes('facetime'));
        });

        const preferredCamera = usbCamera || videoDevices[videoDevices.length - 1];

        setCameraDevices(videoDevices);
        setSelectedCamera(preferredCamera.deviceId);
        console.log('Step 4: Selected camera:', preferredCamera.label);
      } catch (error) {
        console.error('Error loading cameras:', error);
        setNotification({
          type: 'error',
          title: 'Camera Access Denied',
          message: 'Please allow camera permissions in your browser settings to use this feature.'
        });
      }
    }
    loadCameras();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (showCamera && selectedCamera && !streamRef.current && videoRef.current) {
      console.log('Auto-starting camera because showCamera is true');
      const timer = setTimeout(() => {
        startCamera(selectedCamera);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [showCamera, selectedCamera]);

  const generateSize = () => {
    const parts = [];
    if (formData.size_length) parts.push(`${formData.size_length}mm`);
    if (formData.size_width) parts.push(`${formData.size_width}mm`);
    if (formData.size_height) parts.push(`${formData.size_height}mm`);
    return parts.length > 0 ? parts.join(' * ') : null;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setNotification({
        type: 'warning',
        title: 'No Image Selected',
        message: 'Please select an image file to upload.'
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewImage(reader.result as string);
    };
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `loose-stones/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('jewelry-files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('jewelry-files')
        .getPublicUrl(filePath);

      setFormData({ ...formData, photo_url: publicUrl });
    } catch (error) {
      console.error('Error uploading file:', error);
      setNotification({
        type: 'error',
        title: 'Upload Failed',
        message: 'Failed to upload image. Please try again.'
      });
      setPreviewImage('');
    } finally {
      setUploading(false);
    }
  };

  const startCamera = async (deviceId?: string) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported on this browser');
      }

      setShowCamera(true);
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
        setCameraReady(true);
      }

      await new Promise(resolve => setTimeout(resolve, 1000));

      if (!videoRef.current) {
        console.error('Video element was removed!');
        return;
      }

      console.log('Video state check - paused:', videoRef.current.paused, 'readyState:', videoRef.current.readyState);
      console.log('Video dimensions check:', videoRef.current.videoWidth, 'x', videoRef.current.videoHeight);

      if (videoRef.current.videoWidth === 0 || videoRef.current.videoHeight === 0) {
        console.error('❌ Camera video has no dimensions - WebContainer cannot display hardware camera feeds');
        setNotification({
          type: 'info',
          title: 'Camera Preview Not Available',
          message: 'WebContainer environment cannot display live camera feeds.\n\nPlease use the "Upload Photo" button instead to:\n1. Take a photo with your HD USB Camera app\n2. Select the saved image file\n\nThis will work perfectly for your jewelry documentation!'
        });
        stopCamera();
        return;
      }

      if (videoRef.current.paused) {
        console.log('Video is paused, trying to play again...');
        try {
          await videoRef.current.play();
        } catch (err) {
          console.warn('Second play attempt failed:', err);
        }
      }

      setCameraReady(true);
      console.log('Camera setup complete!');

    } catch (error: any) {
      console.error('Error accessing camera:', error);
      setShowCamera(false);
      setCameraReady(false);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      let errorMsg = 'Could not access camera. ';
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMsg += 'Please grant camera permissions in your browser.';
      } else if (error.name === 'NotFoundError') {
        errorMsg += 'No camera found on this device.';
      } else if (error.name === 'NotReadableError') {
        errorMsg += 'Camera is in use by another application.';
      } else if (error.name === 'OverconstrainedError') {
        console.warn('OverconstrainedError, trying with basic constraints');
        if (deviceId) {
          setTimeout(() => startCamera(), 500);
          return;
        } else {
          errorMsg += 'Camera does not support the requested settings.';
        }
      } else {
        errorMsg += error.message || 'Unknown error occurred.';
      }
      setNotification({
        type: 'error',
        title: 'Camera Error',
        message: errorMsg
      });
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);

    setUploading(true);
    try {
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.9);
      });

      const fileName = `capture-${Date.now()}.jpg`;
      const filePath = `loose-stones/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('jewelry-files')
        .upload(filePath, blob);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('jewelry-files')
        .getPublicUrl(filePath);

      setFormData({ ...formData, photo_url: publicUrl });
      setPreviewImage(publicUrl);
      // Keep camera running after capture
    } catch (error) {
      console.error('Error uploading captured photo:', error);
      setNotification({
        type: 'error',
        title: 'Upload Failed',
        message: 'Failed to upload photo. Please try again.'
      });
    } finally {
      setUploading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setShowCamera(false);
    setCameraReady(false);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (showCamera) {
      return;
    }

    setSaving(true);

    try {
      const finalStoneType = formData.stone_type === 'OTHER' ? customStoneType.trim() : formData.stone_type;
      const finalShape = formData.shape === 'OTHER' ? customShape.trim() : formData.shape;

      if (!finalStoneType || !finalShape) {
        setNotification({
          type: 'warning',
          title: 'Required Fields Missing',
          message: 'Please fill in stone type and shape before saving.'
        });
        setSaving(false);
        return;
      }

      let photoUrl = formData.photo_url;

      if (capturedPhotos.length > 0 && capturedPhotos[0]?.blob) {
        try {
          const firstPhoto = capturedPhotos[0];
          const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.jpg`;
          const filePath = `loose-stones/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('jewelry-files')
            .upload(filePath, firstPhoto.blob, {
              contentType: 'image/jpeg',
              upsert: false
            });

          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('jewelry-files')
            .getPublicUrl(filePath);

          photoUrl = publicUrl;
        } catch (uploadError) {
          console.error('Error uploading photo:', uploadError);
          setNotification({
            type: 'error',
            title: 'Upload Failed',
            message: 'Failed to upload photo. Please try again.'
          });
          setSaving(false);
          return;
        }
      }

      const stoneData = {
        queen_id: formData.queen_id || null,
        fecha_alta: formData.fecha_alta || null,
        fecha_baja: formData.fecha_baja || null,
        fecha_taller: formData.fecha_taller || null,
        referans: formData.referans || null,
        barcode: formData.barcode || null,
        stone_type: finalStoneType,
        shape: finalShape,
        size: generateSize(),
        color: formData.color || null,
        clarity: formData.clarity || null,
        carat_weight: formData.carat_weight ? parseFloat(formData.carat_weight) : null,
        quantity: parseInt(formData.quantity),
        photo_url: photoUrl || null,
        price_per_ct: formData.price_per_ct ? parseFloat(formData.price_per_ct) : null,
        total_price: formData.total_price ? parseFloat(formData.total_price) : null,
        notes: formData.notes || null,
        status: formData.status,
      };

      if (stone) {
        const { error } = await supabase
          .from('loose_stones')
          .update(stoneData)
          .eq('id', stone.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('loose_stones').insert([stoneData]);
        if (error) throw error;
      }

      setNotification({
        type: 'success',
        title: stone ? 'Stone Updated' : 'Stone Added',
        message: stone ? 'Stone information has been updated successfully!' : 'New stone has been added to your inventory!'
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving stone:', error);
      setNotification({
        type: 'error',
        title: 'Save Failed',
        message: 'Error saving stone: ' + (error instanceof Error ? error.message : 'Unknown error')
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-lg border border-slate-200">
      <div className="flex items-center justify-between p-6 border-b border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">
          {stone ? 'Edit Stone' : 'Add Stone'}
        </h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-slate-600" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Queen ID
              <span className="ml-2 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                Auto-Generated
              </span>
            </label>
            <input
              type="text"
              value={formData.queen_id}
              readOnly
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-700 cursor-not-allowed font-mono"
              title="This ID is automatically generated"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Referans</label>
            <input
              type="text"
              value={formData.referans}
              onChange={(e) => setFormData({ ...formData, referans: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Barcode</label>
            <input
              type="text"
              value={formData.barcode}
              onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Stone Type *
            </label>
            <select
              required
              value={formData.stone_type}
              onChange={(e) => {
                setFormData({ ...formData, stone_type: e.target.value });
                setShowCustomStoneType(e.target.value === 'OTHER');
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Select stone type...</option>
              {STONE_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
              <option value="OTHER">Other (Custom)</option>
            </select>
            {showCustomStoneType && (
              <input
                type="text"
                required
                placeholder="Enter custom stone type..."
                value={customStoneType}
                onChange={(e) => setCustomStoneType(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mt-2"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Shape *</label>
            <select
              required
              value={formData.shape}
              onChange={(e) => {
                setFormData({ ...formData, shape: e.target.value });
                setShowCustomShape(e.target.value === 'OTHER');
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Select shape...</option>
              {SHAPES.map(shape => (
                <option key={shape} value={shape}>{shape}</option>
              ))}
              <option value="OTHER">Other (Custom)</option>
            </select>
            {showCustomShape && (
              <input
                type="text"
                required
                placeholder="Enter custom shape..."
                value={customShape}
                onChange={(e) => setCustomShape(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mt-2"
              />
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Size (Dimensions)
          </label>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <input
                type="number"
                step="0.01"
                placeholder="Length (mm)"
                value={formData.size_length}
                onChange={(e) => setFormData({ ...formData, size_length: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">Length</span>
            </div>
            <div>
              <input
                type="number"
                step="0.01"
                placeholder="Width (mm)"
                value={formData.size_width}
                onChange={(e) => setFormData({ ...formData, size_width: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">Width</span>
            </div>
            <div>
              <input
                type="number"
                step="0.01"
                placeholder="Height (mm)"
                value={formData.size_height}
                onChange={(e) => setFormData({ ...formData, size_height: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">Height (opt)</span>
            </div>
          </div>
          {(formData.size_length || formData.size_width || formData.size_height) && (
            <div className="mt-2 text-sm text-blue-600 font-medium">
              Display: {generateSize()}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Carat Weight</label>
            <div className="relative">
              <input
                type="number"
                step="0.001"
                placeholder="e.g., 0.25"
                value={formData.carat_weight}
                onChange={(e) => setFormData({ ...formData, carat_weight: e.target.value })}
                className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {formData.carat_weight && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">ct</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Color</label>
            <select
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Select color...</option>
              {COLORS.map(color => (
                <option key={color} value={color}>{color}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Clarity</label>
            <select
              value={formData.clarity}
              onChange={(e) => setFormData({ ...formData, clarity: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Select clarity...</option>
              {CLARITIES.map(clarity => (
                <option key={clarity} value={clarity}>{clarity}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Quantity *</label>
            <input
              type="number"
              required
              min="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Status *</label>
            <select
              required
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="USED">Used</option>
              <option value="ON_HAND">On Hand</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Price per Carat</label>
            <input
              type="number"
              step="0.01"
              placeholder="e.g., 1000.00"
              value={formData.price_per_ct}
              onChange={(e) => setFormData({ ...formData, price_per_ct: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Total Price (Auto-calculated)</label>
            <input
              type="text"
              value={formData.total_price ? `$${formData.total_price}` : 'Enter price/ct and carat weight'}
              readOnly
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-700 font-semibold cursor-not-allowed"
            />
            <span className="text-xs text-slate-500 mt-1 block">Calculated as: Price per Carat × Carat Weight</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Fecha Alta (Date Added)
            </label>
            <input
              type="text"
              value={formData.fecha_alta ? new Date(formData.fecha_alta).toLocaleDateString() : 'Not set'}
              readOnly
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 cursor-not-allowed"
            />
            <span className="text-xs text-slate-500 mt-1 block">When stone was added to inventory</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Fecha Baja (Date Completed/Returned)
            </label>
            <input
              type="text"
              value={formData.fecha_baja ? new Date(formData.fecha_baja).toLocaleDateString() : 'Not set'}
              readOnly
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 cursor-not-allowed"
            />
            <span className="text-xs text-slate-500 mt-1 block">When item was completed or returned</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Fecha Taller (Workshop Date)
            </label>
            <input
              type="text"
              value={formData.fecha_taller ? new Date(formData.fecha_taller).toLocaleDateString() : 'Not set'}
              readOnly
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600 cursor-not-allowed"
            />
            <span className="text-xs text-slate-500 mt-1 block">When order was added to workshop</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Photo</label>
          <div className="space-y-3">
            {previewImage && (
              <div className="relative w-full h-48 border border-slate-300 rounded-lg overflow-hidden">
                <img
                  src={previewImage}
                  alt="Stone"
                  className="w-full h-full object-contain bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, photo_url: '' });
                    setPreviewImage('');
                  }}
                  className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload Photo'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (showCamera) {
                    stopCamera();
                  } else {
                    setShowCamera(true);
                  }
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <Camera className="w-4 h-4" />
                {showCamera ? 'Close Camera' : 'Use Camera'}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />

            {showCamera && (
              <div className="space-y-4 border-2 border-blue-300 rounded-lg p-4 bg-blue-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-blue-900">
                    Camera Active - Take photos or close camera to save
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                    }}
                    className="px-3 py-1 bg-slate-600 text-white rounded hover:bg-slate-700 text-sm"
                  >
                    Close Camera
                  </button>
                </div>
                <div className="flex gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setShowPhotoViewer(false)}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                      !showPhotoViewer
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    📸 Capture ({capturedPhotos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPhotoViewer(true)}
                    disabled={capturedPhotos.length === 0}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 ${
                      showPhotoViewer
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    👁️ 360° Viewer
                  </button>
                </div>

                {!showPhotoViewer ? (
                  <AdvancedCameraCapture
                    onPhotosChange={(photos) => {
                      setCapturedPhotos(photos);
                      if (photos.length > 0 && photos[0]) {
                        setPreviewImage(photos[0].url);
                      }
                    }}
                    maxPhotos={72}
                    enable360Mode={true}
                  />
                ) : (
                  <div className="bg-slate-50 rounded-lg p-4">
                    <Viewer360
                      photos={capturedPhotos}
                      autoRotate={false}
                      rotationSpeed={100}
                    />
                  </div>
                )}

                {capturedPhotos.length > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-800">
                      ✓ {capturedPhotos.length} photo{capturedPhotos.length !== 1 ? 's' : ''} captured
                      {capturedPhotos.length > 1 && ` (${(360 / capturedPhotos.length).toFixed(1)}° per photo)`}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Notes</label>
          <textarea
            rows={3}
            placeholder="Any additional notes..."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || showCamera}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={showCamera ? 'Close camera before saving' : ''}
          >
            {saving ? 'Saving...' : showCamera ? 'Close Camera First' : stone ? 'Update Stone' : 'Add Stone'}
          </button>
        </div>
      </form>

      {notification && (
        <NotificationDialog
          type={notification.type}
          title={notification.title}
          message={notification.message}
          onClose={() => setNotification(null)}
          autoClose={notification.type === 'success' ? 2000 : undefined}
        />
      )}
    </div>
  );
}

export default LooseStoneForm;
