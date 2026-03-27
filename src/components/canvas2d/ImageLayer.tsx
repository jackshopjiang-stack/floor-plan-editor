import React, { useEffect, useState } from 'react';
import { Image as KonvaImage } from 'react-konva';
import { useFloorplanStore } from '../../store/floorplanStore';
import { getBackgroundWorldSize } from './backgroundGeometry';

void React;

/**
 * Renders the imported source image as a background layer on the 2D canvas.
 * The image is scaled from pixels to millimeters using scaleMmPerPixel.
 */
export function ImageLayer() {
  const sourceImage = useFloorplanStore((s) => s.sourceImage);
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!sourceImage?.url) {
      setImage(null);
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setImage(img);
    img.onerror = () => setImage(null);
    img.src = sourceImage.url;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [sourceImage?.url]);

  if (!sourceImage || !image || sourceImage.visible === false) return null;

  const { widthMm, heightMm } = getBackgroundWorldSize(sourceImage);

  return (
    <KonvaImage
      image={image}
      x={sourceImage.originMm.x}
      y={sourceImage.originMm.y}
      width={widthMm}
      height={heightMm}
      rotation={sourceImage.rotationDeg}
      opacity={sourceImage.opacity}
      listening={false}
    />
  );
}
