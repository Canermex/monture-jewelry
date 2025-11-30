import { Suspense, useRef, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';

interface CleanStlViewerProps {
  stlUrl: string;
  metalColor?: string;
  stoneGroups?: Array<{
    stones: Array<{
      position: { x: number; y: number; z: number };
      size: number;
      color: string;
    }>;
  }>;
  onError?: (error: string) => void;
  onSnapshotReady?: (canvas: HTMLCanvasElement) => void;
}

function Model({ url, metalColor, scale }: { url: string; metalColor: string; scale: number }) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    const loader = new STLLoader();
    const cleanUrl = url.replace(/\.part\d+$/, '');

    loader.load(
      cleanUrl,
      (loadedGeometry) => {
        loadedGeometry.computeVertexNormals();
        loadedGeometry.center();
        loadedGeometry.computeBoundingBox();
        setGeometry(loadedGeometry);
      },
      undefined,
      (error) => {
        console.error('STL loading error:', error);
      }
    );
  }, [url]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} scale={scale}>
      <meshStandardMaterial
        color={metalColor}
        metalness={0.9}
        roughness={0.1}
        envMapIntensity={1.5}
      />
    </mesh>
  );
}

function Stones({ stoneGroups, scale }: { stoneGroups: any[]; scale: number }) {
  const stones: Array<{ position: THREE.Vector3; size: number; color: string }> = [];

  stoneGroups.forEach(group => {
    if (group.stones && Array.isArray(group.stones)) {
      group.stones.forEach((stone: any) => {
        if (stone.position) {
          stones.push({
            position: new THREE.Vector3(
              stone.position.x * scale,
              stone.position.y * scale,
              stone.position.z * scale
            ),
            size: stone.size * scale,
            color: stone.color || '#ffffff'
          });
        }
      });
    }
  });

  return (
    <>
      {stones.map((stone, i) => (
        <mesh key={i} position={stone.position}>
          <sphereGeometry args={[stone.size, 32, 32]} />
          <meshPhysicalMaterial
            color={stone.color}
            transparent={true}
            opacity={0.95}
            metalness={0.05}
            roughness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.05}
            transmission={0.85}
            thickness={1}
            ior={2.4}
            envMapIntensity={3}
            emissive={stone.color}
            emissiveIntensity={0.1}
          />
        </mesh>
      ))}
    </>
  );
}

function SceneContent({ url, metalColor, stoneGroups }: { url: string; metalColor: string; stoneGroups: any[] }) {
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loader = new STLLoader();
    const cleanUrl = url.replace(/\.part\d+$/, '');

    loader.load(
      cleanUrl,
      (geometry) => {
        geometry.computeBoundingBox();
        const bbox = geometry.boundingBox;
        if (bbox) {
          const size = new THREE.Vector3();
          bbox.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z);
          if (maxDim > 0) {
            setScale(40 / maxDim);
          }
        }
        setReady(true);
      }
    );
  }, [url]);

  if (!ready) return null;

  console.log('Rendering stones:', stoneGroups?.length || 0, 'groups');
  stoneGroups?.forEach((group, i) => {
    console.log(`Group ${i}:`, group.type, group.count, 'stones,', group.stones?.length || 0, 'positioned');
  });

  return (
    <>
      <Model url={url} metalColor={metalColor} scale={scale} />
      {stoneGroups && stoneGroups.length > 0 && (
        <Stones stoneGroups={stoneGroups} scale={scale} />
      )}
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <directionalLight position={[-10, -10, -5]} intensity={0.5} />
      <pointLight position={[0, 10, 0]} intensity={0.5} color="#ffffff" />
    </>
  );
}

export default function CleanStlViewer({
  stlUrl,
  metalColor = '#FFD700',
  stoneGroups = [],
  onError,
  onSnapshotReady
}: CleanStlViewerProps) {
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (canvasRef.current && onSnapshotReady) {
        onSnapshotReady(canvasRef.current);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [onSnapshotReady]);

  if (!stlUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-lg">
        <p className="text-slate-500">No 3D model file</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl">
      <Canvas
        onCreated={({ gl }) => {
          canvasRef.current = gl.domElement;
        }}
        frameloop="demand"
        dpr={[1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance'
        }}
      >
        <color attach="background" args={['#1a1a1a']} />
        <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} castShadow />
        <directionalLight position={[-10, -10, -5]} intensity={0.8} />
        <pointLight position={[0, 15, 0]} intensity={1} color="#ffffff" />
        <pointLight position={[0, 15, 0]} intensity={1} />

        <Suspense fallback={null}>
          <SceneContent url={stlUrl} metalColor={metalColor} stoneGroups={stoneGroups} />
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
