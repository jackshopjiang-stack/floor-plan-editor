import { useState } from 'react';
import { useEditorStore, type EditorTool } from '../../store/editorStore';
import { useFloorplanStore } from '../../store/floorplanStore';
import type { FurnitureCategory } from '../../types/furniture';
import styles from './Sidebar.module.css';

type Tab = 'tools' | 'assets' | 'layers';

const TOOLS: { id: EditorTool; label: string; shortcut: string; icon: string }[] = [
  { id: 'select', label: '选择', shortcut: 'V', icon: 'M3,3L10,3L10,10L3,10Z' },
  { id: 'wall', label: '墙体', shortcut: 'W', icon: 'M2,8L14,8M2,6L14,6' },
  { id: 'door', label: '门', shortcut: 'D', icon: 'M3,12L3,4M3,12A9,9,0,0,1,12,12' },
  { id: 'window', label: '窗户', shortcut: 'N', icon: 'M2,6L14,6M2,10L14,10M8,4L8,12' },
  { id: 'furniture', label: '家具', shortcut: 'F', icon: 'M3,10L3,4L13,4L13,10M1,10L15,10L15,13L1,13Z' },
  { id: 'measure', label: '测量', shortcut: 'M', icon: 'M2,14L14,2M2,14L6,14M2,14L2,10' },
  { id: 'eraser', label: '橡皮擦', shortcut: 'E', icon: 'M4,12L10,6L14,10L10,14L4,12Z' },
];

const FURNITURE_CATALOG: {
  name: string;
  category: FurnitureCategory;
  width: number;
  depth: number;
  height: number;
  color: string;
}[] = [
  { name: '三人沙发', category: 'sofa', width: 2100, depth: 900, height: 850, color: '#8B7355' },
  { name: '单人沙发', category: 'sofa', width: 900, depth: 850, height: 850, color: '#A0886B' },
  { name: '双人床', category: 'bed', width: 1800, depth: 2000, height: 500, color: '#6B8E23' },
  { name: '单人床', category: 'bed', width: 1200, depth: 2000, height: 500, color: '#7FA82E' },
  { name: '餐桌', category: 'table', width: 1400, depth: 800, height: 750, color: '#A0522D' },
  { name: '书桌', category: 'table', width: 1200, depth: 600, height: 750, color: '#B5651D' },
  { name: '椅子', category: 'chair', width: 450, depth: 450, height: 450, color: '#CD853F' },
  { name: '衣柜', category: 'cabinet', width: 1800, depth: 600, height: 2200, color: '#708090' },
  { name: '电视柜', category: 'cabinet', width: 1800, depth: 450, height: 500, color: '#607080' },
  { name: '冰箱', category: 'appliance', width: 600, depth: 650, height: 1800, color: '#4682B4' },
  { name: '洗衣机', category: 'appliance', width: 600, depth: 600, height: 850, color: '#5B9BD5' },
  { name: '马桶', category: 'bathroom', width: 400, depth: 700, height: 400, color: '#5F9EA0' },
  { name: '洗手台', category: 'bathroom', width: 600, depth: 450, height: 850, color: '#6BB0B0' },
  { name: '浴缸', category: 'bathroom', width: 700, depth: 1500, height: 600, color: '#7EC0C0' },
  { name: '茶几', category: 'table', width: 1200, depth: 600, height: 400, color: '#C87533' },
  { name: '床头柜', category: 'cabinet', width: 450, depth: 400, height: 500, color: '#808890' },
];

const LAYERS = [
  { id: 'walls', label: '墙体' },
  { id: 'furniture', label: '家具' },
  { id: 'dimensions', label: '标注' },
  { id: 'grid', label: '网格' },
];

export function Sidebar() {
  const [activeTab, setActiveTab] = useState<Tab>('tools');
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const showGrid = useEditorStore((s) => s.showGrid);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const rooms = useFloorplanStore((s) => s.rooms);
  const addFurniture = useFloorplanStore((s) => s.addFurniture);
  const viewportOffset = useEditorStore((s) => s.viewportOffset);
  const viewportScale = useEditorStore((s) => s.viewportScale);

  const handlePlaceFurniture = (item: typeof FURNITURE_CATALOG[number]) => {
    // Place at the center of the current viewport
    const centerX = (600 - viewportOffset.x) / viewportScale;
    const centerY = (400 - viewportOffset.y) / viewportScale;
    addFurniture({
      catalogId: item.name,
      name: item.name,
      category: item.category,
      position: { x: centerX, y: centerY },
      rotation: 0,
      width: item.width,
      depth: item.depth,
      height: item.height,
      svgIcon: '',
      color: item.color,
      locked: false,
      visible: true,
    });
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <h1 className={styles.logo}>户型图编辑器</h1>
      </div>

      <div className={styles.tabs}>
        {(['tools', 'assets', 'layers'] as Tab[]).map((tab) => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {{ tools: '工具', assets: '资产', layers: '图层' }[tab]}
          </button>
        ))}
      </div>

      <div className={styles.content}>
        {activeTab === 'tools' && (
          <div className={styles.toolGrid}>
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                className={`${styles.toolBtn} ${activeTool === tool.id ? styles.toolActive : ''}`}
                onClick={() => setActiveTool(tool.id)}
                title={`${tool.label} (${tool.shortcut})`}
              >
                <svg viewBox="0 0 16 16" className={styles.toolIcon}>
                  <path d={tool.icon} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className={styles.toolLabel}>{tool.label}</span>
                <span className={styles.toolShortcut}>{tool.shortcut}</span>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'assets' && (
          <div className={styles.assetList}>
            <p className={styles.sectionTitle}>家具库 (点击放置)</p>
            <div className={styles.assetGrid}>
              {FURNITURE_CATALOG.map((item) => (
                <button
                  key={item.name}
                  className={styles.assetCard}
                  onClick={() => handlePlaceFurniture(item)}
                  title={`${item.name} (${item.width}×${item.depth}mm)`}
                >
                  <div className={styles.assetIcon}>
                    <svg viewBox="0 0 40 40" width="40" height="40">
                      <rect
                        x={20 - (item.width / Math.max(item.width, item.depth)) * 16}
                        y={20 - (item.depth / Math.max(item.width, item.depth)) * 16}
                        width={(item.width / Math.max(item.width, item.depth)) * 32}
                        height={(item.depth / Math.max(item.width, item.depth)) * 32}
                        rx="3"
                        fill={item.color}
                        opacity="0.7"
                        stroke="var(--color-outline-variant)"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>
                  <span className={styles.assetName}>{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'layers' && (
          <div className={styles.layerList}>
            {LAYERS.map((layer) => (
              <label key={layer.id} className={styles.layerRow}>
                <input
                  type="checkbox"
                  checked={layer.id === 'grid' ? showGrid : true}
                  onChange={() => {
                    if (layer.id === 'grid') toggleGrid();
                  }}
                  className={styles.layerCheck}
                />
                <span className={styles.layerLabel}>{layer.label}</span>
              </label>
            ))}
            {rooms.length > 0 && (
              <>
                <p className={styles.sectionTitle}>房间</p>
                {rooms.map((room) => (
                  <div key={room.id} className={styles.layerRow}>
                    <span className={styles.roomDot} style={{ background: room.color }} />
                    <span className={styles.layerLabel}>
                      {room.name} ({room.area.toFixed(1)}m²)
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
