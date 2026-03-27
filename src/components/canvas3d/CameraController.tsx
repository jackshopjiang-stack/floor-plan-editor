import { OrbitControls } from '@react-three/drei';
import { useSceneStore } from '../../store/sceneStore';
import { useEditorStore } from '../../store/editorStore';

export function CameraController() {
  const cameraMode = useSceneStore((s) => s.cameraMode);
  const interactionSource = useEditorStore((s) => s.interactionSource);
  const controlsEnabled = interactionSource !== 'canvas3d';

  if (cameraMode === 'firstPerson') {
    // TODO: Implement first-person controls (Phase 9)
    return <OrbitControls enabled={controlsEnabled} />;
  }

  return (
    <OrbitControls
      makeDefault
      enabled={controlsEnabled}
      enableDamping
      dampingFactor={0.1}
      minDistance={1}
      maxDistance={100}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minPolarAngle={0.1}
    />
  );
}
