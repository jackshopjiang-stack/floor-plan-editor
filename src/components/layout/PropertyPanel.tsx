import { useEditorStore } from '../../store/editorStore';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useSceneStore, type EnvironmentPreset } from '../../store/sceneStore';
import { ROOM_TYPE_LABELS, type RoomType } from '../../types/room';
import styles from './PropertyPanel.module.css';

const ENV_LABELS: Record<EnvironmentPreset, string> = {
  apartment: '公寓',
  studio: '摄影棚',
  sunset: '日落',
  dawn: '黎明',
  night: '夜晚',
};

export function PropertyPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const viewMode = useEditorStore((s) => s.viewMode);
  const walls = useFloorplanStore((s) => s.walls);
  const rooms = useFloorplanStore((s) => s.rooms);
  const furniture = useFloorplanStore((s) => s.furniture);
  const updateWall = useFloorplanStore((s) => s.updateWall);
  const updateRoom = useFloorplanStore((s) => s.updateRoom);
  const updateFurniture = useFloorplanStore((s) => s.updateFurniture);
  const metadata = useFloorplanStore((s) => s.metadata);

  // 3D scene controls
  const ambientIntensity = useSceneStore((s) => s.ambientIntensity);
  const directionalIntensity = useSceneStore((s) => s.directionalIntensity);
  const environmentPreset = useSceneStore((s) => s.environmentPreset);
  const shadowsEnabled = useSceneStore((s) => s.shadowsEnabled);
  const ssaoEnabled = useSceneStore((s) => s.ssaoEnabled);
  const bloomEnabled = useSceneStore((s) => s.bloomEnabled);
  const setAmbientIntensity = useSceneStore((s) => s.setAmbientIntensity);
  const setDirectionalIntensity = useSceneStore((s) => s.setDirectionalIntensity);
  const setEnvironmentPreset = useSceneStore((s) => s.setEnvironmentPreset);
  const toggleShadows = useSceneStore((s) => s.toggleShadows);
  const toggleSSAO = useSceneStore((s) => s.toggleSSAO);
  const toggleBloom = useSceneStore((s) => s.toggleBloom);

  const selectedId = selectedIds[0];
  const selectedWall = walls.find((w) => w.id === selectedId);
  const selectedRoom = rooms.find((r) => r.id === selectedId);
  const selectedFurniture = furniture.find((f) => f.id === selectedId);

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <h2 className={styles.title}>属性</h2>
      </div>

      <div className={styles.content}>
        {selectedWall && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>墙体</h3>
            <div className={styles.field}>
              <label className={styles.label}>厚度</label>
              <div className={styles.inputRow}>
                <input
                  type="number"
                  value={selectedWall.thickness}
                  onChange={(e) => updateWall(selectedWall.id, { thickness: Number(e.target.value) })}
                  className={styles.input}
                />
                <span className={styles.unit}>mm</span>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>高度</label>
              <div className={styles.inputRow}>
                <input
                  type="number"
                  value={selectedWall.height}
                  onChange={(e) => updateWall(selectedWall.id, { height: Number(e.target.value) })}
                  className={styles.input}
                />
                <span className={styles.unit}>mm</span>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>承重墙</label>
              <input
                type="checkbox"
                checked={selectedWall.isLoadBearing}
                onChange={(e) => updateWall(selectedWall.id, { isLoadBearing: e.target.checked })}
                className={styles.checkbox}
              />
            </div>
            <div className={styles.info}>
              <span className={styles.label}>开口数</span>
              <span className={styles.value}>{selectedWall.openings.length}</span>
            </div>
          </div>
        )}

        {selectedRoom && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>房间</h3>
            <div className={styles.field}>
              <label className={styles.label}>名称</label>
              <input
                type="text"
                value={selectedRoom.name}
                onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value })}
                className={styles.input}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>类型</label>
              <select
                value={selectedRoom.type}
                onChange={(e) => updateRoom(selectedRoom.id, { type: e.target.value as RoomType })}
                className={styles.input}
              >
                {Object.entries(ROOM_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>面积</span>
              <span className={styles.value}>{selectedRoom.area.toFixed(2)} m²</span>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>周长</span>
              <span className={styles.value}>{(selectedRoom.perimeter / 1000).toFixed(2)} m</span>
            </div>
          </div>
        )}

        {selectedFurniture && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>家具</h3>
            <div className={styles.info}>
              <span className={styles.label}>名称</span>
              <span className={styles.value}>{selectedFurniture.name}</span>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>X</label>
              <div className={styles.inputRow}>
                <input
                  type="number"
                  value={Math.round(selectedFurniture.position.x)}
                  onChange={(e) => updateFurniture(selectedFurniture.id, { position: { ...selectedFurniture.position, x: Number(e.target.value) } })}
                  className={styles.input}
                />
                <span className={styles.unit}>mm</span>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Y</label>
              <div className={styles.inputRow}>
                <input
                  type="number"
                  value={Math.round(selectedFurniture.position.y)}
                  onChange={(e) => updateFurniture(selectedFurniture.id, { position: { ...selectedFurniture.position, y: Number(e.target.value) } })}
                  className={styles.input}
                />
                <span className={styles.unit}>mm</span>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>旋转</label>
              <div className={styles.inputRow}>
                <input
                  type="number"
                  value={Math.round((selectedFurniture.rotation * 180) / Math.PI)}
                  onChange={(e) => updateFurniture(selectedFurniture.id, { rotation: (Number(e.target.value) * Math.PI) / 180 })}
                  className={styles.input}
                />
                <span className={styles.unit}>°</span>
              </div>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>尺寸</span>
              <span className={styles.value}>{selectedFurniture.width}×{selectedFurniture.depth}×{selectedFurniture.height} mm</span>
            </div>
          </div>
        )}

        {viewMode === '3d' && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>场景设置</h3>
            <div className={styles.field}>
              <label className={styles.label}>环境</label>
              <select
                value={environmentPreset}
                onChange={(e) => setEnvironmentPreset(e.target.value as EnvironmentPreset)}
                className={styles.input}
              >
                {Object.entries(ENV_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>环境光</label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={ambientIntensity}
                onChange={(e) => setAmbientIntensity(Number(e.target.value))}
                className={styles.slider}
              />
              <span className={styles.sliderValue}>{ambientIntensity.toFixed(1)}</span>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>方向光</label>
              <input
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={directionalIntensity}
                onChange={(e) => setDirectionalIntensity(Number(e.target.value))}
                className={styles.slider}
              />
              <span className={styles.sliderValue}>{directionalIntensity.toFixed(1)}</span>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>阴影</label>
              <input
                type="checkbox"
                checked={shadowsEnabled}
                onChange={toggleShadows}
                className={styles.checkbox}
              />
            </div>
            <h3 className={styles.sectionTitle}>后处理</h3>
            <div className={styles.field}>
              <label className={styles.label}>SSAO 环境光遮蔽</label>
              <input
                type="checkbox"
                checked={ssaoEnabled}
                onChange={toggleSSAO}
                className={styles.checkbox}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>泛光 (Bloom)</label>
              <input
                type="checkbox"
                checked={bloomEnabled}
                onChange={toggleBloom}
                className={styles.checkbox}
              />
            </div>
          </div>
        )}

        {!selectedWall && !selectedRoom && !selectedFurniture && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>项目信息</h3>
            <div className={styles.info}>
              <span className={styles.label}>名称</span>
              <span className={styles.value}>{metadata.name}</span>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>默认墙高</span>
              <span className={styles.value}>{metadata.defaultWallHeight} mm</span>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>默认墙厚</span>
              <span className={styles.value}>{metadata.defaultWallThickness} mm</span>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>墙体数</span>
              <span className={styles.value}>{walls.length}</span>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>房间数</span>
              <span className={styles.value}>{rooms.length}</span>
            </div>
            <div className={styles.info}>
              <span className={styles.label}>家具数</span>
              <span className={styles.value}>{furniture.length}</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
