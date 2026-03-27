import type { Vec2 } from './geometry';

export interface SourceImageAsset {
  id: string;
  url: string;
  width: number;
  height: number;
  scaleMmPerPixel: number;
  rotationDeg: number;
  originMm: Vec2;
  opacity: number;
  visible: boolean;
  locked: boolean;
  calibrationPixels: [Vec2, Vec2];
  calibrationDistanceMm: number;
}

export interface RecognitionDraftWall {
  id: string;
  points: Vec2[];
  thicknessMm: number;
  confidence: number;
}

export interface RecognitionDraftRoom {
  id: string;
  polygon: Vec2[];
  label: string | null;
  confidence: number;
}

export interface RecognitionIssue {
  id: string;
  code: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
  entityId?: string;
}

export interface RecognitionDraft {
  walls: RecognitionDraftWall[];
  rooms: RecognitionDraftRoom[];
  issues: RecognitionIssue[];
}
