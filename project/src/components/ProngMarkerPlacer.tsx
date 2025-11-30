import React, { useState, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Html } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { MapPin, Plus, Trash2, Save, Target, Wand2, RotateCcw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createGemGeometry, getGemCut, getSizeInMM } from '../lib/gemCatalog';

interface Prong {
  id: string;
  position: { x: number; y: number; z: number };
  normal: { x: number; y: number; z: number };
}

interface Stone {
  id: string;
  position: { x: number; y: number; z: number };
  size: number;
  color: string;
  shape: string;
  type: string;
  visible: boolean;
}

interface ProngMarkerPlacerProps {
  stlUrl: string;
  stlFileId: string;
  stoneRequirements: any[];
  onClose: () => void;
  onSave: (stones: Stone[]) => void;
}

function ProngMarker({ prong, onClick, isActive }: { prong: Prong; onClick: () => void; isActive: boolean }) {
  return (
    <group position={[prong.position.x, prong.position.y, prong.position.z]}>
      <mesh onClick={onClick}>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshStandardMaterial
          color={isActive ? '#FFD700' : '#FF6B6B'}
          transparent
          opacity={0.8}
          emissive={isActive ? '#FFD700' : '#FF6B6B'}
          emissiveIntensity={0.5}
        />
      </mesh>
      {isActive && (
        <mesh>
          <ringGeometry args={[1.2, 1.5, 32]} />
          <meshBasicMaterial color="#FFD700" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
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

function GemStone({ stone, onClick, isSelected, onDelete }: { stone: Stone; onClick: () => void; isSelected: boolean; onDelete: () => void }) {
  if (!stone.visible) return null;

  return (
    <group position={[stone.position.x, stone.position.y, stone.position.z]}>
      <mesh onClick={onClick} castShadow>
        <StoneGeometry shape={stone.shape} size={stone.size} />
        <meshStandardMaterial
          color={isSelected ? '#FFD700' : stone.color}
          transparent
          opacity={0.85}
          metalness={0.3}
          roughness={0.2}
          emissive={isSelected ? '#FFD700' : stone.color}
          emissiveIntensity={isSelected ? 0.4 : 0.2}
        />
      </mesh>
      {isSelected && (
        <Html>
          <div className="flex flex-col gap-1">
            <div className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-bold shadow-lg whitespace-nowrap">
              {stone.type} - {stone.shape}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded text-xs font-bold shadow-lg flex items-center gap-1 justify-center"
            >
              <Trash2 className="w-3 h-3" />
              Delete
            </button>
          </div>
        </Html>
      )}
    </group>
  );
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

function ClickToMarkProng({ onMarkProng, enabled }: { onMarkProng: (pos: THREE.Vector3, normal: THREE.Vector3) => void; enabled: boolean }) {
  const { raycaster, camera, scene } = useThree();
  const [hoverPoint, setHoverPoint] = useState<THREE.Vector3 | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent) => {
      const canvas = event.target as HTMLCanvasElement;
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
      const intersects = raycaster.intersectObjects(scene.children, true);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        const normal = intersects[0].face?.normal || new THREE.Vector3(0, 1, 0);
        onMarkProng(point, normal);
      }
    };

    const handleMove = (event: MouseEvent) => {
      const canvas = event.target as HTMLCanvasElement;
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
      const intersects = raycaster.intersectObjects(scene.children, true);

      if (intersects.length > 0) {
        setHoverPoint(intersects[0].point);
      } else {
        setHoverPoint(null);
      }
    };

    const canvas = document.querySelector('canvas');
    if (canvas) {
      canvas.addEventListener('click', handleClick);
      canvas.addEventListener('mousemove', handleMove);

      return () => {
        canvas.removeEventListener('click', handleClick);
        canvas.removeEventListener('mousemove', handleMove);
      };
    }
  }, [enabled, raycaster, camera, scene, onMarkProng]);

  if (!enabled || !hoverPoint) return null;

  return (
    <mesh position={hoverPoint}>
      <sphereGeometry args={[0.6, 16, 16]} />
      <meshBasicMaterial color="#FF6B6B" transparent opacity={0.7} />
    </mesh>
  );
}

export default function ProngMarkerPlacer({
  stlUrl,
  stlFileId,
  stoneRequirements,
  onClose,
  onSave
}: ProngMarkerPlacerProps) {
  const [prongs, setProngs] = useState<Prong[]>([]);
  const [stones, setStones] = useState<Stone[]>([]);
  const [markingMode, setMarkingMode] = useState(false);
  const [selectedProngId, setSelectedProngId] = useState<string | null>(null);
  const [selectedStoneId, setSelectedStoneId] = useState<string | null>(null);
  const [currentStoneType, setCurrentStoneType] = useState<any>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    if (stoneRequirements.length > 0) {
      setCurrentStoneType(stoneRequirements[0]);
    }
  }, [stoneRequirements]);

  function markProng(position: THREE.Vector3, normal: THREE.Vector3) {
    const newProng: Prong = {
      id: `prong-${Date.now()}-${Math.random()}`,
      position: { x: position.x, y: position.y, z: position.z },
      normal: { x: normal.x, y: normal.y, z: normal.z }
    };
    setProngs([...prongs, newProng]);
  }

  function deleteProng(id: string) {
    setProngs(prongs.filter(p => p.id !== id));
    if (selectedProngId === id) setSelectedProngId(null);
  }

  function clearAllProngs() {
    if (confirm('Clear all marked prongs?')) {
      setProngs([]);
      setSelectedProngId(null);
    }
  }

  function autoPlaceGems() {
    if (!currentStoneType) {
      alert('Please select a stone type first');
      return;
    }

    if (prongs.length === 0) {
      alert('Please mark prongs first by clicking on the 3D model');
      return;
    }

    const sizeInMM = getSizeInMM(currentStoneType.size || '1.5mm');

    const newStones: Stone[] = prongs.map(prong => ({
      id: `stone-${prong.id}`,
      position: prong.position,
      size: sizeInMM * 0.5,
      color: getColorForStoneType(currentStoneType.stone_type),
      shape: currentStoneType.shape || 'ROUND',
      type: currentStoneType.stone_type,
      visible: true
    }));

    setStones(newStones);
    alert(`Placed ${newStones.length} ${currentStoneType.shape} ${currentStoneType.stone_type} stones!`);
  }

  function deleteStone(id: string) {
    setStones(stones.filter(s => s.id !== id));
    if (selectedStoneId === id) setSelectedStoneId(null);
  }

  function clearAllStones() {
    if (confirm('Clear all placed stones?')) {
      setStones([]);
      setSelectedStoneId(null);
    }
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

  async function saveStonePositions() {
    try {
      const { error } = await supabase
        .from('stl_files')
        .update({
          stone_groups: stones.map(s => ({
            type: s.type,
            stoneType: s.type,
            shape: s.shape,
            count: 1,
            estimatedSize: `${s.size * 2}mm`,
            position: 'Prong Marked',
            confidence: 1.0,
            color: s.color,
            stones: [{ position: s.position, size: s.size, color: s.color, shape: s.shape }]
          }))
        })
        .eq('id', stlFileId);

      if (error) throw error;
      onSave(stones);
      alert('Stone positions saved successfully!');
      onClose();
    } catch (error) {
      console.error('Error saving stones:', error);
      alert('Failed to save stone positions');
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-6">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col border border-slate-700">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Target className="w-7 h-7 text-red-400" />
              Prong Marker System
            </h2>
            <p className="text-slate-400 text-sm mt-1">Mark prongs, then auto-place gems with correct shapes</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-700 rounded-lg"
          >
            <span className="text-2xl">×</span>
          </button>
        </div>

        <div className="flex-1 flex gap-6 p-6 overflow-hidden">
          <div className="flex-1 relative bg-black rounded-xl overflow-hidden border border-slate-700">
            <Canvas
              dpr={[1, 2]}
              gl={{ preserveDrawingBuffer: true, antialias: true }}
            >
              <color attach="background" args={['#0a0a0a']} />
              <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
              <ambientLight intensity={0.6} />
              <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow />
              <directionalLight position={[-10, -10, -5]} intensity={0.6} />
              <pointLight position={[0, 15, 0]} intensity={0.8} />

              <Model3D url={stlUrl} onGeometryLoad={setGeometry} />

              {prongs.map(prong => (
                <ProngMarker
                  key={prong.id}
                  prong={prong}
                  onClick={() => setSelectedProngId(prong.id)}
                  isActive={prong.id === selectedProngId}
                />
              ))}

              {stones.map(stone => (
                <GemStone
                  key={stone.id}
                  stone={stone}
                  onClick={() => setSelectedStoneId(stone.id)}
                  isSelected={stone.id === selectedStoneId}
                  onDelete={() => deleteStone(stone.id)}
                />
              ))}

              <ClickToMarkProng
                enabled={markingMode}
                onMarkProng={markProng}
              />

              <OrbitControls enablePan enableZoom enableRotate />
            </Canvas>

            {markingMode && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white px-6 py-3 rounded-full shadow-lg font-bold flex items-center gap-2 animate-pulse">
                <Target className="w-5 h-5" />
                Click on prongs to mark them
              </div>
            )}
          </div>

          <div className="w-96 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Step 1: Stone Type
              </h3>
              <select
                value={currentStoneType?.id || ''}
                onChange={(e) => {
                  const req = stoneRequirements.find(r => r.id === e.target.value);
                  setCurrentStoneType(req);
                }}
                className="w-full px-4 py-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:ring-2 focus:ring-blue-500"
              >
                {stoneRequirements.map(req => (
                  <option key={req.id} value={req.id}>
                    {req.stone_type} - {req.shape} ({req.quantity} needed)
                  </option>
                ))}
              </select>

              {currentStoneType && (
                <div className="mt-3 text-sm text-slate-300 bg-slate-700/50 rounded-lg p-3">
                  <p><span className="text-slate-400">Size:</span> {currentStoneType.size}</p>
                  <p><span className="text-slate-400">Shape:</span> {currentStoneType.shape}</p>
                </div>
              )}
            </div>

            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <Target className="w-5 h-5 text-red-400" />
                Step 2: Mark Prongs ({prongs.length})
              </h3>

              <div className="space-y-2">
                <button
                  onClick={() => setMarkingMode(!markingMode)}
                  className={`w-full px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${
                    markingMode
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {markingMode ? (
                    <>
                      <Target className="w-5 h-5" />
                      Stop Marking
                    </>
                  ) : (
                    <>
                      <MapPin className="w-5 h-5" />
                      Start Marking Prongs
                    </>
                  )}
                </button>

                {prongs.length > 0 && (
                  <button
                    onClick={clearAllProngs}
                    className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Clear All Prongs
                  </button>
                )}
              </div>

              {selectedProngId && (
                <div className="mt-3 p-3 bg-red-900/30 rounded-lg border border-red-700">
                  <p className="text-red-300 text-sm mb-2">Selected Prong</p>
                  <button
                    onClick={() => deleteProng(selectedProngId)}
                    className="w-full px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete This Prong
                  </button>
                </div>
              )}
            </div>

            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-purple-400" />
                Step 3: Place Gems ({stones.length})
              </h3>

              <button
                onClick={autoPlaceGems}
                disabled={prongs.length === 0 || !currentStoneType}
                className="w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white rounded-lg font-semibold flex items-center justify-center gap-2"
              >
                <Wand2 className="w-5 h-5" />
                Auto-Place Gems at Prongs
              </button>

              {stones.length > 0 && (
                <button
                  onClick={clearAllStones}
                  className="w-full px-4 py-2 mt-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Clear All Stones
                </button>
              )}

              {prongs.length > 0 && stones.length === 0 && (
                <div className="mt-3 text-sm text-green-400 bg-green-900/30 rounded-lg p-2 text-center">
                  {prongs.length} prongs marked - ready to place gems
                </div>
              )}

              {stones.length > 0 && (
                <div className="mt-3 text-sm text-blue-400 bg-blue-900/30 rounded-lg p-2 text-center">
                  {stones.length} gems placed successfully
                </div>
              )}
            </div>

            <button
              onClick={saveStonePositions}
              disabled={stones.length === 0}
              className="w-full px-6 py-4 bg-green-600 hover:bg-green-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all"
            >
              <Save className="w-6 h-6" />
              Save {stones.length} Stone Positions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
