import React, { useState, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Sparkles, Save, RotateCcw, Trash2 } from 'lucide-react';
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

interface EasyStonePlacerProps {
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

function GemStone({ stone, onClick, isSelected }: { stone: Stone; onClick: () => void; isSelected: boolean }) {
  if (!stone.visible) return null;

  return (
    <group position={[stone.position.x, stone.position.y, stone.position.z]}>
      <mesh onClick={onClick} castShadow>
        <StoneGeometry shape={stone.shape} size={stone.size} />
        <meshStandardMaterial
          color={isSelected ? '#FFD700' : stone.color}
          transparent
          opacity={0.9}
          metalness={0.3}
          roughness={0.2}
          emissive={isSelected ? '#FFD700' : stone.color}
          emissiveIntensity={isSelected ? 0.5 : 0.3}
        />
      </mesh>
      {isSelected && (
        <mesh>
          <ringGeometry args={[stone.size * 1.2, stone.size * 1.5, 32]} />
          <meshBasicMaterial color="#FFD700" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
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

function ClickToPlace({ onPlace, enabled, currentStone }: { onPlace: (pos: THREE.Vector3) => void; enabled: boolean; currentStone: any }) {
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
        onPlace(point);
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
  }, [enabled, raycaster, camera, scene, onPlace]);

  if (!enabled || !hoverPoint || !currentStone) return null;

  const sizeInMM = getSizeInMM(currentStone.size || '1.5mm');
  const previewSize = sizeInMM * 0.5;

  return (
    <group position={hoverPoint}>
      <mesh>
        <StoneGeometry shape={currentStone.shape || 'ROUND'} size={previewSize} />
        <meshStandardMaterial
          color={getColorForStoneType(currentStone.stone_type)}
          transparent
          opacity={0.5}
          emissive={getColorForStoneType(currentStone.stone_type)}
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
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

export default function EasyStonePlacer({
  stlUrl,
  stlFileId,
  stoneRequirements,
  onClose,
  onSave
}: EasyStonePlacerProps) {
  const [stones, setStones] = useState<Stone[]>([]);
  const [selectedStoneId, setSelectedStoneId] = useState<string | null>(null);
  const [currentStoneType, setCurrentStoneType] = useState<any>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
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

  function deleteSelected() {
    if (selectedStoneId) {
      deleteStone(selectedStoneId);
    }
  }

  function clearAll() {
    if (confirm(`Clear all ${stones.length} stones?`)) {
      setStones([]);
      setSelectedStoneId(null);
    }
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
            position: 'Easy Placer',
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

  const placedForCurrentType = stones.filter(s => s.type === currentStoneType?.stone_type).length;
  const neededForCurrentType = currentStoneType?.quantity || 0;
  const progress = Math.min((placedForCurrentType / neededForCurrentType) * 100, 100);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-6">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col border border-slate-700">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Sparkles className="w-7 h-7 text-emerald-400" />
              Easy Stone Placer
            </h2>
            <p className="text-slate-400 text-sm mt-1">Just click on the model - gems appear instantly with correct shapes!</p>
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
                <GemStone
                  key={stone.id}
                  stone={stone}
                  onClick={() => setSelectedStoneId(stone.id)}
                  isSelected={stone.id === selectedStoneId}
                />
              ))}

              <ClickToPlace
                enabled={true}
                onPlace={placeStone}
                currentStone={currentStoneType}
              />

              <OrbitControls enablePan enableZoom enableRotate />
            </Canvas>

            {currentStoneType && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-600 to-blue-600 text-white px-6 py-3 rounded-full shadow-lg font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 animate-pulse" />
                Click anywhere to place {currentStoneType.shape} {currentStoneType.stone_type}
              </div>
            )}
          </div>

          <div className="w-96 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                Active Stone
              </h3>
              <select
                value={currentStoneType?.id || ''}
                onChange={(e) => {
                  const req = stoneRequirements.find(r => r.id === e.target.value);
                  setCurrentStoneType(req);
                }}
                className="w-full px-4 py-3 bg-slate-700 text-white rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-emerald-500 font-semibold"
              >
                {stoneRequirements.map(req => (
                  <option key={req.id} value={req.id}>
                    {req.stone_type} - {req.shape} ({req.quantity} needed)
                  </option>
                ))}
              </select>

              {currentStoneType && (
                <div className="mt-4 space-y-3">
                  <div className="bg-slate-700/50 rounded-lg p-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-400">Progress</span>
                      <span className="text-white font-bold">{placedForCurrentType} / {neededForCurrentType}</span>
                    </div>
                    <div className="w-full bg-slate-600 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-blue-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-slate-700/50 rounded-lg p-3 text-sm">
                    <p className="text-slate-400">Size: <span className="text-white font-semibold">{currentStoneType.size}</span></p>
                    <p className="text-slate-400">Shape: <span className="text-white font-semibold">{currentStoneType.shape}</span></p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white font-bold">Placed Stones</h3>
                <span className="px-3 py-1 bg-emerald-600 text-white rounded-full text-sm font-bold">
                  {stones.length}
                </span>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {stones.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Click on model to place stones</p>
                  </div>
                ) : (
                  stones.map((stone, idx) => (
                    <div
                      key={stone.id}
                      onClick={() => setSelectedStoneId(stone.id)}
                      className={`p-3 rounded-lg cursor-pointer transition-all ${
                        selectedStoneId === stone.id
                          ? 'bg-emerald-600 ring-2 ring-emerald-400'
                          : 'bg-slate-700 hover:bg-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: stone.color }}
                          />
                          <span className="text-white font-semibold text-sm">
                            {stone.type} #{idx + 1}
                          </span>
                        </div>
                        <span className="text-xs text-slate-300">{stone.shape}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {selectedStoneId && (
                <button
                  onClick={deleteSelected}
                  className="w-full mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center justify-center gap-2 font-semibold"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Selected
                </button>
              )}

              {stones.length > 0 && (
                <button
                  onClick={clearAll}
                  className="w-full mt-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Clear All
                </button>
              )}
            </div>

            <button
              onClick={saveStonePositions}
              disabled={stones.length === 0}
              className="w-full px-6 py-4 bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 disabled:from-slate-700 disabled:to-slate-600 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all shadow-lg"
            >
              <Save className="w-6 h-6" />
              Save {stones.length} Stone{stones.length !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
