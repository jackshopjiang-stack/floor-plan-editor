import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useSceneStore } from '../../store/sceneStore';
import { WallMesh } from './WallMesh';
import { FloorMesh } from './FloorMesh';
import { FurnitureMesh } from './FurnitureMesh';
import { LightingRig } from './LightingRig';
import { CameraController } from './CameraController';
import { PostProcessing } from './PostProcessing';
import styles from './Canvas3D.module.css';

function Scene() {
  const walls = useFloorplanStore((s) => s.walls);
  const rooms = useFloorplanStore((s) => s.rooms);
  const furniture = useFloorplanStore((s) => s.furniture);
  const environmentPreset = useSceneStore((s) => s.environmentPreset);

  return (
    <>
      <LightingRig />
      <CameraController />
      <Environment preset={environmentPreset as any} background={false} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.9} />
      </mesh>

      {walls.map((wall) => (
        <WallMesh key={wall.id} wall={wall} />
      ))}

      {rooms.map((room) => (
        <FloorMesh key={room.id} room={room} />
      ))}

      {furniture.map((item) => (
        <FurnitureMesh key={item.id} item={item} />
      ))}

      <PostProcessing />
    </>
  );
}

export function Canvas3D() {
  return (
    <div className={styles.container}>
      <Canvas
        shadows
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          outputColorSpace: THREE.SRGBColorSpace,
          toneMappingExposure: 1.2,
        }}
        camera={{ position: [10, 8, 10], fov: 50, near: 0.1, far: 500 }}
      >
        <color attach="background" args={['#f0f0f0']} />
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}
