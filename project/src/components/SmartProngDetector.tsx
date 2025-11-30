import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Sparkles, Save, Eye, EyeOff, CheckCircle, X, Lightbulb } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { detectProngTips, ProngPoint } from '../lib/prongDetection';
import { createGemGeometry, getGemCut, getSizeInMM } from '../lib/gemCatalog';

interface SmartProngDetectorProps {
  stlUrl: string;
  stlFileId: string;
  stoneRequirements: any[];
  onClose: () => void;
  onSave: (stones: any[]) => void;
}

function DetectedProngHighlight({ prong, index, isEnabled, onClick }: {
  prong: ProngPoint;
  index: number;
  isEnabled: boolean;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <group position={[prong.position.x, prong.position.y, prong.position.z]}>
      <mesh
        onClick={onClick}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <sphereGeometry args={[1.2, 32, 32]} />
        <meshStandardMaterial
          color={isEnabled ? '#00FF00' : '#666666'}
          transparent
          opacity={hovered ? 0.9 : 0.6}
          emissive={isEnabled ? '#00FF00' : '#333333'}
          emissiveIntensity={hovered ? 1.0 : 0.7}
        />
      </mesh>

      {isEnabled && (
        <>
          <mesh>
            <ringGeometry args={[1.5, 2.0, 32]} />
            <meshBasicMaterial color="#00FF00" transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>

          <mesh position={[0, 3, 0]}>
            <coneGeometry args={[0.3, 1.5, 32]} />
            <meshStandardMaterial
              color="#00FF00"
              emissive="#00FF00"
              emissiveIntensity={0.8}
              transparent
              opacity={0.8}
            />
          </mesh>
        </>
      )}

      {hovered && (
        <mesh position={[0, 4, 0]}>
          <sphereGeometry args={[0.5, 16, 16]} />
          <meshBasicMaterial color="#FFFF00" />
        </mesh>
      )}
    </group>
  );
}

function GemPreview({ stone }: { stone: any }) {
  return (
    <group position={[stone.position.x, stone.position.y, stone.position.z]}>
      <mesh castShadow>
        <StoneGeometry shape={stone.shape} size={stone.size} />
        <meshStandardMaterial
          color={stone.color}
          transparent
          opacity={0.9}
          metalness={0.3}
          roughness={0.2}
          emissive={stone.color}
          emissiveIntensity={0.3}
        />
      </mesh>
    </group>
  );
}

function StoneGeometry({ shape, size }: { shape: string; size: number }) {
  const gemCut = getGemCut(shape);
  if (gemCut) {
    const geometry = createGemGeometry(gemCut, size);
    return <primitive object={geometry} attach="geometry" />;
  }
  return <sphereGeometry args={[size, 32, 32]} />;
}

function Model3D({ url, onGeometryLoad }: { url: string; onGeometryLoad: (geo: THREE.BufferGeometry) => void }) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const loader = new STLLoader();
    loader.load(url, (geo) => {
      geo.computeBoundingBox();
      geo.computeVertexNormals();
      const bbox = geo.boundingBox;
      if (bbox) {
        const size = new THREE.Vector3();
        bbox.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
          const newScale = 40 / maxDim;
          setScale(newScale);
        }
      }
      setGeometry(geo);
      onGeometryLoad(geo);
    });
  }, [url]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} scale={scale}>
      <meshStandardMaterial
        color="#FFD700"
        metalness={0.8}
        roughness={0.2}
        envMapIntensity={1.5}
      />
    </mesh>
  );
}

function getColorForStoneType(stoneType: string): string {
  const colors: Record<string, string> = {
    'DIAMOND': '#E8F4F8',
    'EMERALD': '#50C878',
    'RUBY': '#E0115F',
    'SAPPHIRE': '#0F52BA',
    'AMETHYST': '#9966CC',
    'TOPAZ': '#FFD700',
    'AQUAMARINE': '#7FFFD4'
  };
  return colors[stoneType.toUpperCase()] || '#FFFFFF';
}

