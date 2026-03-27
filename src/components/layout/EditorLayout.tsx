import { useEditorStore } from '../../store/editorStore';
import { useKeyboard } from '../../hooks/useKeyboard';
import { Sidebar } from './Sidebar';
import { PropertyPanel } from './PropertyPanel';
import { ArchitectRuler } from './ArchitectRuler';
import { FloatingToolbar } from '../toolbar/FloatingToolbar';
import { Canvas2D } from '../canvas2d/Canvas2D';
import { Canvas3D } from '../canvas3d/Canvas3D';
import styles from './EditorLayout.module.css';

export function EditorLayout() {
  const viewMode = useEditorStore((s) => s.viewMode);
  const showSidebar = useEditorStore((s) => s.showSidebar);
  const showPropertyPanel = useEditorStore((s) => s.showPropertyPanel);
  const showRuler = useEditorStore((s) => s.showRuler);
  useKeyboard();

  return (
    <div className={styles.root}>
      {showSidebar && <Sidebar />}
      <div className={styles.center}>
        <div className={styles.canvasArea}>
          <FloatingToolbar />
          {viewMode === '2d' ? <Canvas2D /> : <Canvas3D />}
        </div>
        {showRuler && <ArchitectRuler />}
      </div>
      {showPropertyPanel && <PropertyPanel />}
    </div>
  );
}
