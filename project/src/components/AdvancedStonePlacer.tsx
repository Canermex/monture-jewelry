import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Html } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { MapPin, Plus, Trash2, Save, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createGemGeometry, getGemCut, getSizeInMM } from '../lib/gemCatalog';

interface Stone {
  id: string;
  position: { x: number; y: number; z: number };
  size: number;
  color: string;
  shape: string;
  type: string;
  visible: boolean;
}

interface AdvancedStonePlacerProps {
  stlUrl: string;
  stlFileId: string;
  stoneRequirements: any[];
  onClose: () => void;
  onSave: (stones: Stone[]) => void;
}

function StoneGeometry({ shape, size }: { shape: string; size: number }) {
  const gemCut = getGemCut(shape);
  if (gemCut) {
    const geometry = createGemGeometry(gemCut, size);
    return <primitive object={geometry} attach="geometry" />;
  }
  return <sphereGeometry args={[size, 32, 32]} />;
}

function StoneMarker({ stone, onClick, isSelected, onDelete }: { stone: Stone; onClick: () => void; isSelected: boolean; onDelete: () => void }) {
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
        <>
          <Html>
            <div className="flex flex-col gap-1">
              <div className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-bold shadow-lg pointer-events-none">
                {stone.type} - {stone.shape} - {stone.size.toFixed(2)}mm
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
        </>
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

function ClickToPlace({ onPlaceStone, enabled }: { onPlaceStone: (pos: THREE.Vector3) => void; enabled: boolean }) {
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
        onPlaceStone(point);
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
      canvas.style.cursor = 'crosshair';

      return () => {
        canvas.removeEventListener('click', handleClick);
        canvas.removeEventListener('mousemove', handleMove);
        canvas.style.cursor = 'default';
      };
    }
  }, [enabled, raycaster, camera, scene, onPlaceStone]);

  if (!enabled || !hoverPoint) return null;

  return (
    <mesh position={hoverPoint}>
      <sphereGeometry args={[0.5, 16, 16]} />
      <meshBasicMaterial color="#00FF00" transparent opacity={0.5} />
    </mesh>
  );
}

