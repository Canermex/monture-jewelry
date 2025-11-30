import { Suspense, useRef, useEffect, useState } from 'react';
import { Canvas, useFrame, ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Loader, Plus, Trash2, Save, Download, Upload, MousePointer2 } from 'lucide-react';

interface StoneMarker {
  id: string;
  position: THREE.Vector3;
  normal: THREE.Vector3;
  shape: 'ROUND' | 'PEAR' | 'PRINCESS' | 'EMERALD' | 'OVAL' | 'MARQUISE';
  size: number;
  color: string;
  groupName: string;
}

interface ManualStonePlacerProps {
  stlUrl: string;
  metalColor?: string;
  existingStones?: StoneMarker[];
  onStonesChange?: (stones: StoneMarker[]) => void;
  onSave?: (stones: StoneMarker[]) => void;
}

interface StoneProps {
  marker: StoneMarker;
  isSelected: boolean;
  onClick: () => void;
  onPositionChange?: (newPosition: THREE.Vector3) => void;
}

function Stone({ marker, isSelected, onClick }: StoneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (meshRef.current) {
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), marker.normal.clone().normalize());
      meshRef.current.quaternion.copy(quaternion);
    }
  }, [marker.normal]);

  useFrame((state) => {
    if (meshRef.current && isSelected) {
      meshRef.current.position.y = marker.position.y + Math.sin(state.clock.elapsedTime * 3) * 0.3;
    } else if (meshRef.current) {
      meshRef.current.position.copy(marker.position);
    }
  });

  const getGeometry = () => {
    switch (marker.shape) {
      case 'PEAR':
        return <sphereGeometry args={[marker.size * 0.8, 16, 16]} />;
      case 'PRINCESS':
      case 'EMERALD':
        return <boxGeometry args={[marker.size, marker.size * 0.7, marker.size]} />;
      case 'OVAL':
        return <sphereGeometry args={[marker.size * 0.9, 16, 16]} />;
      case 'MARQUISE':
        return <sphereGeometry args={[marker.size * 0.7, 16, 16]} />;
      case 'ROUND':
      default:
        return <sphereGeometry args={[marker.size, 16, 16]} />;
    }
  };

  return (
    <mesh
      ref={meshRef}
      position={marker.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      scale={isSelected ? 1.4 : hovered ? 1.2 : 1}
    >
      {getGeometry()}
      <meshPhysicalMaterial
        color={marker.color}
        transparent
        opacity={0.85}
        metalness={0.1}
        roughness={0.1}
        clearcoat={1}
        transmission={0.9}
        thickness={0.5}
        emissive={isSelected ? marker.color : undefined}
        emissiveIntensity={isSelected ? 0.4 : 0}
      />
    </mesh>
  );
}

interface StlModelProps {
  url: string;
  metalColor: string;
  onGeometryLoaded?: (geometry: THREE.BufferGeometry, mesh: THREE.Mesh) => void;
  onClick?: (point: THREE.Vector3, normal: THREE.Vector3) => void;
  placementMode: boolean;
}

