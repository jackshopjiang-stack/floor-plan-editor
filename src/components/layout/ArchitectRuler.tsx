import { useRef, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import styles from './ArchitectRuler.module.css';

const RULER_HEIGHT = 24;
const TICK_SMALL = 6;
const TICK_LARGE = 12;

export function ArchitectRuler() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offset = useEditorStore((s) => s.viewportOffset);
  const scale = useEditorStore((s) => s.viewportScale);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = RULER_HEIGHT * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, rect.width, RULER_HEIGHT);
    ctx.fillStyle = 'var(--color-surface-container-low, #f2f4f6)';
    ctx.fillRect(0, 0, rect.width, RULER_HEIGHT);

    // Determine step based on scale
    const pixelsPerMm = scale;
    let step = 100; // mm
    if (pixelsPerMm > 0.5) step = 50;
    if (pixelsPerMm > 1) step = 20;
    if (pixelsPerMm < 0.1) step = 500;
    if (pixelsPerMm < 0.05) step = 1000;

    const majorStep = step * 10;
    const startMm = Math.floor(-offset.x / scale / step) * step - step;
    const endMm = Math.ceil((rect.width - offset.x) / scale / step) * step + step;

    ctx.strokeStyle = '#bdbdbd';
    ctx.fillStyle = '#44474b';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 1;

    for (let mm = startMm; mm <= endMm; mm += step) {
      const x = mm * scale + offset.x;
      if (x < 0 || x > rect.width) continue;

      const isMajor = mm % majorStep === 0;
      const tickH = isMajor ? TICK_LARGE : TICK_SMALL;

      ctx.beginPath();
      ctx.moveTo(x, RULER_HEIGHT);
      ctx.lineTo(x, RULER_HEIGHT - tickH);
      ctx.stroke();

      if (isMajor) {
        const label = mm >= 1000 ? `${(mm / 1000).toFixed(mm % 1000 === 0 ? 0 : 1)}m` : `${mm}`;
        ctx.fillText(label, x, RULER_HEIGHT - tickH - 2);
      }
    }
  }, [offset, scale]);

  return (
    <div className={styles.ruler}>
      <canvas ref={canvasRef} className={styles.canvas} height={RULER_HEIGHT} />
      <div className={styles.info}>
        <span className={styles.coord}>
          缩放: {(scale * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