export default function SmartProngDetector({
  stlUrl,
  stlFileId,
  stoneRequirements,
  onClose,
  onSave
}: SmartProngDetectorProps) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [detectedProngs, setDetectedProngs] = useState<ProngPoint[]>([]);
  const [enabledProngs, setEnabledProngs] = useState<Set<number>>(new Set());
  const [currentStoneType, setCurrentStoneType] = useState<any>(null);
  const [placedStones, setPlacedStones] = useState<any[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [showProngs, setShowProngs] = useState(true);

  useEffect(() => {
    if (stoneRequirements.length > 0) {
      setCurrentStoneType(stoneRequirements[0]);
    }
  }, [stoneRequirements]);

  useEffect(() => {
    if (geometry && detectedProngs.length === 0) {
      runDetection();
    }
  }, [geometry]);

  function runDetection() {
    if (!geometry) return;

    setDetecting(true);
    console.log('🔍 Running AI prong detection...');

    setTimeout(() => {
      const prongs = detectProngTips(geometry);
      setDetectedProngs(prongs);

      const initialEnabled = new Set(prongs.map((_, idx) => idx));
      setEnabledProngs(initialEnabled);

      setDetecting(false);
      console.log(`✅ Detected ${prongs.length} prongs`);
    }, 100);
  }

  function toggleProng(index: number) {
    const newEnabled = new Set(enabledProngs);
    if (newEnabled.has(index)) {
      newEnabled.delete(index);
    } else {
      newEnabled.add(index);
    }
    setEnabledProngs(newEnabled);
  }

  function selectAll() {
    const allIndices = new Set(detectedProngs.map((_, idx) => idx));
    setEnabledProngs(allIndices);
  }

  function selectNone() {
    setEnabledProngs(new Set());
  }

  function autoPlaceGems() {
    if (!currentStoneType) return;

    const sizeInMM = getSizeInMM(currentStoneType.size || '1.5mm');
    const enabledProngsList = Array.from(enabledProngs).map(idx => detectedProngs[idx]);

    const stones = enabledProngsList.map((prong, idx) => ({
      id: `stone-${Date.now()}-${idx}`,
      position: { ...prong.position },
      size: sizeInMM * 0.5,
      color: getColorForStoneType(currentStoneType.stone_type),
      shape: currentStoneType.shape || 'ROUND',
      type: currentStoneType.stone_type,
      visible: true
    }));

    setPlacedStones(stones);
  }

  async function saveStonePositions() {
    try {
      const { error } = await supabase
        .from('stl_files')
        .update({
          stone_groups: placedStones.map(s => ({
            type: s.type,
            stoneType: s.type,
            shape: s.shape,
            count: 1,
            estimatedSize: `${s.size * 2}mm`,
            position: 'AI Detected',
            confidence: 1.0,
            color: s.color,
            stones: [{ position: s.position, size: s.size, color: s.color, shape: s.shape }]
          }))
        })
        .eq('id', stlFileId);

      if (error) throw error;
      onSave(placedStones);
      alert('Stone positions saved successfully!');
      onClose();
    } catch (error) {
      console.error('Error saving stones:', error);
      alert('Failed to save stone positions');
    }
  }

  const enabledCount = enabledProngs.size;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-6">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col border border-slate-700">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Lightbulb className="w-7 h-7 text-green-400" />
              Smart Prong Detector
            </h2>
            <p className="text-slate-400 text-sm mt-1">AI highlights prongs - click to enable/disable, then auto-place gems!</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-700 rounded-lg"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 flex gap-6 p-6 overflow-hidden">
          <div className="flex-1 relative bg-black rounded-xl overflow-hidden border border-slate-700">
            {detecting && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10">
                <div className="text-center">
                  <Sparkles className="w-16 h-16 text-green-400 animate-spin mx-auto mb-4" />
                  <p className="text-white text-xl font-bold">Detecting Prongs...</p>
                  <p className="text-slate-400 text-sm mt-2">AI analyzing 3D geometry</p>
                </div>
              </div>
            )}

            <Canvas dpr={[1, 2]} gl={{ preserveDrawingBuffer: true, antialias: true }}>
              <color attach="background" args={['#0a0a0a']} />
              <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
              <ambientLight intensity={0.6} />
              <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow />
              <directionalLight position={[-10, -10, -5]} intensity={0.6} />
              <pointLight position={[0, 15, 0]} intensity={0.8} />

              <Model3D url={stlUrl} onGeometryLoad={setGeometry} />

              {showProngs && detectedProngs.map((prong, idx) => (
                <DetectedProngHighlight
                  key={idx}
                  prong={prong}
                  index={idx}
                  isEnabled={enabledProngs.has(idx)}
                  onClick={() => toggleProng(idx)}
                />
              ))}

              {placedStones.map((stone) => (
                <GemPreview key={stone.id} stone={stone} />
              ))}

              <OrbitControls enablePan enableZoom enableRotate />
            </Canvas>

            <div className="absolute top-4 left-4 bg-black/80 rounded-lg p-4 text-white border border-green-500">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></div>
                <span className="font-bold">Green = AI Detected Prong</span>
              </div>
              <div className="text-sm text-slate-300">
                <p>• Click prong to enable/disable</p>
                <p>• Green = enabled, Gray = disabled</p>
              </div>
            </div>
          </div>

          <div className="w-96 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-green-400" />
                Detection Results
              </h3>
              <div className="space-y-2">
                <div className="bg-green-600 text-white px-4 py-3 rounded-lg font-bold text-center">
                  {detectedProngs.length} Prongs Detected
                </div>
                <div className="bg-slate-700 text-white px-4 py-3 rounded-lg font-bold text-center">
                  {enabledCount} Enabled
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={selectAll}
                  className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold"
                >
                  <CheckCircle className="w-4 h-4 inline mr-1" />
                  All
                </button>
                <button
                  onClick={selectNone}
                  className="flex-1 px-3 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg text-sm font-semibold"
                >
                  <X className="w-4 h-4 inline mr-1" />
                  None
                </button>
                <button
                  onClick={() => setShowProngs(!showProngs)}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
                >
                  {showProngs ? <EyeOff className="w-4 h-4 inline mr-1" /> : <Eye className="w-4 h-4 inline mr-1" />}
                  {showProngs ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3">Active Stone Type</h3>
              <select
                value={currentStoneType?.id || ''}
                onChange={(e) => {
                  const req = stoneRequirements.find(r => r.id === e.target.value);
                  setCurrentStoneType(req);
                }}
                className="w-full px-4 py-3 bg-slate-700 text-white rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-green-500 font-semibold"
              >
                {stoneRequirements.map(req => (
                  <option key={req.id} value={req.id}>
                    {req.stone_type} - {req.shape} ({req.quantity})
                  </option>
                ))}
              </select>

              {currentStoneType && (
                <div className="mt-3 bg-slate-700/50 rounded-lg p-3 text-sm">
                  <p className="text-slate-400">Size: <span className="text-white font-semibold">{currentStoneType.size}</span></p>
                  <p className="text-slate-400">Shape: <span className="text-white font-semibold">{currentStoneType.shape}</span></p>
                  <p className="text-slate-400">Quantity: <span className="text-white font-semibold">{currentStoneType.quantity}</span></p>
                </div>
              )}
            </div>

            <button
              onClick={autoPlaceGems}
              disabled={enabledCount === 0 || !currentStoneType}
              className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-700 disabled:to-slate-600 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all shadow-lg"
            >
              <Sparkles className="w-6 h-6" />
              Auto-Place {enabledCount} Gems
            </button>

            {placedStones.length > 0 && (
              <div className="bg-green-900/30 border border-green-600 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span className="text-white font-bold">{placedStones.length} Gems Placed!</span>
                </div>
                <button
                  onClick={saveStonePositions}
                  className="w-full mt-3 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  Save to Database
                </button>
              </div>
            )}

            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
              <h3 className="text-white font-bold mb-2 text-sm">Detection Methods Used:</h3>
              <div className="space-y-1 text-xs text-slate-300">
                <p>✓ Upward-facing tips</p>
                <p>✓ Vertical cylinders (Matrix Gold)</p>
                <p>✓ Thin vertical projections</p>
                <p>✓ Y-axis extrema (grid-based)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
