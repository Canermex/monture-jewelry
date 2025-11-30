import React, { useState, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Zap, Save, X, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { detectProngTips } from '../lib/prongDetection';
import { createGemGeometry, getGemCut, getSizeInMM } from '../lib/gemCatalog';

interface QuickProngPlacerProps {
  stlUrl: string;
  stlFileId: string;
  stoneRequirements: any[];
  onClose: () => void;
  onSave: (stones: any[]) => void;
}

function ClickableMesh({ geometry, scale, onMeshClick }: any) {
  const { camera, raycaster, scene } = useThree();

  function handleClick(event: any) {
    event.stopPropagation();

    const mouse = new THREE.Vector2(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1
    );

    raycaster.setFromCamera(mouse, camera);
    const scaledGeo = geometry.clone().scale(scale, scale, scale);
    const tempMesh = new THREE.Mesh(scaledGeo);

    const intersects = raycaster.intersectObject(tempMesh);

    if (intersects.length > 0) {
      const point = intersects[0].point;
      onMeshClick(point);
    }
  }

  return (
    <mesh geometry={geometry} scale={scale} onClick={handleClick}>
      <meshStandardMaterial
        color="#FFD700"
        metalness={0.8}
        roughness={0.2}
      />
    </mesh>
  );
}

function ProngMarker({ position, index, isAuto, onClick, onDelete }: any) {
  const [hovered, setHovered] = useState(false);

  return (
    <group position={[position.x, position.y, position.z]}>
      <mesh
        onClick={onClick}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <sphereGeometry args={[1.2, 32, 32]} />
        <meshStandardMaterial
          color={isAuto ? '#00FF00' : '#FF6B6B'}
          transparent
          opacity={hovered ? 0.9 : 0.7}
          emissive={isAuto ? '#00FF00' : '#FF6B6B'}
          emissiveIntensity={hovered ? 1.2 : 0.8}
        />
      </mesh>

      <mesh position={[0, 2, 0]}>
        <coneGeometry args={[0.4, 1.5, 32]} />
        <meshStandardMaterial
          color={isAuto ? '#00FF00' : '#FF6B6B'}
          emissive={isAuto ? '#00FF00' : '#FF6B6B'}
          emissiveIntensity={0.8}
        />
      </mesh>

      {hovered && (
        <mesh position={[0, 0, 0]} scale={1.3}>
          <sphereGeometry args={[1.5, 16, 16]} />
          <meshBasicMaterial color="#FFFF00" transparent opacity={0.3} wireframe />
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

function Model3D({ url, onGeometryLoad, onMeshClick }: any) {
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

  return <ClickableMesh geometry={geometry} scale={scale} onMeshClick={onMeshClick} />;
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

export default function QuickProngPlacer({
  stlUrl,
  stlFileId,
  stoneRequirements,
  onClose,
  onSave
}: QuickProngPlacerProps) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [prongs, setProngs] = useState<Array<{ position: THREE.Vector3; isAuto: boolean }>>([]);
  const [currentStoneType, setCurrentStoneType] = useState<any>(null);
  const [placedStones, setPlacedStones] = useState<any[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [showProngs, setShowProngs] = useState(true);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');

  useEffect(() => {
    if (stoneRequirements.length > 0) {
      setCurrentStoneType(stoneRequirements[0]);
    }
  }, [stoneRequirements]);

  useEffect(() => {
    if (geometry && prongs.length === 0) {
      autoDetect();
    }
  }, [geometry]);

  function autoDetect() {
    if (!geometry) return;

    setDetecting(true);
    setMode('auto');

    setTimeout(() => {
      const detected = detectProngTips(geometry);
      const newProngs = detected.map(p => ({ position: p.position, isAuto: true }));
      setProngs(newProngs);
      setDetecting(false);
    }, 100);
  }

  function handleMeshClick(point: THREE.Vector3) {
    if (mode === 'manual') {
      setProngs([...prongs, { position: point.clone(), isAuto: false }]);
    }
  }

  function deleteProng(index: number) {
    setProngs(prongs.filter((_, i) => i !== index));
  }

  function clearAll() {
    setProngs([]);
  }

  function placeGems() {
    if (!currentStoneType || prongs.length === 0) return;

    const sizeInMM = getSizeInMM(currentStoneType.size || '1.5mm');

    const stones = prongs.map((prong, idx) => ({
      id: `stone-${Date.now()}-${idx}`,
      position: { x: prong.position.x, y: prong.position.y, z: prong.position.z },
      size: sizeInMM * 0.5,
      color: getColorForStoneType(currentStoneType.stone_type),
      shape: currentStoneType.shape || 'ROUND',
      type: currentStoneType.stone_type,
      visible: true
    }));

    setPlacedStones(stones);
  }

  async function saveStones() {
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
            position: 'Placed',
            confidence: 1.0,
            color: s.color,
            stones: [{ position: s.position, size: s.size, color: s.color, shape: s.shape }]
          }))
        })
        .eq('id', stlFileId);

      if (error) throw error;
      onSave(placedStones);
      alert('Stones saved successfully!');
      onClose();
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to save');
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur flex items-center justify-center z-[60] p-4">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col border border-slate-700">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Zap className="w-7 h-7 text-yellow-400" />
              Quick Prong Placer
            </h2>
            <p className="text-slate-400 text-sm mt-1">Auto-detect or click to manually mark prongs</p>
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
                  <Zap className="w-16 h-16 text-yellow-400 animate-pulse mx-auto mb-4" />
                  <p className="text-white text-xl font-bold">Auto-Detecting Prongs...</p>
                </div>
              </div>
            )}

            <Canvas dpr={[1, 2]}>
              <color attach="background" args={['#0a0a0a']} />
              <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
              <ambientLight intensity={0.6} />
              <directionalLight position={[10, 10, 5]} intensity={1.2} />
              <pointLight position={[0, 15, 0]} intensity={0.8} />

              <Model3D url={stlUrl} onGeometryLoad={setGeometry} onMeshClick={handleMeshClick} />

              {showProngs && prongs.map((prong, idx) => (
                <ProngMarker
                  key={idx}
                  position={prong.position}
                  index={idx}
                  isAuto={prong.isAuto}
                  onClick={() => {}}
                  onDelete={() => deleteProng(idx)}
                />
              ))}

              {placedStones.map((stone) => (
                <GemPreview key={stone.id} stone={stone} />
              ))}

              <OrbitControls />
            </Canvas>

            <div className="absolute top-4 left-4 bg-black/90 rounded-lg p-4 border border-yellow-400">
              <div className="text-white space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  <span>Green = Auto-detected</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-400"></div>
                  <span>Red = Manual click</span>
                </div>
                {mode === 'manual' && (
                  <p className="text-yellow-400 font-bold mt-2">Click model to add prongs!</p>
                )}
              </div>
            </div>
          </div>

          <div className="w-80 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3">Prongs ({prongs.length})</h3>

              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  onClick={() => { setMode('auto'); autoDetect(); }}
                  className={`px-4 py-2 rounded-lg font-semibold ${mode === 'auto' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300'}`}
                >
                  <Zap className="w-4 h-4 inline mr-1" />
                  Auto
                </button>
                <button
                  onClick={() => setMode('manual')}
                  className={`px-4 py-2 rounded-lg font-semibold ${mode === 'manual' ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-300'}`}
                >
                  <Plus className="w-4 h-4 inline mr-1" />
                  Manual
                </button>
              </div>

              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setShowProngs(!showProngs)}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
                >
                  {showProngs ? <EyeOff className="w-4 h-4 inline mr-1" /> : <Eye className="w-4 h-4 inline mr-1" />}
                  {showProngs ? 'Hide' : 'Show'}
                </button>
                <button
                  onClick={clearAll}
                  className="flex-1 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold"
                >
                  <Trash2 className="w-4 h-4 inline mr-1" />
                  Clear
                </button>
              </div>
            </div>

            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3">Stone Type</h3>
              <select
                value={currentStoneType?.id || ''}
                onChange={(e) => {
                  const req = stoneRequirements.find(r => r.id === e.target.value);
                  setCurrentStoneType(req);
                }}
                className="w-full px-4 py-3 bg-slate-700 text-white rounded-lg border-2 border-slate-600 font-semibold"
              >
                {stoneRequirements.map(req => (
                  <option key={req.id} value={req.id}>
                    {req.stone_type} - {req.shape}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={placeGems}
              disabled={prongs.length === 0}
              className="w-full px-6 py-4 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 disabled:from-slate-700 disabled:to-slate-600 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3"
            >
              <Zap className="w-6 h-6" />
              Place {prongs.length} Gems
            </button>

            {placedStones.length > 0 && (
              <button
                onClick={saveStones}
                className="w-full px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3"
              >
                <Save className="w-6 h-6" />
                Save to Database
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
