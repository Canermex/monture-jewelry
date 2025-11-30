import { useState } from 'react';
import { Camera, Eye, Save, Upload } from 'lucide-react';
import AdvancedCameraCapture from './AdvancedCameraCapture';
import Viewer360 from './Viewer360';
import { supabase } from '../lib/supabase';

interface CapturedPhoto {
  id: string;
  url: string;
  blob: Blob;
  timestamp: number;
  cropArea?: { x: number; y: number; width: number; height: number };
}

export default function StonePhotographyStudio() {
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [activeTab, setActiveTab] = useState<'capture' | 'view'>('capture');
  const [sequenceTitle, setSequenceTitle] = useState('');
  const [saving, setSaving] = useState(false);

  async function saveSequenceToDatabase() {
    if (photos.length === 0) {
      alert('No photos to save!');
      return;
    }

    if (!sequenceTitle.trim()) {
      alert('Please enter a sequence title');
      return;
    }

    setSaving(true);

    try {
      // Upload all photos to Supabase storage
      const uploadedPhotos = [];

      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const fileName = `sequence-${Date.now()}-${i}.jpg`;
        const filePath = `360-sequences/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('jewelry-files')
          .upload(filePath, photo.blob);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('jewelry-files')
          .getPublicUrl(filePath);

        uploadedPhotos.push({
          url: publicUrl,
          order: i,
          angle: (i / photos.length) * 360
        });
      }

      // Create sequence record
      const { data: sequence, error: sequenceError } = await supabase
        .from('photo_sequences')
        .insert({
          title: sequenceTitle,
          sequence_type: '360',
          total_photos: photos.length,
          rotation_degrees: 360 / photos.length
        })
        .select()
        .single();

      if (sequenceError) throw sequenceError;

      // Insert all photos
      const photosToInsert = uploadedPhotos.map(p => ({
        sequence_id: sequence.id,
        photo_url: p.url,
        sequence_order: p.order,
        angle_degrees: p.angle
      }));

      const { error: photosError } = await supabase
        .from('sequence_photos')
        .insert(photosToInsert);

      if (photosError) throw photosError;

      alert(`✓ Saved ${photos.length} photos as "${sequenceTitle}"!`);

      // Clear photos after successful save
      setPhotos([]);
      setSequenceTitle('');

    } catch (error) {
      console.error('Error saving sequence:', error);
      alert('Failed to save photo sequence. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">
            Professional Stone Photography Studio
          </h1>
          <p className="text-slate-600">
            Capture multiple angles with grid overlay, autofocus, and 360° turntable automation
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-xl shadow-lg mb-6">
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab('capture')}
              className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 font-semibold transition-colors ${
                activeTab === 'capture'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <Camera className="w-5 h-5" />
              Capture Photos
            </button>
            <button
              onClick={() => setActiveTab('view')}
              className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 font-semibold transition-colors ${
                activeTab === 'view'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <Eye className="w-5 h-5" />
              360° Viewer
              {photos.length > 0 && (
                <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                  {photos.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          {activeTab === 'capture' ? (
            <div className="space-y-6">
              <AdvancedCameraCapture
                onPhotosChange={setPhotos}
                maxPhotos={72}
                enable360Mode={true}
              />

              {photos.length > 0 && (
                <div className="border-t pt-6 space-y-4">
                  <h3 className="text-xl font-semibold text-slate-800">
                    Save Photo Sequence
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Sequence Title
                      </label>
                      <input
                        type="text"
                        value={sequenceTitle}
                        onChange={(e) => setSequenceTitle(e.target.value)}
                        placeholder="e.g., Diamond Ring - 360° View"
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={saveSequenceToDatabase}
                        disabled={saving || !sequenceTitle.trim()}
                        className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Save className="w-5 h-5" />
                        {saving ? 'Saving...' : `Save ${photos.length} Photos`}
                      </button>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800">
                        <strong>Ready to save:</strong> {photos.length} photos
                        {photos.length > 1 && ` (${(360 / photos.length).toFixed(1)}° per photo)`}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-800 mb-2">
                  360° Interactive Viewer
                </h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Drag left/right to rotate the view</li>
                  <li>• Click "Auto Rotate" to spin automatically</li>
                  <li>• Use zoom controls to get closer</li>
                  <li>• Fullscreen mode available</li>
                </ul>
              </div>

              <Viewer360
                photos={photos}
                autoRotate={false}
                rotationSpeed={100}
              />

              {photos.length === 0 && (
                <div className="text-center py-12">
                  <Camera className="w-16 h-16 mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-600 text-lg mb-2">
                    No photos captured yet
                  </p>
                  <p className="text-slate-500 text-sm mb-4">
                    Switch to "Capture Photos" tab to start
                  </p>
                  <button
                    onClick={() => setActiveTab('capture')}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Start Capturing
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Help Section */}
        <div className="mt-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-3">
            Quick Guide
          </h3>
          <div className="grid md:grid-cols-2 gap-6 text-sm text-slate-700">
            <div>
              <h4 className="font-semibold mb-2">Standard Photography:</h4>
              <ol className="list-decimal list-inside space-y-1">
                <li>Select your camera and click "Start Camera"</li>
                <li>Enable grid overlay for better composition</li>
                <li>Toggle autofocus or click to set focus point</li>
                <li>Click the capture button to take photos</li>
                <li>Review photos in the camera roll</li>
              </ol>
            </div>
            <div>
              <h4 className="font-semibold mb-2">360° Turntable Mode:</h4>
              <ol className="list-decimal list-inside space-y-1">
                <li>Place jewelry on turntable</li>
                <li>Set number of photos (24-36 recommended)</li>
                <li>Set interval between captures (5-10 seconds)</li>
                <li>Click "Start 360° Capture"</li>
                <li>Rotate turntable manually between captures</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