export default function AdvancedStonePlacer({
  stlUrl,
  stlFileId,
  stoneRequirements,
  onClose,
  onSave
}: AdvancedStonePlacerProps) {
  console.log('AdvancedStonePlacer rendered!', { stlUrl, stlFileId, stoneRequirements });

  const [stones, setStones] = useState<Stone[]>([]);
  const [selectedStoneId, setSelectedStoneId] = useState<string | null>(null);
  const [placementMode, setPlacementMode] = useState(false);
  const [currentStoneType, setCurrentStoneType] = useState<any>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    console.log('Setting current stone type:', stoneRequirements);
    if (stoneRequirements.length > 0) {
      setCurrentStoneType(stoneRequirements[0]);
    }
  }, [stoneRequirements]);

  function placeStone(position: THREE.Vector3) {
    if (!currentStoneType) return;

    const sizeInMM = getSizeInMM(currentStoneType.size || '1.5mm');

    const newStone: Stone = {
      id: `stone-${Date.now()}-${Math.random()}`,
      position: { x: position.x, y: position.y, z: position.z },
      size: sizeInMM * 0.5,
      color: getColorForStoneType(currentStoneType.stone_type),
      shape: currentStoneType.shape || 'ROUND',
      type: currentStoneType.stone_type,
      visible: true
    };

    setStones([...stones, newStone]);
  }

  function deleteStone(id: string) {
    setStones(stones.filter(s => s.id !== id));
    if (selectedStoneId === id) setSelectedStoneId(null);
  }

  function toggleStoneVisibility(id: string) {
    setStones(stones.map(s => s.id === id ? { ...s, visible: !s.visible } : s));
  }

  function parseSizeToMM(sizeStr: string | null): number {
    if (!sizeStr) return 1.5;
    if (sizeStr.toLowerCase().includes('micro') || sizeStr.toLowerCase().includes('pave')) return 0.8;
    const match = sizeStr.match(/(\d+\.?\d*)/);
    return match ? parseFloat(match[1]) : 1.5;
  }

  function getColorForStoneType(stoneType: string): string {
    const colors: Record<string, string> = {
      'DIAMOND': '#E8F4F8', 'EMERALD': '#50C878', 'RUBY': '#E0115F',
      'SAPPHIRE': '#0F52BA', 'AMETHYST': '#9966CC', 'TOPAZ': '#FFD700'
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
            position: 'Manual',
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

  const selectedStone = stones.find(s => s.id === selectedStoneId);
  const placedForCurrentType = stones.filter(s => s.type === currentStoneType?.stone_type).length;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-6">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col border border-slate-700">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <MapPin className="w-7 h-7 text-blue-400" />
              Advanced Stone Placement
            </h2>
            <p className="text-slate-400 text-sm mt-1">Click on the 3D model to place stones with accurate gem cuts</p>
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

              {stones.map(stone => (
                <StoneMarker
                  key={stone.id}
                  stone={stone}
                  onClick={() => setSelectedStoneId(stone.id)}
                  isSelected={stone.id === selectedStoneId}
                  onDelete={() => deleteStone(stone.id)}
                />
              ))}

              <ClickToPlace
                enabled={placementMode}
                onPlaceStone={placeStone}
              />

              <OrbitControls enablePan enableZoom enableRotate />
            </Canvas>

            {placementMode && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg font-bold flex items-center gap-2 animate-pulse">
                <MapPin className="w-5 h-5" />
                Click on model to place {currentStoneType?.stone_type}
              </div>
            )}
          </div>

          <div className="w-96 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Stone Type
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
                  <p><span className="text-slate-400">Placed:</span> <span className="text-blue-400 font-bold">{placedForCurrentType}</span> / {currentStoneType.quantity}</p>
                  <p><span className="text-slate-400">Size:</span> {currentStoneType.size}</p>
                </div>
              )}

              <div className="mt-4 space-y-2">
                <button
                  onClick={() => setPlacementMode(!placementMode)}
                  className={`w-full px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${
                    placementMode
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {placementMode ? (
                    <>
                      <MapPin className="w-5 h-5" />
                      Cancel Placement
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      Place Manually
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 p-4 bg-slate-700/50 rounded-lg border border-slate-600">
                <h4 className="text-white font-semibold text-sm mb-2">Instructions</h4>
                <ul className="text-slate-300 text-xs space-y-1">
                  <li>• Click "Place Manually" to activate click mode</li>
                  <li>• Click on the 3D model to place stones</li>
                  <li>• Accurate gem shapes are auto-applied</li>
                  <li>• Select placed stones to delete them</li>
                </ul>
              </div>
            </div>

            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 flex-1 overflow-hidden">
              <h3 className="text-white font-bold mb-3">Placed Stones ({stones.length})</h3>
              <div className="space-y-2 overflow-y-auto max-h-96">
                {stones.map(stone => (
                  <div
                    key={stone.id}
                    className={`p-3 rounded-lg cursor-pointer transition-all ${
                      selectedStoneId === stone.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                    }`}
                    onClick={() => setSelectedStoneId(stone.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border-2 border-white"
                          style={{ backgroundColor: stone.color }}
                        />
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">{stone.type}</span>
                          <span className="text-xs opacity-75">{stone.shape} - {stone.size.toFixed(2)}mm</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStoneVisibility(stone.id);
                          }}
                          className="p-1 hover:bg-slate-800 rounded"
                        >
                          {stone.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteStone(stone.id);
                          }}
                          className="p-1 hover:bg-red-500 rounded text-red-400 hover:text-white"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs mt-1 opacity-75">
                      Position: ({stone.position.x.toFixed(1)}, {stone.position.y.toFixed(1)}, {stone.position.z.toFixed(1)})
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={saveStonePositions}
              disabled={stones.length === 0}
              className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-600 disabled:to-slate-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <Save className="w-5 h-5" />
              Save {stones.length} Stone Positions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
