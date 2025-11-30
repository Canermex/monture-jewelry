import { Suspense, useRef, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Loader } from 'lucide-react';

interface StonePosition {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  size: number;
  shape: 'ROUND' | 'PEAR' | 'PRINCESS' | 'EMERALD' | 'OVAL' | 'MARQUISE';
  groupIndex: number;
  stoneIndex: number;
  color: string;
}

interface StlViewerWithStonesProps {
  stlUrl: string;
  metalColor?: string;
  stoneGroups?: Array<{
    type: string;
    stoneType: string;
    shape: string;
    count: number;
    estimatedSize: string;
    position: string;
    color?: string;
  }>;
  selectedStoneGroup?: number | null;
  onStoneClick?: (groupIndex: number, stoneIndex: number) => void;
  onError?: (error: string) => void;
}

interface StoneProps {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  size: number;
  shape: string;
  color: string;
  isSelected: boolean;
  onClick: () => void;
}

function Stone({ position, normal, size, shape, color, isSelected, onClick }: StoneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (meshRef.current) {
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal.clone().normalize());
      meshRef.current.quaternion.copy(quaternion);
    }
  }, [normal]);


  const getGeometry = () => {
    switch (shape.toUpperCase()) {
      case 'PEAR':
        return <sphereGeometry args={[size * 0.8, 16, 16]} />;
      case 'PRINCESS':
      case 'EMERALD':
        return <boxGeometry args={[size, size * 0.7, size]} />;
      case 'OVAL':
        return <sphereGeometry args={[size * 0.9, 16, 16]} />;
      case 'MARQUISE':
        return <sphereGeometry args={[size * 0.7, 16, 16]} />;
      case 'ROUND':
      default:
        return <sphereGeometry args={[size, 16, 16]} />;
    }
  };

  return (
    <mesh
      ref={meshRef}
      position={position}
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
      scale={isSelected ? 1.3 : hovered ? 1.15 : 1}
    >
      {getGeometry()}
      <meshPhysicalMaterial
        color={color}
        transparent
        opacity={0.9}
        metalness={0.1}
        roughness={0.1}
        clearcoat={1}
        clearcoatRoughness={0.1}
        transmission={0.9}
        thickness={0.5}
        envMapIntensity={2}
        emissive={isSelected ? color : undefined}
        emissiveIntensity={isSelected ? 0.3 : 0}
      />
    </mesh>
  );
}

interface StlModelProps {
  url: string;
  metalColor: string;
  onGeometryLoaded?: (geometry: THREE.BufferGeometry) => void;
  onError?: (error: string) => void;
}

function StlModel({ url, metalColor, onGeometryLoaded, onError }: StlModelProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loader = new STLLoader();
    setIsLoading(true);

    const cleanUrl = url.replace(/\.part\d+$/, '');

    loader.load(
      cleanUrl,
      (loadedGeometry) => {
        loadedGeometry.computeVertexNormals();
        setGeometry(loadedGeometry);
        setIsLoading(false);
        onGeometryLoaded?.(loadedGeometry);
      },
      undefined,
      (error) => {
        console.error('STL loading error:', error);
        const errorMsg = 'Failed to load 3D model';
        setIsLoading(false);
        onError?.(errorMsg);
      }
    );
  }, [url, onError, onGeometryLoaded]);

  useEffect(() => {
    if (meshRef.current && geometry) {
      try {
        geometry.center();
        const box = new THREE.Box3().setFromObject(meshRef.current);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 50 / maxDim;
        meshRef.current.scale.setScalar(scale);
      } catch (error) {
        console.error('Error processing geometry:', error);
      }
    }
  }, [geometry]);


  if (isLoading || !geometry) {
    return null;
  }

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial
        color={metalColor}
        metalness={0.9}
        roughness={0.1}
        envMapIntensity={1.5}
      />
    </mesh>
  );
}

