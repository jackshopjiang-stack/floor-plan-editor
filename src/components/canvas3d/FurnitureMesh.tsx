import { useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { FurnitureItem } from '../../types/furniture';
import { useEditorStore } from '../../store/editorStore';
import { use3DFurnitureDrag } from './use3DFurnitureDrag';

const MM_TO_M = 0.001;
const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const DRAG_POINT = new THREE.Vector3();

const CATEGORY_COLORS: Record<string, string> = {
  sofa: '#8B7355',
  table: '#A0522D',
  chair: '#CD853F',
  bed: '#6B8E23',
  cabinet: '#708090',
  appliance: '#4682B4',
  bathroom: '#5F9EA0',
  lighting: '#DAA520',
  decoration: '#DB7093',
  other: '#999999',
};

interface FurnitureMeshProps {
  item: FurnitureItem;
}

export function FurnitureMesh({ item }: FurnitureMeshProps) {
  const activeTool = useEditorStore((s) => s.activeTool);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const { beginDrag, updateDrag, endDrag } = use3DFurnitureDrag();
  const dragPointerIdRef = useRef<number | null>(null);
  const isSelected = selectedIds.includes(item.id);

  const position = useMemo<[number, number, number]>(() => [
    item.position.x * MM_TO_M,
    (item.height * MM_TO_M) / 2,
    -item.position.y * MM_TO_M,
  ], [item.position.x, item.position.y, item.height]);

  const size = useMemo<[number, number, number]>(() => [
    item.width * MM_TO_M,
    item.height * MM_TO_M,
    item.depth * MM_TO_M,
  ], [item.width, item.height, item.depth]);

  const color = item.color || CATEGORY_COLORS[item.category] || '#999';

  const canSelect = activeTool === 'select';
  const canDrag = canSelect && !item.locked;

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!canDrag || event.button !== 0) return;

    event.stopPropagation();
    dragPointerIdRef.current = event.pointerId;
    (event.target as Element).setPointerCapture(event.pointerId);
    if (event.ray.intersectPlane(FLOOR_PLANE, DRAG_POINT)) {
      beginDrag(item.id, {
        x: DRAG_POINT.x,
        y: DRAG_POINT.y,
        z: DRAG_POINT.z,
      });
      return;
    }
    beginDrag(item.id);
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!canDrag || dragPointerIdRef.current !== event.pointerId) return;

    event.stopPropagation();
    if (event.ray.intersectPlane(FLOOR_PLANE, DRAG_POINT)) {
      updateDrag(item.id, {
        x: DRAG_POINT.x,
        y: DRAG_POINT.y,
        z: DRAG_POINT.z,
      });
    }
  };

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    if (dragPointerIdRef.current !== event.pointerId) return;

    event.stopPropagation();
    dragPointerIdRef.current = null;
    (event.target as Element).releasePointerCapture(event.pointerId);
    endDrag();
  };

  return (
    <mesh
      position={position}
      rotation={[0, -item.rotation, 0]}
      castShadow
      receiveShadow
      onClick={(event) => {
        if (!canSelect) return;
        event.stopPropagation();
        beginDrag(item.id);
        endDrag();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={0.6}
        metalness={0.1}
        emissive={isSelected ? '#1d4ed8' : '#000000'}
        emissiveIntensity={isSelected ? 0.35 : 0}
      />
    </mesh>
  );
}
