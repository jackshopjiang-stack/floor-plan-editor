import { useRef } from 'react';
import * as THREE from 'three';
import { useSceneStore } from '../../store/sceneStore';

export function LightingRig() {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientIntensity = useSceneStore((s) => s.ambientIntensity);
  const directionalIntensity = useSceneStore((s) => s.directionalIntensity);
  const directionalPosition = useSceneStore((s) => s.directionalPosition);
  const shadowsEnabled = useSceneStore((s) => s.shadowsEnabled);

  return (
    <>
      <ambientLight intensity={ambientIntensity} />
      <hemisphereLight
        color="#ffffff"
        groundColor="#e8e4df"
        intensity={0.3}
      />
      <directionalLight
        ref={dirLightRef}
        position={directionalPosition}
        intensity={directionalIntensity}
        castShadow={shadowsEnabled}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.1}
        shadow-camera-far={100}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0001}
      />
    </>
  );
}
