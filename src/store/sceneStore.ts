/**
 * 3D scene state store.
 *
 * Controls lighting, camera, environment, and post-processing settings used by
 * the Three.js / React Three Fiber 3D view.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type EnvironmentPreset =
  | 'apartment'
  | 'studio'
  | 'sunset'
  | 'dawn'
  | 'night';

export type CameraMode = 'orbit' | 'firstPerson';

export interface SceneState {
  // -- Lighting --------------------------------------------------------------
  ambientIntensity: number;
  directionalIntensity: number;
  directionalPosition: [number, number, number];
  environmentPreset: EnvironmentPreset;
  shadowsEnabled: boolean;

  // -- Camera ----------------------------------------------------------------
  cameraMode: CameraMode;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];

  // -- Post-processing -------------------------------------------------------
  ssaoEnabled: boolean;
  bloomEnabled: boolean;

  // -- Lighting setters ------------------------------------------------------
  setAmbientIntensity: (v: number) => void;
  setDirectionalIntensity: (v: number) => void;
  setDirectionalPosition: (pos: [number, number, number]) => void;
  setEnvironmentPreset: (preset: EnvironmentPreset) => void;
  toggleShadows: () => void;

  // -- Camera setters --------------------------------------------------------
  setCameraMode: (mode: CameraMode) => void;
  setCameraPosition: (pos: [number, number, number]) => void;
  setCameraTarget: (target: [number, number, number]) => void;

  // -- Post-processing setters -----------------------------------------------
  toggleSSAO: () => void;
  toggleBloom: () => void;

  // -- Preset reset ----------------------------------------------------------
  resetToDefaults: () => void;
}

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

const DEFAULT_AMBIENT_INTENSITY = 0.4;
const DEFAULT_DIRECTIONAL_INTENSITY = 0.8;
const DEFAULT_DIRECTIONAL_POSITION: [number, number, number] = [5, 10, 5];
const DEFAULT_ENVIRONMENT_PRESET: EnvironmentPreset = 'apartment';
const DEFAULT_CAMERA_POSITION: [number, number, number] = [0, 8, 12];
const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 0, 0];

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useSceneStore = create<SceneState>()(
  immer((set) => ({
    // -- Lighting (initial values) -------------------------------------------
    ambientIntensity: DEFAULT_AMBIENT_INTENSITY,
    directionalIntensity: DEFAULT_DIRECTIONAL_INTENSITY,
    directionalPosition: DEFAULT_DIRECTIONAL_POSITION,
    environmentPreset: DEFAULT_ENVIRONMENT_PRESET,
    shadowsEnabled: true,

    // -- Camera (initial values) ---------------------------------------------
    cameraMode: 'orbit',
    cameraPosition: DEFAULT_CAMERA_POSITION,
    cameraTarget: DEFAULT_CAMERA_TARGET,

    // -- Post-processing (initial values) ------------------------------------
    ssaoEnabled: false,
    bloomEnabled: false,

    // -- Lighting setters ----------------------------------------------------
    setAmbientIntensity: (v) =>
      set((state) => {
        state.ambientIntensity = Math.max(0, Math.min(2, v));
      }),

    setDirectionalIntensity: (v) =>
      set((state) => {
        state.directionalIntensity = Math.max(0, Math.min(3, v));
      }),

    setDirectionalPosition: (pos) =>
      set((state) => {
        state.directionalPosition = pos;
      }),

    setEnvironmentPreset: (preset) =>
      set((state) => {
        state.environmentPreset = preset;
      }),

    toggleShadows: () =>
      set((state) => {
        state.shadowsEnabled = !state.shadowsEnabled;
      }),

    // -- Camera setters ------------------------------------------------------
    setCameraMode: (mode) =>
      set((state) => {
        state.cameraMode = mode;
      }),

    setCameraPosition: (pos) =>
      set((state) => {
        state.cameraPosition = pos;
      }),

    setCameraTarget: (target) =>
      set((state) => {
        state.cameraTarget = target;
      }),

    // -- Post-processing setters ---------------------------------------------
    toggleSSAO: () =>
      set((state) => {
        state.ssaoEnabled = !state.ssaoEnabled;
      }),

    toggleBloom: () =>
      set((state) => {
        state.bloomEnabled = !state.bloomEnabled;
      }),

    // -- Reset ---------------------------------------------------------------
    resetToDefaults: () =>
      set((state) => {
        state.ambientIntensity = DEFAULT_AMBIENT_INTENSITY;
        state.directionalIntensity = DEFAULT_DIRECTIONAL_INTENSITY;
        state.directionalPosition = DEFAULT_DIRECTIONAL_POSITION;
        state.environmentPreset = DEFAULT_ENVIRONMENT_PRESET;
        state.shadowsEnabled = true;
        state.cameraMode = 'orbit';
        state.cameraPosition = DEFAULT_CAMERA_POSITION;
        state.cameraTarget = DEFAULT_CAMERA_TARGET;
        state.ssaoEnabled = false;
        state.bloomEnabled = false;
      }),
  })),
);
