import { useEditorStore, type EditorTool, type ViewMode } from '../../store/editorStore';
import styles from './FloatingToolbar.module.css';

const TOOLS: { id: EditorTool; label: string; shortcut: string; icon: string }[] = [
  { id: 'select', label: '选择', shortcut: 'V', icon: 'M4,2L4,13L7.5,9.5L11,14L13,13L9.5,8.5L14,7L4,2Z' },
  { id: 'wall', label: '墙体', shortcut: 'W', icon: 'M2,7L14,7M2,9L14,9' },
  { id: 'door', label: '门', shortcut: 'D', icon: 'M3,13L3,5M3,13Q3,5,11,13' },
  { id: 'window', label: '窗', shortcut: 'N', icon: 'M2,6L14,6M2,10L14,10M2,8L14,8' },
  { id: 'furniture', label: '家具', shortcut: 'F', icon: 'M3,11L3,5L13,5L13,11M1,11L15,11L15,13L1,13Z' },
  { id: 'measure', label: '测量', shortcut: 'M', icon: 'M2,14L14,2M2,14L6,14M2,14L2,10' },
  { id: 'eraser', label: '删除', shortcut: 'E', icon: 'M4,4L12,12M12,4L4,12' },
];

export function FloatingToolbar() {
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const viewMode = useEditorStore((s) => s.viewMode);
  const setViewMode = useEditorStore((s) => s.setViewMode);

  return (
    <div className={styles.toolbar}>
      <div className={styles.group}>
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            className={`${styles.btn} ${activeTool === tool.id ? styles.active : ''}`}
            onClick={() => setActiveTool(tool.id)}
            title={`${tool.label} (${tool.shortcut})`}
          >
            <svg viewBox="0 0 16 16" width="18" height="18">
              <path d={tool.icon} fill={activeTool === tool.id ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <button className={styles.btn} title="撤销 (Ctrl+Z)">
          <svg viewBox="0 0 16 16" width="18" height="18">
            <path d="M3,8L7,4M3,8L7,12M3,8L12,8Q14,8,14,10L14,12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button className={styles.btn} title="重做 (Ctrl+Shift+Z)">
          <svg viewBox="0 0 16 16" width="18" height="18">
            <path d="M13,8L9,4M13,8L9,12M13,8L4,8Q2,8,2,10L2,12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className={styles.divider} />

      <div className={styles.viewToggle}>
        {(['2d', '3d'] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            className={`${styles.viewBtn} ${viewMode === mode ? styles.viewActive : ''}`}
            onClick={() => setViewMode(mode)}
          >
            {mode.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}