function StlModel({ url, metalColor, onGeometryLoaded, onClick, placementMode }: StlModelProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    const loader = new STLLoader();
    const cleanUrl = url.replace(/\.part\d+$/, '');

    loader.load(cleanUrl, (loadedGeometry) => {
      loadedGeometry.computeVertexNormals();
      loadedGeometry.center();
      setGeometry(loadedGeometry);
    });
  }, [url]);

  useEffect(() => {
    if (meshRef.current && geometry && onGeometryLoaded) {
      const box = new THREE.Box3().setFromObject(meshRef.current);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 50 / maxDim;
      meshRef.current.scale.setScalar(scale);
      onGeometryLoaded(geometry, meshRef.current);
    }
  }, [geometry, onGeometryLoaded]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!placementMode || !onClick) return;

    event.stopPropagation();
    const point = event.point.clone();
    const normal = event.face?.normal
      ? event.face.normal.clone().transformDirection(event.object.matrixWorld)
      : new THREE.Vector3(0, 1, 0);

    onClick(point, normal);
  };

  if (!geometry) return null;

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      onClick={handleClick}
      onPointerOver={() => {
        if (placementMode) {
          document.body.style.cursor = 'crosshair';
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <meshStandardMaterial
        color={metalColor}
        metalness={0.9}
        roughness={0.1}
        envMapIntensity={1.5}
      />
    </mesh>
  );
}

const STONE_SHAPES = [
  { value: 'ROUND', label: 'Round' },
  { value: 'PEAR', label: 'Pear' },
  { value: 'PRINCESS', label: 'Princess' },
  { value: 'EMERALD', label: 'Emerald' },
  { value: 'OVAL', label: 'Oval' },
  { value: 'MARQUISE', label: 'Marquise' },
] as const;

const STONE_COLORS = [
  { name: 'Diamond', value: '#FFFFFF' },
  { name: 'Ruby', value: '#E0115F' },
  { name: 'Sapphire', value: '#0F52BA' },
  { name: 'Emerald', value: '#50C878' },
  { name: 'Amethyst', value: '#9966CC' },
  { name: 'Topaz', value: '#FFD700' },
  { name: 'Aquamarine', value: '#7FFFD4' },
];

function ManualStonePlacer({
  stlUrl,
  metalColor = '#FFD700',
  existingStones = [],
  onStonesChange,
  onSave
}: ManualStonePlacerProps) {
  const [stones, setStones] = useState<StoneMarker[]>(existingStones);
  const [selectedStoneId, setSelectedStoneId] = useState<string | null>(null);
  const [placementMode, setPlacementMode] = useState(false);
  const [currentShape, setCurrentShape] = useState<StoneMarker['shape']>('ROUND');
  const [currentSize, setCurrentSize] = useState(0.8);
  const [currentColor, setCurrentColor] = useState(STONE_COLORS[0].value);
  const [currentGroup, setCurrentGroup] = useState('Group 1');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    onStonesChange?.(stones);
  }, [stones, onStonesChange]);

  const handleModelClick = (point: THREE.Vector3, normal: THREE.Vector3) => {
    if (!placementMode) return;

    const newStone: StoneMarker = {
      id: `stone_${Date.now()}_${Math.random()}`,
      position: point.clone(),
      normal: normal.clone(),
      shape: currentShape,
      size: currentSize,
      color: currentColor,
      groupName: currentGroup,
    };

    setStones(prev => [...prev, newStone]);
    setSelectedStoneId(newStone.id);
  };

  const handleStoneClick = (stoneId: string) => {
    setSelectedStoneId(stoneId === selectedStoneId ? null : stoneId);
  };

  const handleDeleteSelected = () => {
    if (!selectedStoneId) return;
    setStones(prev => prev.filter(s => s.id !== selectedStoneId));
    setSelectedStoneId(null);
  };

  const handleDeleteAll = () => {
    if (confirm('Delete all stones? This cannot be undone.')) {
      setStones([]);
      setSelectedStoneId(null);
    }
  };

  const handleSave = () => {
    onSave?.(stones);
  };

  const handleExport = () => {
    const data = JSON.stringify(stones, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stone-mapping-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        if (Array.isArray(imported)) {
          const convertedStones = imported.map(s => ({
            ...s,
            position: new THREE.Vector3(s.position.x, s.position.y, s.position.z),
            normal: new THREE.Vector3(s.normal.x, s.normal.y, s.normal.z),
          }));
          setStones(convertedStones);
        }
      } catch (error) {
        alert('Failed to import stones. Invalid file format.');
      }
    };
    reader.readAsText(file);
  };

  const selectedStone = stones.find(s => s.id === selectedStoneId);

  return (
    <div className="w-full h-full flex gap-4">
      {/* 3D Viewer */}
      <div className="flex-1 relative bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border-2 border-slate-200">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10 rounded-xl">
            <div className="text-center">
              <Loader className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-slate-700 font-medium">Loading 3D Model...</p>
            </div>
          </div>
        )}

        <div className="absolute top-4 left-4 z-10 flex flex-col gap-3">
          <div className="bg-gradient-to-r from-blue-600 to-teal-600 text-white rounded-lg px-5 py-3 shadow-xl border-2 border-white">
            <p className="font-bold text-lg">
              💎 {stones.length} stones placed
            </p>
          </div>

          {placementMode && (
            <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg px-5 py-3 shadow-xl animate-pulse border-2 border-white">
              <p className="font-bold flex items-center gap-2">
                <span className="w-2 h-2 bg-white rounded-full animate-ping"></span>
                Click on model to place
              </p>
            </div>
          )}

          {!placementMode && stones.length === 0 && (
            <div className="bg-amber-500 text-white rounded-lg px-5 py-3 shadow-xl max-w-xs border-2 border-white">
              <p className="font-semibold text-sm">
                👉 Click "Enable Placement Mode" to start
              </p>
            </div>
          )}
        </div>

        <Canvas shadows onCreated={() => setIsLoading(false)}>
          <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 10, 5]} intensity={1.2} />
          <directionalLight position={[-10, -10, -5]} intensity={0.6} />
          <pointLight position={[0, 15, 0]} intensity={1} />

          <Suspense fallback={null}>
            <StlModel
              url={stlUrl}
              metalColor={metalColor}
              onClick={handleModelClick}
              placementMode={placementMode}
            />

            {stones.map((stone) => (
              <Stone
                key={stone.id}
                marker={stone}
                isSelected={stone.id === selectedStoneId}
                onClick={() => handleStoneClick(stone.id)}
              />
            ))}

            <Environment preset="studio" />
          </Suspense>

          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={30}
            maxDistance={200}
          />
        </Canvas>
      </div>

      {/* Control Panel */}
      <div className="w-96 space-y-4 overflow-y-auto pr-2">
        {/* Placement Controls */}
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl p-6 border-2 border-slate-300 shadow-lg">
          <h3 className="font-bold text-slate-900 mb-4 text-xl flex items-center gap-2">
            <MousePointer2 className="w-6 h-6 text-green-600" />
            Placement Controls
          </h3>

          <button
            onClick={() => setPlacementMode(!placementMode)}
            className={`w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-bold text-lg transition-all mb-4 shadow-md hover:shadow-xl ${
              placementMode
                ? 'bg-gradient-to-r from-green-600 to-teal-600 text-white hover:from-green-700 hover:to-teal-700 ring-4 ring-green-200'
                : 'bg-gradient-to-r from-slate-600 to-slate-700 text-white hover:from-slate-700 hover:to-slate-800'
            }`}
          >
            {placementMode ? (
              <>
                <span className="w-3 h-3 bg-white rounded-full animate-ping"></span>
                Placement ON - Click Model
              </>
            ) : (
              <>
                <Plus className="w-6 h-6" />
                Enable Placement Mode
              </>
            )}
          </button>

          {placementMode && (
            <div className="space-y-4 bg-blue-50 p-4 rounded-lg mb-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Stone Shape
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STONE_SHAPES.map((shape) => (
                    <button
                      key={shape.value}
                      onClick={() => setCurrentShape(shape.value)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        currentShape === shape.value
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-slate-700 hover:bg-blue-100'
                      }`}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Stone Size: {currentSize.toFixed(1)}mm
                </label>
                <input
                  type="range"
                  min="0.3"
                  max="3"
                  step="0.1"
                  value={currentSize}
                  onChange={(e) => setCurrentSize(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Stone Color
                </label>
                <div className="grid grid-cols-7 gap-2">
                  {STONE_COLORS.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setCurrentColor(color.value)}
                      title={color.name}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        currentColor === color.value
                          ? 'border-blue-600 scale-110'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: color.value }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Group Name
                </label>
                <input
                  type="text"
                  value={currentGroup}
                  onChange={(e) => setCurrentGroup(e.target.value)}
                  className="w-full px-3 py-2 border-2 border-slate-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  placeholder="e.g., Center Stone, Halo, etc."
                />
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleDeleteSelected}
              disabled={!selectedStoneId}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              <Trash2 className="w-4 h-4" />
              Delete Selected
            </button>
            <button
              onClick={handleDeleteAll}
              disabled={stones.length === 0}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          </div>
        </div>

        {/* Selected Stone Info */}
        {selectedStone && (
          <div className="bg-purple-50 rounded-xl p-5 border-2 border-purple-200">
            <h3 className="font-bold text-slate-900 mb-3">Selected Stone</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Group:</span>
                <span className="font-semibold">{selectedStone.groupName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Shape:</span>
                <span className="font-semibold">{selectedStone.shape}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Size:</span>
                <span className="font-semibold">{selectedStone.size.toFixed(1)}mm</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Color:</span>
                <div
                  className="w-6 h-6 rounded-full border-2 border-slate-300"
                  style={{ backgroundColor: selectedStone.color }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="bg-white rounded-xl p-5 border-2 border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-900 mb-3">Actions</h3>

          <button
            onClick={handleSave}
            disabled={stones.length === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          >
            <Save className="w-5 h-5" />
            Save Stone Mapping
          </button>

          <button
            onClick={handleExport}
            disabled={stones.length === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          >
            <Download className="w-5 h-5" />
            Export as JSON
          </button>

          <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-600 text-white rounded-lg hover:bg-slate-700 cursor-pointer font-semibold">
            <Upload className="w-5 h-5" />
            Import from JSON
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>

        {/* Stone List */}
        {stones.length > 0 && (
          <div className="bg-white rounded-xl p-5 border-2 border-slate-200">
            <h3 className="font-bold text-slate-900 mb-3">Placed Stones ({stones.length})</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {stones.map((stone, index) => (
                <div
                  key={stone.id}
                  onClick={() => setSelectedStoneId(stone.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-all ${
                    stone.id === selectedStoneId
                      ? 'bg-purple-100 border-2 border-purple-500'
                      : 'bg-slate-50 border-2 border-slate-200 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: stone.color }}
                      />
                      <span className="text-sm font-medium">
                        {stone.groupName} #{index + 1}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">{stone.shape}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManualStonePlacer;
