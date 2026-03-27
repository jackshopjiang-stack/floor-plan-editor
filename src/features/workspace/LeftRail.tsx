import { useState } from 'react'
import { useEditorStore, type EditorTool } from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import type { FurnitureCategory } from '../../types/furniture'
import styles from './WorkspaceScreen.module.css'

type Tab = 'tools' | 'assets' | 'layers'

const TOOLS: { id: EditorTool; label: string; shortcut: string; icon: string }[] = [
  { id: 'select', label: '选择', shortcut: 'V', icon: 'M4,2L4,13L7.5,9.5L11,14L13,13L9.5,8.5L14,7L4,2Z' },
  { id: 'wall', label: '墙体', shortcut: 'W', icon: 'M2,7L14,7M2,9L14,9' },
  { id: 'door', label: '门', shortcut: 'D', icon: 'M3,13L3,5M3,13Q3,5,11,13' },
  { id: 'window', label: '窗户', shortcut: 'N', icon: 'M2,6L14,6M2,10L14,10M2,8L14,8' },
  { id: 'furniture', label: '家具', shortcut: 'F', icon: 'M3,11L3,5L13,5L13,11M1,11L15,11L15,13L1,13Z' },
  { id: 'room-label', label: '房间', shortcut: 'R', icon: 'M3,3L13,3L13,13L3,13ZM5,8L11,8' },
  { id: 'measure', label: '测量', shortcut: 'M', icon: 'M2,14L14,2M2,14L6,14M2,14L2,10' },
  { id: 'eraser', label: '橡皮擦', shortcut: 'E', icon: 'M4,4L12,12M12,4L4,12' },
]

const FURNITURE_CATALOG: {
  name: string
  category: FurnitureCategory
  width: number
  depth: number
  height: number
  color: string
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
]

const LAYERS = [
  { id: 'walls', label: '墙体' },
  { id: 'furniture', label: '家具' },
  { id: 'dimensions', label: '标注' },
  { id: 'grid', label: '网格' },
]

export function LeftRail() {
  const [activeTab, setActiveTab] = useState<Tab>('tools')
  const activeTool = useEditorStore((s) => s.activeTool)
  const setActiveTool = useEditorStore((s) => s.setActiveTool)
  const showGrid = useEditorStore((s) => s.showGrid)
  const toggleGrid = useEditorStore((s) => s.toggleGrid)
  const rooms = useFloorplanStore((s) => s.rooms)
  const addFurniture = useFloorplanStore((s) => s.addFurniture)
  const viewportOffset = useEditorStore((s) => s.viewportOffset)
  const viewportScale = useEditorStore((s) => s.viewportScale)

  const handlePlaceFurniture = (item: typeof FURNITURE_CATALOG[number]) => {
    const centerX = (600 - viewportOffset.x) / viewportScale
    const centerY = (400 - viewportOffset.y) / viewportScale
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
    })
  }

  return (
    <aside aria-label="workspace-left-rail" className={styles.leftRail}>
      <div className={styles.railTabs} role="tablist" aria-label="工具分类">
        {(['tools', 'assets', 'layers'] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`${styles.railTab} ${activeTab === tab ? styles.railTabActive : ''}`}
            onClick={() => setActiveTab(tab)}
            aria-pressed={activeTab === tab}
          >
            {{ tools: '工具', assets: '资产', layers: '图层' }[tab]}
          </button>
        ))}
      </div>

      <div className={styles.railContent}>
        {activeTab === 'tools' && (
          <div className={styles.toolGrid} role="group" aria-label="编辑工具">
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className={`${styles.toolBtn} ${activeTool === tool.id ? styles.toolActive : ''}`}
                onClick={() => setActiveTool(tool.id)}
                title={`${tool.label} (${tool.shortcut})`}
                aria-pressed={activeTool === tool.id}
              >
                <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
                  <path
                    d={tool.icon}
                    fill={activeTool === tool.id ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className={styles.toolLabel}>{tool.label}</span>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'assets' && (
          <div className={styles.assetList}>
            <p className={styles.sectionLabel}>家具库（点击放置）</p>
            <div className={styles.assetGrid}>
              {FURNITURE_CATALOG.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={styles.assetCard}
                  onClick={() => handlePlaceFurniture(item)}
                  title={`${item.name} (${item.width}×${item.depth}mm)`}
                >
                  <div className={styles.assetIcon} aria-hidden="true">
                    <svg viewBox="0 0 40 40" width="36" height="36">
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
                    if (layer.id === 'grid') toggleGrid()
                  }}
                  className={styles.layerCheck}
                />
                <span>{layer.label}</span>
              </label>
            ))}
            {rooms.length > 0 && (
              <>
                <p className={styles.sectionLabel}>房间</p>
                {rooms.map((room) => (
                  <div key={room.id} className={styles.layerRow}>
                    <span className={styles.roomDot} style={{ background: room.color }} />
                    <span>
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
  )
}
