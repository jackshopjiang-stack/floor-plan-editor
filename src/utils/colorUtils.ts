/**
 * Color conversion and manipulation utilities for the floor plan editor.
 *
 * Provides conversions between hex, RGB, and color-temperature formats
 * used in the 3D lighting system and material editors.
 */

/**
 * Convert a color temperature in Kelvin to an approximate RGB triplet.
 *
 * Uses Tanner Helland's algorithm which provides a good approximation
 * for the 1000 K - 40000 K range typically used in architectural lighting.
 *
 * @param kelvin Color temperature in Kelvin (clamped to 1000 - 40000).
 * @returns An [r, g, b] tuple with each channel in the 0-255 range.
 */
export function kelvinToRgb(kelvin: number): [number, number, number] {
  const temp = Math.max(1000, Math.min(40000, kelvin)) / 100;

  let r: number;
  let g: number;
  let b: number;

  // Red channel
  if (temp <= 66) {
    r = 255;
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
  }

  // Green channel
  if (temp <= 66) {
    g = 99.4708025861 * Math.log(temp) - 161.1195681661;
  } else {
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
  }

  // Blue channel
  if (temp >= 66) {
    b = 255;
  } else if (temp <= 19) {
    b = 0;
  } else {
    b = 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
  }

  return [
    Math.round(Math.max(0, Math.min(255, r))),
    Math.round(Math.max(0, Math.min(255, g))),
    Math.round(Math.max(0, Math.min(255, b))),
  ];
}

/**
 * Parse a hex color string into an RGB triplet.
 *
 * Supports both 3-char (#abc) and 6-char (#aabbcc) hex formats.
 *
 * @param hex A CSS hex color string (with or without leading #).
 * @returns An [r, g, b] tuple with each channel in the 0-255 range.
 */
export function hexToRgb(hex: string): [number, number, number] {
  let clean = hex.replace(/^#/, '');

  // Expand shorthand 3-char hex to 6-char
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }

  const num = parseInt(clean, 16);
  return [
    (num >> 16) & 0xff,
    (num >> 8) & 0xff,
    num & 0xff,
  ];
}

/**
 * Convert an RGB triplet to a 6-char hex color string.
 *
 * @param r Red channel (0-255).
 * @param g Green channel (0-255).
 * @param b Blue channel (0-255).
 * @returns A CSS hex color string with leading #.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Add an alpha channel to a hex color, returning an rgba() CSS string.
 *
 * @param hex A CSS hex color string.
 * @param alpha Opacity value between 0 and 1.
 * @returns An rgba() CSS color string.
 */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
