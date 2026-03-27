import { useMemo } from 'react';
import { buildFloorGeometry } from '../../engine/converter/floorBuilder';
import type { Room } from '../../types/room';

interface FloorMeshProps {
  room: Room;
}

export function FloorMesh({ room }: FloorMeshProps) {
  const geometry = useMemo(() => {
    try {
      if (room.polygon.length < 3) return null;
      return buildFloorGeometry(room);
    } catch {
      return null;
    }
  }, [room]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#d4c4a8" roughness={0.7} metalness={0.0} />
    </mesh>
  );
}
