import { useState, useEffect, useRef } from 'react';
import { Palette, Gem, X, Sparkles, Loader, MapPin, Info, CheckCircle, Eye, Paintbrush, Camera, Wand2, Save, Target, Lightbulb, Zap } from 'lucide-react';
import type { StlFile, StlStoneRequirement } from '../lib/database.types';
import EnhancedStlViewer from './EnhancedStlViewer';
import QuickProngPlacer from './QuickProngPlacer';
import EasyStonePlacer from './EasyStonePlacer';
import SmartProngDetector from './SmartProngDetector';
import ProngMarkerPlacer from './ProngMarkerPlacer';
import SnapshotGallery from './SnapshotGallery';
import { supabase } from '../lib/supabase';
import { convertRequirementsToStoneGroups } from '../lib/smartStonePositioning';

interface ModelCustomizerProps {
  file: StlFile;
  onClose: () => void;
}

interface StoneGroup {
  type: string;
  stoneType: string;
  shape: string;
  count: number;
  estimatedSize: string;
  position: string;
  confidence: number;
  notes?: string;
  color?: string;
}

const METAL_COLORS = [
  { name: 'Yellow Gold', value: '#FFD700', hex: '#FFD700' },
  { name: 'White Gold', value: '#E5E4E2', hex: '#E5E4E2' },
  { name: 'Rose Gold', value: '#B76E79', hex: '#B76E79' },
  { name: 'Platinum', value: '#E5E4E2', hex: '#E5E4E2' },
  { name: 'Silver', value: '#C0C0C0', hex: '#C0C0C0' },
];

const STONE_COLORS = [
  { name: 'Diamond', value: '#FFFFFF', type: 'DIAMOND' },
  { name: 'Ruby', value: '#E0115F', type: 'RUBY' },
  { name: 'Sapphire', value: '#0F52BA', type: 'SAPPHIRE' },
  { name: 'Emerald', value: '#50C878', type: 'EMERALD' },
  { name: 'Amethyst', value: '#9966CC', type: 'AMETHYST' },
  { name: 'Topaz', value: '#FFD700', type: 'TOPAZ' },
  { name: 'Aquamarine', value: '#7FFFD4', type: 'AQUAMARINE' },
  { name: 'Pink Sapphire', value: '#FF69B4', type: 'PINK_SAPPHIRE' },
  { name: 'Citrine', value: '#FFA500', type: 'CITRINE' },
  { name: 'Peridot', value: '#9ACD32', type: 'PERIDOT' },
];

