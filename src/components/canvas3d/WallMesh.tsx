import { useMemo } from 'react';
import { buildWallGeometry } from '../../engine/converter/wallExtruder';
import type { WallSegment } from '../../types/wall';

interface WallMeshProps {
  wall: WallSegment;
}

export function WallMesh({ wall }: WallMeshProps) {
  const geometry = useMemo(() => {
    try {
      return buildWallGeometry(wall);
    } catch {
      return null;
    }
  }, [wall]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#f5f0eb" roughness={0.85} metalness={0.0} />
    </mesh>
  );
}
