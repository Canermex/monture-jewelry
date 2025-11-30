import { Suspense, useRef, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, ContactShadows, Stage, MeshReflectorMaterial } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Loader } from 'lucide-react';

interface StonePosition {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  size: number;
  shape: 'ROUND' | 'PEAR' | 'PRINCESS' | 'EMERALD' | 'OVAL' | 'MARQUISE';
  color: string;
}

interface EnhancedStlViewerProps {
  stlUrl: string;
  metalColor?: string;
  metalType?: string;
  stoneGroups?: Array<{
    type: string;
    stoneType: string;
    shape: string;
    count: number;
    estimatedSize: string;
    position: string;
    color?: string;
  }>;
  stones?: StonePosition[];
  environmentPreset?: 'studio' | 'city' | 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment';
  onError?: (error: string) => void;
  onSnapshotReady?: (canvas: HTMLCanvasElement) => void;
}

interface DiamondStoneProps {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  size: number;
  shape: string;
  color: string;
}

function DiamondStone({ position, normal, size, shape, color }: DiamondStoneProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (meshRef.current) {
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal.clone().normalize());
      meshRef.current.quaternion.copy(quaternion);
    }
  }, [normal]);

  const getGeometry = () => {
    const segments = 32;
    switch (shape.toUpperCase()) {
      case 'PEAR':
        return <sphereGeometry args={[size * 0.8, segments, segments]} />;
      case 'PRINCESS':
      case 'EMERALD':
        return <boxGeometry args={[size, size * 0.7, size]} />;
      case 'OVAL':
        return <sphereGeometry args={[size * 0.9, segments, segments]} />;
      case 'MARQUISE':
        return <sphereGeometry args={[size * 0.7, segments, segments]} />;
      case 'ROUND':
      default:
        return <sphereGeometry args={[size, segments, segments]} />;
    }
  };

  return (
    <mesh ref={meshRef} position={position} castShadow receiveShadow>
      {getGeometry()}
      <meshPhysicalMaterial
        color={color}
        transparent
        opacity={0.95}
        metalness={0}
        roughness={0}
        clearcoat={1}
        clearcoatRoughness={0}
        transmission={0.98}
        thickness={1}
        ior={2.42}
        envMapIntensity={3}
        reflectivity={1}
        specularIntensity={1}
        specularColor="#ffffff"
      />
    </mesh>
  );
}

interface StlModelProps {
  url: string;
  metalColor: string;
  metalType: string;
  onGeometryLoaded?: (geometry: THREE.BufferGeometry) => void;
  onError?: (error: string) => void;
}

function StlModel({ url, metalColor, metalType, onGeometryLoaded, onError }: StlModelProps) {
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

  const getMetalProperties = () => {
    switch (metalType.toLowerCase()) {
      case 'white gold':
      case 'platinum':
        return { metalness: 1, roughness: 0.15, envMapIntensity: 2 };
      case 'yellow gold':
        return { metalness: 1, roughness: 0.2, envMapIntensity: 1.8 };
      case 'rose gold':
        return { metalness: 0.95, roughness: 0.18, envMapIntensity: 1.6 };
      case 'silver':
        return { metalness: 1, roughness: 0.1, envMapIntensity: 2.2 };
      default:
        return { metalness: 0.9, roughness: 0.15, envMapIntensity: 1.5 };
    }
  };

  const metalProps = getMetalProperties();

  return (
    <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
      <meshPhysicalMaterial
        color={metalColor}
        metalness={metalProps.metalness}
        roughness={metalProps.roughness}
        envMapIntensity={metalProps.envMapIntensity}
        clearcoat={0.5}
        clearcoatRoughness={0.2}
        reflectivity={1}
      />
    </mesh>
  );
}

function EnhancedStlViewer({
  stlUrl,
  metalColor = '#FFD700',
  metalType = 'Yellow Gold',
  stoneGroups = [],
  stones = [],
  environmentPreset = 'studio',
  onError,
  onSnapshotReady
}: EnhancedStlViewerProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleError = (errorMsg: string) => {
    setError(errorMsg);
    setIsLoading(false);
    onError?.(errorMsg);
  };

  useEffect(() => {
    if (canvasRef.current) {
      onSnapshotReady?.(canvasRef.current);
    }
  }, [onSnapshotReady]);

  if (!stlUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 rounded-lg border-2 border-dashed border-slate-700">
        <div className="text-center p-6">
          <p className="text-slate-400 font-medium mb-2">No 3D model file provided</p>
          <p className="text-slate-500 text-sm">Upload an STL file to visualize</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-red-950 rounded-lg border-2 border-red-800">
        <div className="text-center p-6">
          <p className="text-red-400 font-semibold mb-2">Failed to load 3D model</p>
          <p className="text-red-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-black rounded-lg relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 z-10 rounded-lg">
          <div className="text-center">
            <Loader className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-3" />
            <p className="text-slate-200 font-medium">Loading 3D Model...</p>
            <p className="text-slate-400 text-sm mt-1">Preparing high-quality render...</p>
          </div>
        </div>
      )}

      <Canvas
        ref={canvasRef}
        shadows
        dpr={[1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
          powerPreference: 'high-performance'
        }}
        onCreated={({ gl }) => {
          setIsLoading(false);
          if (canvasRef.current) {
            onSnapshotReady?.(gl.domElement);
          }
        }}
      >
        <color attach="background" args={['#0f172a']} />
        <fog attach="fog" args={['#0f172a', 100, 200]} />

        <PerspectiveCamera makeDefault position={[0, 20, 100]} fov={45} />

        <ambientLight intensity={0.4} />

        <directionalLight
          position={[10, 15, 10]}
          intensity={1.5}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-far={200}
          shadow-camera-near={1}
          shadow-camera-left={-50}
          shadow-camera-right={50}
          shadow-camera-top={50}
          shadow-camera-bottom={-50}
        />

        <directionalLight position={[-10, 10, -10]} intensity={0.8} />
        <directionalLight position={[0, 10, -15]} intensity={0.6} />

        <spotLight
          position={[0, 30, 0]}
          intensity={1.2}
          angle={0.4}
          penumbra={0.8}
          castShadow
        />

        <pointLight position={[20, 20, 20]} intensity={0.8} />
        <pointLight position={[-20, 10, -20]} intensity={0.5} color="#4a90e2" />

        <Suspense fallback={null}>
          <StlModel
            url={stlUrl}
            metalColor={metalColor}
            metalType={metalType}
            onError={handleError}
          />

          {stones.map((stone, index) => (
            <DiamondStone
              key={index}
              position={stone.position}
              normal={stone.normal}
              size={stone.size}
              shape={stone.shape}
              color={stone.color}
            />
          ))}

          <Environment preset={environmentPreset} />

          <ContactShadows
            position={[0, -25, 0]}
            opacity={0.4}
            scale={100}
            blur={2}
            far={50}
          />
        </Suspense>

        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={40}
          maxDistance={200}
          autoRotate={false}
          autoRotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
}

export default EnhancedStlViewer;