function ModelCustomizer({ file, onClose }: ModelCustomizerProps) {
  const [metalColor, setMetalColor] = useState(METAL_COLORS[0]);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [stoneMapping, setStoneMapping] = useState<StoneGroup[]>([]);
  const [aiAnalysisComplete, setAiAnalysisComplete] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [selectedStoneGroup, setSelectedStoneGroup] = useState<number | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(new Set());
  const [manualPlacementMode, setManualPlacementMode] = useState(false);
  const [snapshotReady, setSnapshotReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [showQuickPlacer, setShowQuickPlacer] = useState(false);
  const [showEasyPlacer, setShowEasyPlacer] = useState(false);
  const [showSmartDetector, setShowSmartDetector] = useState(false);
  const [showProngMarker, setShowProngMarker] = useState(false);
  const [stoneRequirements, setStoneRequirements] = useState<StlStoneRequirement[]>([]);
  const [snapshotPreview, setSnapshotPreview] = useState<string | null>(null);
  const [showSnapshotPreview, setShowSnapshotPreview] = useState(false);
  const [actual3DFileUrl, setActual3DFileUrl] = useState<string | null>(null);
  const [fileTypeError, setFileTypeError] = useState<string | null>(null);

  useEffect(() => {
    loadExistingStoneMapping();
    load3DFile();
  }, [file.id]);

  async function load3DFile() {
    try {
      const { data: files, error } = await supabase
        .from('model_3d_files')
        .select('*')
        .eq('stl_file_id', file.id)
        .eq('is_primary', true)
        .order('load_order', { ascending: true })
        .limit(1);

      if (error) throw error;

      if (files && files.length > 0) {
        const primaryFile = files[0];

        if (primaryFile.file_type?.toLowerCase() === 'stl') {
          setActual3DFileUrl(primaryFile.file_url);
          setFileTypeError(null);
        } else {
          setFileTypeError(`Uploaded file is in ${primaryFile.file_type?.toUpperCase()} format. The customizer only supports STL files. Please upload an STL version of your model.`);
          setActual3DFileUrl(null);
        }
      } else {
        if (file.stl_file_url && (file.stl_file_url.endsWith('.stl') || file.stl_file_url.includes('.stl'))) {
          setActual3DFileUrl(file.stl_file_url);
          setFileTypeError(null);
        } else {
          setFileTypeError('No STL file available. Please upload an STL file to use the 3D customizer.');
          setActual3DFileUrl(null);
        }
      }
    } catch (error) {
      console.error('Error loading 3D file:', error);
      setFileTypeError('Failed to load 3D file information.');
    }
  }

  async function loadExistingStoneMapping() {
    try {
      const { data: requirements, error } = await supabase
        .from('stl_stone_requirements')
        .select('*')
        .eq('stl_file_id', file.id);

      if (error) throw error;

      if (requirements && requirements.length > 0) {
        setStoneRequirements(requirements);
        const groups = convertRequirementsToStoneGroups(requirements);
        const groupsWithColors = groups.map((group) => ({
          ...group,
          color: group.color || getColorForStoneType(group.stoneType)
        }));
        setStoneMapping(groupsWithColors);
        setAiAnalysisComplete(true);
        return;
      }

      if (file.stone_groups && Array.isArray(file.stone_groups)) {
        const groups = file.stone_groups as StoneGroup[];
        const groupsWithColors = groups.map((group) => ({
          ...group,
          color: group.color || getColorForStoneType(group.stoneType)
        }));
        setStoneMapping(groupsWithColors);
        if (groupsWithColors.length > 0) {
          setAiAnalysisComplete(true);
        }
      }
    } catch (error) {
      console.error('Error loading stone requirements:', error);
    }
  }

  async function runAIStoneAnalysis() {
    if (!file.photos || (Array.isArray(file.photos) && file.photos.length === 0)) {
      setAnalysisError('No images available for analysis. Please add product images first.');
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-jewelry-images`;

      const images = Array.isArray(file.photos) ? file.photos : [];

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images: images,
          modelNumber: file.model_number
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const result = await response.json();

      if (result.success && result.data?.stoneGroups) {
        const groups = result.data.stoneGroups.map((group: StoneGroup) => ({
          ...group,
          color: getColorForStoneType(group.stoneType)
        }));

        setStoneMapping(groups);
        setAiAnalysisComplete(true);

        await supabase
          .from('stl_files')
          .update({ stone_groups: groups })
          .eq('id', file.id);

        const requirements = groups.map((group: StoneGroup) => ({
          stl_file_id: file.id,
          stone_type: group.stoneType || 'DIAMOND',
          shape: group.shape || 'ROUND',
          quantity: group.count || 1,
          size: group.estimatedSize || null,
          position: group.position || null,
        }));

        await supabase
          .from('stl_stone_requirements')
          .delete()
          .eq('stl_file_id', file.id);

        if (requirements.length > 0) {
          await supabase
            .from('stl_stone_requirements')
            .insert(requirements);
        }
      } else {
        throw new Error('No stone analysis data received');
      }
    } catch (error: any) {
      console.error('AI Analysis error:', error);
      setAnalysisError(error.message || 'Failed to analyze stones');
    } finally {
      setAnalyzing(false);
    }
  }

  function getColorForStoneType(stoneType: string): string {
    const color = STONE_COLORS.find(c => c.type === stoneType.toUpperCase());
    return color?.value || STONE_COLORS[0].value;
  }

  function updateGroupColor(groupIndex: number, newColor: string) {
    setStoneMapping(prev => {
      const updated = [...prev];
      updated[groupIndex] = { ...updated[groupIndex], color: newColor };

      // Save to database
      supabase
        .from('stl_files')
        .update({ stone_groups: updated })
        .eq('id', file.id)
        .then(() => console.log('Stone colors updated'));

      return updated;
    });
  }

  function toggleGroupExpansion(groupIndex: number) {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupIndex)) {
        next.delete(groupIndex);
      } else {
        next.add(groupIndex);
      }
      return next;
    });
  }

  function takeSnapshot() {
    if (!canvasRef.current) {
      alert('3D view not ready. Please wait a moment and try again.');
      return;
    }

    try {
      const canvas = canvasRef.current;
      const imageData = canvas.toDataURL('image/png');
      setSnapshotPreview(imageData);
      setShowSnapshotPreview(true);
    } catch (error) {
      console.error('Error capturing snapshot:', error);
      alert('Failed to capture snapshot');
    }
  }

  async function saveSnapshot() {
    if (!snapshotPreview) return;

    setSavingSnapshot(true);
    try {
      const { error } = await supabase
        .from('model_snapshots')
        .insert({
          stl_file_id: file.id,
          snapshot_image: snapshotPreview,
          metal_color: metalColor.name,
          stone_configuration: stoneMapping,
          notes: ''
        });

      if (error) throw error;

      alert('Snapshot saved successfully!');
      setShowSnapshotPreview(false);
      setSnapshotPreview(null);
    } catch (error) {
      console.error('Error saving snapshot:', error);
      alert('Failed to save snapshot: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setSavingSnapshot(false);
    }
  }

  function loadSnapshotConfiguration(metalColor: string, stoneConfig: any) {
    const color = METAL_COLORS.find(c => c.name === metalColor);
    if (color) {
      setMetalColor(color);
    }
    if (stoneConfig && Array.isArray(stoneConfig)) {
      setStoneMapping(stoneConfig);
    }
  }

  const totalStones = stoneMapping.reduce((sum, group) => {
    const count = Number(group.count);
    return sum + (isNaN(count) ? 0 : count);
  }, 0);

  console.log('ModelCustomizer render - showEasyPlacer:', showEasyPlacer, 'stoneRequirements:', stoneRequirements.length);

  return (
    <>
      {showQuickPlacer && actual3DFileUrl && (
        <QuickProngPlacer
          stlUrl={actual3DFileUrl}
          stlFileId={file.id}
          stoneRequirements={stoneRequirements}
          onClose={() => setShowQuickPlacer(false)}
          onSave={(stones) => {
            loadExistingStoneMapping();
            setShowQuickPlacer(false);
          }}
        />
      )}

      {showEasyPlacer && actual3DFileUrl && (
        <EasyStonePlacer
          stlUrl={actual3DFileUrl}
          stlFileId={file.id}
          stoneRequirements={stoneRequirements}
          onClose={() => setShowEasyPlacer(false)}
          onSave={(stones) => {
            loadExistingStoneMapping();
            setShowEasyPlacer(false);
          }}
        />
      )}

      {showSmartDetector && actual3DFileUrl && (
        <SmartProngDetector
          stlUrl={actual3DFileUrl}
          stlFileId={file.id}
          stoneRequirements={stoneRequirements}
          onClose={() => setShowSmartDetector(false)}
          onSave={(stones) => {
            loadExistingStoneMapping();
            setShowSmartDetector(false);
          }}
        />
      )}

      {showProngMarker && actual3DFileUrl && (
        <ProngMarkerPlacer
          stlUrl={actual3DFileUrl}
          stlFileId={file.id}
          stoneRequirements={stoneRequirements}
          onClose={() => setShowProngMarker(false)}
          onSave={(stones) => {
            loadExistingStoneMapping();
            setShowProngMarker(false);
          }}
        />
      )}

      <div className="fixed inset-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="bg-gradient-to-br from-slate-50 via-white to-slate-50 rounded-3xl shadow-2xl w-full max-w-[95vw] h-[95vh] flex flex-col border border-slate-200/50">
          {/* Header */}
          <div className="flex items-center justify-between px-8 py-5 border-b border-slate-200/60 bg-gradient-to-r from-rose-50 via-amber-50 to-blue-50">
            <div>
              <h2 className="text-2xl font-semibold text-slate-800 tracking-tight">3D Model Customizer</h2>
              <p className="text-slate-500 text-sm mt-0.5">{file.model_number}</p>
              {aiAnalysisComplete && totalStones > 0 && (
                <p className="text-slate-600 text-xs mt-2 flex items-center gap-1.5 bg-white/70 px-3 py-1.5 rounded-full w-fit shadow-sm">
                  <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span className="font-medium">{totalStones} stones visualized</span>
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/60 rounded-xl transition-all"
          >
            <X className="w-6 h-6 text-slate-600" />
          </button>
        </div>

        <div className="flex-1 flex gap-5 p-6 overflow-hidden">
          {/* Left Panel - 3D Viewer Full Height */}
          <div className="flex-[2] flex flex-col min-w-0">
            {/* 3D Viewer - Full Space */}
            {fileTypeError ? (
              <div className="h-full flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border-2 border-dashed border-red-300">
                <div className="text-center max-w-md px-6">
                  <Info className="w-16 h-16 text-red-400 mx-auto mb-4" />
                  <p className="text-red-600 font-medium mb-2">Unsupported File Format</p>
                  <p className="text-red-500 text-sm mb-4">{fileTypeError}</p>
                  <p className="text-slate-600 text-xs">
                    Tip: You can export STL files from most 3D software (Rhino, Blender, etc.)
                  </p>
                </div>
              </div>
            ) : actual3DFileUrl ? (
              <div className="h-full bg-gradient-to-br from-slate-800 via-slate-700 to-slate-800 rounded-2xl border border-slate-600/30 shadow-xl relative overflow-hidden">
                <EnhancedStlViewer
                  stlUrl={actual3DFileUrl}
                  metalColor={metalColor.value}
                  metalType={metalColor.name}
                  stoneGroups={stoneMapping}
                  environmentPreset="studio"
                  onError={setViewerError}
                  onSnapshotReady={(canvas) => {
                    canvasRef.current = canvas;
                    setSnapshotReady(true);
                  }}
                />
                <div className="absolute top-4 right-4">
                  <button
                    onClick={takeSnapshot}
                    className="px-5 py-2.5 bg-gradient-to-r from-blue-500/90 to-indigo-500/90 backdrop-blur-sm text-white rounded-xl shadow-lg hover:from-blue-600 hover:to-indigo-600 flex items-center gap-2 text-sm font-medium transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    Snapshot
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border-2 border-dashed border-slate-300">
                <div className="text-center">
                  <Loader className="w-16 h-16 text-slate-300 mx-auto mb-4 animate-spin" />
                  <p className="text-slate-500 font-medium mb-2">Loading 3D model...</p>
                  <p className="text-slate-400 text-sm">Please wait</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Controls */}
          <div className="w-72 flex flex-col gap-4 overflow-y-auto pr-2">
            {/* Metal Color Section - Minimal & Elegant */}
            <div className="bg-gradient-to-br from-white via-rose-50/30 to-amber-50/30 rounded-2xl p-4 border border-slate-200/50 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Palette className="w-4 h-4 text-amber-600" />
                <h3 className="font-medium text-slate-700 text-sm">Metal Color</h3>
              </div>
              <div className="space-y-2">
                {METAL_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setMetalColor(color)}
                    className={`w-full px-3 py-2.5 rounded-xl border transition-all flex items-center gap-3 group ${
                      metalColor.name === color.name
                        ? 'border-amber-400/60 bg-gradient-to-r from-amber-50/80 to-yellow-50/80 shadow-sm'
                        : 'border-slate-200/60 hover:border-slate-300 bg-white/60 hover:bg-white'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-full shadow-md border-2 border-white/80"
                      style={{ backgroundColor: color.value }}
                    />
                    <span className="text-sm font-medium text-slate-700">{color.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Stone Groups with Color Pickers */}
            {aiAnalysisComplete && stoneMapping.length > 0 && (
              <div className="bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 rounded-2xl p-4 border border-slate-200/50 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Gem className="w-4 h-4 text-blue-600" />
                  <h3 className="font-medium text-slate-700 text-sm">Stone Customization</h3>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {stoneMapping.map((group, index) => (
                    <div
                      key={index}
                      className={`rounded-xl border transition-all overflow-hidden ${
                        selectedStoneGroup === index
                          ? 'border-blue-300/60 bg-gradient-to-r from-blue-50/60 to-purple-50/60 shadow-sm'
                          : 'border-slate-200/60 bg-white/60 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div
                        onClick={() => {
                          setSelectedStoneGroup(index === selectedStoneGroup ? null : index);
                          toggleGroupExpansion(index);
                        }}
                        className="p-2.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                              style={{ backgroundColor: group.color }}
                            />
                            <span className="font-medium text-slate-700 text-xs">{group.type}</span>
                          </div>
                          <span className="text-xs text-slate-500 font-medium">{Number(group.count) || 0}</span>
                        </div>

                        {!expandedGroups.has(index) && (
                          <div className="text-xs text-slate-500 ml-7">
                            {group.shape} • {group.stoneType}
                          </div>
                        )}
                      </div>

                      {expandedGroups.has(index) && (
                        <div className="px-3 pb-3 space-y-3">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-slate-500">Type:</span>
                              <span className="ml-1 font-medium text-slate-700">{group.stoneType}</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Shape:</span>
                              <span className="ml-1 font-medium text-slate-700">{group.shape}</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Size:</span>
                              <span className="ml-1 font-medium text-slate-700">{group.estimatedSize || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Position:</span>
                              <span className="ml-1 font-medium text-slate-700">{group.position}</span>
                            </div>
                          </div>

                          {group.notes && (
                            <p className="text-xs text-slate-600 italic border-t border-slate-200 pt-2">
                              {group.notes}
                            </p>
                          )}

                          <div className="border-t border-slate-200/60 pt-2.5">
                            <p className="text-xs font-medium text-slate-600 mb-2">Stone Color:</p>
                            <div className="grid grid-cols-2 gap-1.5">
                              {STONE_COLORS.map((color) => (
                                <button
                                  key={color.type}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateGroupColor(index, color.value);
                                  }}
                                  className={`flex items-center gap-2 p-1.5 rounded-lg border transition-all ${
                                    group.color === color.value
                                      ? 'border-blue-400/60 bg-blue-50/60 shadow-sm'
                                      : 'border-slate-200/60 hover:border-slate-300 bg-white/60'
                                  }`}
                                >
                                  <div
                                    className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                                    style={{ backgroundColor: color.value }}
                                  />
                                  <span className="text-xs font-medium text-slate-700">{color.name}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Snapshot Preview */}
            {showSnapshotPreview && snapshotPreview && (
              <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl p-6 border border-blue-300 shadow-lg animate-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-900 text-lg">Snapshot Preview</h3>
                  <button
                    onClick={() => {
                      setShowSnapshotPreview(false);
                      setSnapshotPreview(null);
                    }}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="relative group">
                  <img
                    src={snapshotPreview}
                    alt="Snapshot preview"
                    className="w-full rounded-lg shadow-md border-2 border-slate-200"
                  />
                  <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
                    <span>{metalColor.name}</span>
                    <span>{new Date().toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={saveSnapshot}
                    disabled={savingSnapshot}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-400 disabled:to-slate-500 text-white rounded-lg font-semibold flex items-center justify-center gap-2 shadow-lg transition-all"
                  >
                    <Save className="w-5 h-5" />
                    {savingSnapshot ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => {
                      setShowSnapshotPreview(false);
                      setSnapshotPreview(null);
                    }}
                    className="px-4 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-semibold transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Snapshot Gallery */}
            <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl p-6 border border-slate-200 shadow-lg">
              <SnapshotGallery
                stlFileId={file.id}
                onLoadConfiguration={loadSnapshotConfiguration}
              />
            </div>

            {/* Model Info */}
            {(file.main_stone_shape || file.ring_size || file.band_width) && (
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-5 border-2 border-slate-200 shadow-sm">
                <h4 className="font-bold text-slate-900 mb-3">Model Information</h4>
                <div className="space-y-2 text-sm">
                  {file.main_stone_shape && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Main Stone:</span>
                      <span className="font-semibold text-slate-900">
                        {file.main_stone_count || 1} × {file.main_stone_shape}
                      </span>
                    </div>
                  )}
                  {file.ring_size && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Ring Size:</span>
                      <span className="font-semibold text-slate-900">{file.ring_size}</span>
                    </div>
                  )}
                  {file.band_width && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Band Width:</span>
                      <span className="font-semibold text-slate-900">{file.band_width}mm</span>
                    </div>
                  )}
                  {file.stl_volume_mm3 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Volume:</span>
                      <span className="font-semibold text-slate-900">{file.stl_volume_mm3.toFixed(2)}mm³</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {viewerError && (
              <div className="bg-red-50 rounded-lg p-4 border-2 border-red-200">
                <p className="text-red-600 text-sm font-medium">{viewerError}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer - Snapshots Gallery */}
        <div className="p-5 border-t border-slate-200/60 bg-gradient-to-r from-rose-50/40 via-white to-blue-50/40">
          <div className="flex items-start justify-between gap-6">
            <div className="flex-1">
              <SnapshotGallery stlFileId={file.id} compact />
            </div>
            <button
              onClick={onClose}
              className="px-8 py-3 bg-gradient-to-r from-slate-700 to-slate-800 text-white rounded-xl hover:from-slate-800 hover:to-slate-900 font-medium shadow-lg hover:shadow-xl transition-all"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

export default ModelCustomizer;
