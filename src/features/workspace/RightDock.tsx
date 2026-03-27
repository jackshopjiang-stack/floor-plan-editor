import { Canvas3D } from '../../components/canvas3d/Canvas3D'
import { useEditorStore } from '../../store/editorStore'
import { useHistoryStore } from '../../store/historyStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import { useSceneStore, type EnvironmentPreset } from '../../store/sceneStore'
import { ROOM_TYPE_LABELS, type RoomType } from '../../types/room'
import { BackgroundPanel } from './BackgroundPanel'
import styles from './WorkspaceScreen.module.css'

const ENV_LABELS: Record<EnvironmentPreset, string> = {
  apartment: '公寓',
  studio: '工作室',
  sunset: '日落',
  dawn: '黎明',
  night: '夜晚',
}

export function RightDock() {
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const clearSelection = useEditorStore((s) => s.clearSelection)
  const viewMode = useEditorStore((s) => s.viewMode)
  const walls = useFloorplanStore((s) => s.walls)
  const rooms = useFloorplanStore((s) => s.rooms)
  const furniture = useFloorplanStore((s) => s.furniture)
  const updateWall = useFloorplanStore((s) => s.updateWall)
  const updateRoom = useFloorplanStore((s) => s.updateRoom)
  const updateFurniture = useFloorplanStore((s) => s.updateFurniture)
  const updateOpening = useFloorplanStore((s) => s.updateOpening)
  const removeOpening = useFloorplanStore((s) => s.removeOpening)
  const findOpeningById = useFloorplanStore((s) => s.findOpeningById)
  const getFloorPlan = useFloorplanStore((s) => s.getFloorPlan)
  const metadata = useFloorplanStore((s) => s.metadata)
  const sourceImage = useFloorplanStore((s) => s.sourceImage)
  const pushState = useHistoryStore((s) => s.pushState)

  const ambientIntensity = useSceneStore((s) => s.ambientIntensity)
  const directionalIntensity = useSceneStore((s) => s.directionalIntensity)
  const environmentPreset = useSceneStore((s) => s.environmentPreset)
  const shadowsEnabled = useSceneStore((s) => s.shadowsEnabled)
  const ssaoEnabled = useSceneStore((s) => s.ssaoEnabled)
  const bloomEnabled = useSceneStore((s) => s.bloomEnabled)
  const setAmbientIntensity = useSceneStore((s) => s.setAmbientIntensity)
  const setDirectionalIntensity = useSceneStore((s) => s.setDirectionalIntensity)
  const setEnvironmentPreset = useSceneStore((s) => s.setEnvironmentPreset)
  const toggleShadows = useSceneStore((s) => s.toggleShadows)
  const toggleSSAO = useSceneStore((s) => s.toggleSSAO)
  const toggleBloom = useSceneStore((s) => s.toggleBloom)

  const selectedId = selectedIds[0]
  const selectedWall = walls.find((w) => w.id === selectedId)
  const selectedRoom = rooms.find((r) => r.id === selectedId)
  const selectedFurniture = furniture.find((f) => f.id === selectedId)
  const selectedOpeningDetails = selectedId ? findOpeningById(selectedId) : null
  const selectedOpening = selectedOpeningDetails?.opening

  const handleDeleteOpening = () => {
    if (!selectedOpeningDetails) return
    pushState(getFloorPlan())
    removeOpening(selectedOpeningDetails.wallId, selectedOpeningDetails.opening.id)
    clearSelection()
  }

  return (
    <aside aria-label="workspace-right-dock" className={styles.rightDock}>
      <section className={styles.previewBox} aria-label="workspace-3d-panel">
        <Canvas3D />
      </section>

      {sourceImage && (
        <section
          className={styles.propertySection}
          aria-label="workspace-background-panel"
        >
          <BackgroundPanel />
        </section>
      )}

      <section className={styles.propertySection} aria-label="workspace-properties-panel">
        <h3 className={styles.sectionTitle}>属性</h3>

        {selectedWall && (
          <div className={styles.propGroup}>
            <h4 className={styles.propGroupTitle}>墙体</h4>
            <label className={styles.propField}>
              <span className={styles.propLabel}>厚度</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="墙体厚度"
                  type="number"
                  value={selectedWall.thickness}
                  onChange={(e) => updateWall(selectedWall.id, { thickness: Number(e.target.value) })}
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>高度</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="墙体高度"
                  type="number"
                  value={selectedWall.height}
                  onChange={(e) => updateWall(selectedWall.id, { height: Number(e.target.value) })}
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>承重墙</span>
              <input
                aria-label="是否承重墙"
                type="checkbox"
                checked={selectedWall.isLoadBearing}
                onChange={(e) => updateWall(selectedWall.id, { isLoadBearing: e.target.checked })}
              />
            </label>
          </div>
        )}

        {selectedRoom && (
          <div className={styles.propGroup}>
            <h4 className={styles.propGroupTitle}>房间</h4>
            <label className={styles.propField}>
              <span className={styles.propLabel}>名称</span>
              <input
                aria-label="房间名称"
                type="text"
                value={selectedRoom.name}
                onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value })}
                className={styles.propInput}
              />
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>类型</span>
              <select
                aria-label="房间类型"
                value={selectedRoom.type}
                onChange={(e) => updateRoom(selectedRoom.id, { type: e.target.value as RoomType })}
                className={styles.propInput}
              >
                {Object.entries(ROOM_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>面积</span>
              <span>{selectedRoom.area.toFixed(2)} m²</span>
            </div>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>周长</span>
              <span>{(selectedRoom.perimeter / 1000).toFixed(2)} m</span>
            </div>
          </div>
        )}

        {selectedFurniture && (
          <div className={styles.propGroup}>
            <h4 className={styles.propGroupTitle}>家具 - {selectedFurniture.name}</h4>
            <label className={styles.propField}>
              <span className={styles.propLabel}>X</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="家具 X 坐标"
                  type="number"
                  value={Math.round(selectedFurniture.position.x)}
                  onChange={(e) =>
                    updateFurniture(selectedFurniture.id, {
                      position: { ...selectedFurniture.position, x: Number(e.target.value) },
                    })
                  }
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>Y</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="家具 Y 坐标"
                  type="number"
                  value={Math.round(selectedFurniture.position.y)}
                  onChange={(e) =>
                    updateFurniture(selectedFurniture.id, {
                      position: { ...selectedFurniture.position, y: Number(e.target.value) },
                    })
                  }
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>旋转</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="家具旋转角度"
                  type="number"
                  value={Math.round((selectedFurniture.rotation * 180) / Math.PI)}
                  onChange={(e) =>
                    updateFurniture(selectedFurniture.id, {
                      rotation: (Number(e.target.value) * Math.PI) / 180,
                    })
                  }
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>°</span>
              </div>
            </label>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>尺寸</span>
              <span>
                {selectedFurniture.width}×{selectedFurniture.depth}×{selectedFurniture.height} mm
              </span>
            </div>
          </div>
        )}

        {selectedOpening && selectedOpeningDetails && (
          <div className={styles.propGroup}>
            <h4 className={styles.propGroupTitle}>开口</h4>
            <label className={styles.propField}>
              <span className={styles.propLabel}>沿墙偏移</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="opening offset"
                  type="number"
                  value={Math.round(selectedOpening.offsetAlongWall)}
                  onChange={(e) =>
                    updateOpening(selectedOpeningDetails.wallId, selectedOpening.id, {
                      offsetAlongWall: Number(e.target.value),
                    })
                  }
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>宽度</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="opening width"
                  type="number"
                  value={selectedOpening.width}
                  onChange={(e) =>
                    updateOpening(selectedOpeningDetails.wallId, selectedOpening.id, {
                      width: Number(e.target.value),
                    })
                  }
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>高度</span>
              <div className={styles.propInputRow}>
                <input
                  aria-label="opening height"
                  type="number"
                  value={selectedOpening.height}
                  onChange={(e) =>
                    updateOpening(selectedOpeningDetails.wallId, selectedOpening.id, {
                      height: Number(e.target.value),
                    })
                  }
                  className={styles.propInput}
                />
                <span className={styles.propUnit}>mm</span>
              </div>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>翻转方向</span>
              <input
                aria-label="opening flip direction"
                type="checkbox"
                checked={selectedOpening.flipDirection}
                onChange={(e) =>
                  updateOpening(selectedOpeningDetails.wallId, selectedOpening.id, {
                    flipDirection: e.target.checked,
                  })
                }
              />
            </label>
            <button type="button" aria-label="delete opening" onClick={handleDeleteOpening}>
              删除开口
            </button>
          </div>
        )}

        {viewMode === '3d' && (
          <div className={styles.propGroup}>
            <h4 className={styles.propGroupTitle}>场景设置</h4>
            <label className={styles.propField}>
              <span className={styles.propLabel}>环境</span>
              <select
                aria-label="环境预设"
                value={environmentPreset}
                onChange={(e) => setEnvironmentPreset(e.target.value as EnvironmentPreset)}
                className={styles.propInput}
              >
                {Object.entries(ENV_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>环境光</span>
              <input
                aria-label="环境光强度"
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={ambientIntensity}
                onChange={(e) => setAmbientIntensity(Number(e.target.value))}
              />
              <span>{ambientIntensity.toFixed(1)}</span>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>方向光</span>
              <input
                aria-label="方向光强度"
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={directionalIntensity}
                onChange={(e) => setDirectionalIntensity(Number(e.target.value))}
              />
              <span>{directionalIntensity.toFixed(1)}</span>
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>阴影</span>
              <input aria-label="切换阴影" type="checkbox" checked={shadowsEnabled} onChange={toggleShadows} />
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>SSAO</span>
              <input aria-label="切换 SSAO" type="checkbox" checked={ssaoEnabled} onChange={toggleSSAO} />
            </label>
            <label className={styles.propField}>
              <span className={styles.propLabel}>泛光</span>
              <input aria-label="切换泛光" type="checkbox" checked={bloomEnabled} onChange={toggleBloom} />
            </label>
          </div>
        )}

        {!selectedWall && !selectedRoom && !selectedFurniture && !selectedOpening && (
          <div className={styles.propGroup}>
            <h4 className={styles.propGroupTitle}>项目信息</h4>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>名称</span>
              <span>{metadata.name}</span>
            </div>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>默认墙高</span>
              <span>{metadata.defaultWallHeight} mm</span>
            </div>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>默认墙厚</span>
              <span>{metadata.defaultWallThickness} mm</span>
            </div>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>墙体</span>
              <span>{walls.length}</span>
            </div>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>房间</span>
              <span>{rooms.length}</span>
            </div>
            <div className={styles.propInfo}>
              <span className={styles.propLabel}>家具</span>
              <span>{furniture.length}</span>
            </div>
          </div>
        )}
      </section>
    </aside>
  )
}