function StlViewerWithStones({
  stlUrl,
  metalColor = '#FFD700',
  stoneGroups = [],
  selectedStoneGroup = null,
  onStoneClick,
  onError
}: StlViewerWithStonesProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [stonePositions, setStonePositions] = useState<StonePosition[]>([]);
  const [selectedStone, setSelectedStone] = useState<{ groupIndex: number; stoneIndex: number } | null>(null);

  const handleError = (errorMsg: string) => {
    setError(errorMsg);
    setIsLoading(false);
    onError?.(errorMsg);
  };

  const detectStonePositionsFromGeometry = (geometry: THREE.BufferGeometry) => {
    // Disabled automatic positioning - use manual placement mode instead
    // This prevents NaN errors and blinking issues
    setStonePositions([]);
  };

  const parseSizeFromString = (sizeStr: string): number => {
    if (!sizeStr) return 0.5;
    const match = sizeStr.match(/[\d.]+/);
    if (match) {
      const value = parseFloat(match[0]);
      return Math.max(0.3, Math.min(2, value * 0.5)); // Scale to reasonable size
    }
    return 0.5;
  };

  const getColorForStoneType = (stoneType: string): string => {
    const colors: Record<string, string> = {
      'DIAMOND': '#FFFFFF',
      'RUBY': '#E0115F',
      'SAPPHIRE': '#0F52BA',
      'EMERALD': '#50C878',
      'AMETHYST': '#9966CC',
      'TOPAZ': '#FFD700',
      'AQUAMARINE': '#7FFFD4'
    };
    return colors[stoneType.toUpperCase()] || '#FFFFFF';
  };

  const handleStoneClick = (groupIndex: number, stoneIndex: number) => {
    setSelectedStone({ groupIndex, stoneIndex });
    onStoneClick?.(groupIndex, stoneIndex);
  };

  useEffect(() => {
    if (stlUrl) {
      setIsLoading(true);
      setError(null);
    }
  }, [stlUrl]);

  // Update stone colors when groups change
  useEffect(() => {
    setStonePositions(prev =>
      prev.map(stone => ({
        ...stone,
        color: stoneGroups[stone.groupIndex]?.color ||
               getColorForStoneType(stoneGroups[stone.groupIndex]?.stoneType || 'DIAMOND')
      }))
    );
  }, [stoneGroups]);

  if (!stlUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-lg border-2 border-dashed border-slate-300">
        <div className="text-center p-6">
          <p className="text-slate-500 font-medium mb-2">No 3D model file provided</p>
          <p className="text-slate-400 text-sm">Please upload an STL file and use manual placement mode</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg border-2 border-red-200">
        <div className="text-center p-6">
          <p className="text-red-600 font-semibold mb-2">Failed to load 3D model</p>
          <p className="text-red-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10 rounded-lg">
          <div className="text-center">
            <Loader className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-3" />
            <p className="text-slate-700 font-medium">Loading 3D Model...</p>
            <p className="text-slate-500 text-sm mt-1">Analyzing stone positions...</p>
          </div>
        </div>
      )}

      {stonePositions.length > 0 && (
        <div className="absolute top-4 left-4 bg-white bg-opacity-90 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 shadow-lg z-20">
          {stonePositions.length} stones placed
        </div>
      )}

      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance'
        }}
        onCreated={() => setIsLoading(false)}
      >
        <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow />
        <directionalLight position={[-10, -10, -5]} intensity={0.6} />
        <pointLight position={[0, 15, 0]} intensity={1} />
        <spotLight position={[0, 20, 0]} intensity={0.8} angle={0.3} penumbra={0.5} castShadow />

        <Suspense fallback={null}>
          <StlModel
            url={stlUrl}
            metalColor={metalColor}
            onGeometryLoaded={detectStonePositionsFromGeometry}
            onError={handleError}
          />

          {stonePositions.map((stone, index) => (
            <Stone
              key={`${stone.groupIndex}-${stone.stoneIndex}`}
              position={stone.position}
              normal={stone.normal}
              size={stone.size}
              shape={stone.shape}
              color={stone.color}
              isSelected={
                selectedStone?.groupIndex === stone.groupIndex &&
                selectedStone?.stoneIndex === stone.stoneIndex ||
                selectedStoneGroup === stone.groupIndex
              }
              onClick={() => handleStoneClick(stone.groupIndex, stone.stoneIndex)}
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
  );
}

export default StlViewerWithStones;
