import { Suspense, useRef, useEffect, useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { Loader } from 'lucide-react';

interface StlViewer3DProps {
  stlUrl: string;
  metalColor?: string;
  onError?: (error: string) => void;
}

interface StlModelProps {
  url: string;
  metalColor: string;
  onError?: (error: string) => void;
}

function StlModel({ url, metalColor, onError }: StlModelProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const loader = new STLLoader();
    const cleanUrl = url.replace(/\.part\d+$/, '');

    loader.load(
      cleanUrl,
      (loadedGeometry) => {
        loadedGeometry.computeVertexNormals();
        loadedGeometry.center();

        // Calculate scale immediately
        loadedGeometry.computeBoundingBox();
        const bbox = loadedGeometry.boundingBox;
        if (bbox) {
          const size = new THREE.Vector3();
          bbox.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z);
          if (maxDim > 0) {
            const calculatedScale = 50 / maxDim;
            setScale(calculatedScale);
          }
        }

        setGeometry(loadedGeometry);
      },
      undefined,
      (error) => {
        console.error('STL loading error:', error);
        onError?.('Failed to load 3D model');
      }
    );
  }, [url, onError]);

  if (!geometry) {
    return null;
  }

  return (
    <mesh ref={meshRef} geometry={geometry} scale={scale}>
      <meshStandardMaterial
        color={metalColor}
        metalness={0.9}
        roughness={0.1}
        envMapIntensity={1.5}
      />
    </mesh>
  );
}

function StlViewer3D({ stlUrl, metalColor = '#FFD700', onError }: StlViewer3DProps) {
  const [error, setError] = useState<string | null>(null);
  const canvasKey = useMemo(() => stlUrl, [stlUrl]);

  const handleError = (errorMsg: string) => {
    setError(errorMsg);
    onError?.(errorMsg);
  };

  useEffect(() => {
    if (stlUrl) {
      setError(null);
    }
  }, [stlUrl]);

  if (!stlUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-lg border-2 border-dashed border-slate-300">
        <div className="text-center p-6">
          <p className="text-slate-500 font-medium mb-2">No 3D model file provided</p>
          <p className="text-slate-400 text-sm">Please upload an STL file to view the 3D model</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg border-2 border-red-200">
        <div className="text-center p-6 max-w-md">
          <div className="text-red-600 text-4xl mb-4">⚠️</div>
          <p className="text-red-600 font-semibold mb-2 text-lg">Failed to load 3D model</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <div className="bg-red-100 rounded-lg p-3 text-xs text-red-700 text-left">
            <p className="font-semibold mb-1">Possible causes:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>The STL file URL is incorrect or inaccessible</li>
              <li>CORS restrictions prevent loading external files</li>
              <li>The file format is not a valid STL file</li>
              <li>The file is too large to load</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg relative">
      <Canvas
        key={canvasKey}
        frameloop="demand"
        dpr={[1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance'
        }}
      >
        <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-10, -10, -5]} intensity={0.5} />
        <pointLight position={[0, 10, 0]} intensity={0.8} />

        <Suspense fallback={null}>
          <StlModel url={stlUrl} metalColor={metalColor} onError={handleError} />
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

export default StlViewer3D;
