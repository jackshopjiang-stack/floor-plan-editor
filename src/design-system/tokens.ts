/**
 * Design Tokens for "The Architectural Atelier"
 *
 * A clean, professional design language with glassmorphism effects
 * tailored for architectural floor plan editing workflows.
 */

export const tokens = {
  color: {
    /** Primary brand blue used for actions and key UI elements */
    primary: '#005ac4',
    /** Dimmed primary for hover / pressed states */
    primaryDim: '#004a9e',
    /** Light primary tint for backgrounds and highlights */
    primaryLight: '#e8f0fe',

    /** Default page / canvas background */
    surface: '#f9f9fb',
    /** Low-emphasis container (sidebar backgrounds) */
    surfaceContainerLow: '#f2f4f6',
    /** High-emphasis container (active panels) */
    surfaceContainerHigh: '#c8d0d8',
    /** Highest-emphasis container (hover states on containers) */
    surfaceContainerHighest: '#dde3e9',
    /** Lowest-emphasis container (cards, modals) */
    surfaceContainerLowest: '#ffffff',

    /** Primary text on surface backgrounds */
    onSurface: '#1a1c1e',
    /** Secondary / muted text */
    onSurfaceVariant: '#44474b',
    /** Text rendered on primary-colored backgrounds */
    onPrimary: '#ffffff',

    /** Subtle borders and dividers */
    outlineVariant: '#c4c7cc',
    /** Tint overlay applied to surfaces for elevation */
    surfaceTint: '#005ac4',

    /** Destructive / error state */
    error: '#ba1a1a',
    /** Success / confirmation state */
    success: '#2e7d32',
    /** Warning / caution state */
    warning: '#f57c00',

    /* ---- Canvas-specific colours ---- */

    /** Default wall stroke colour */
    wallDefault: '#2d3338',
    /** Semi-transparent room fill */
    roomFill: 'rgba(0, 90, 196, 0.05)',
    /** Minor grid lines */
    gridLine: '#e0e0e0',
    /** Major grid lines (every 10th) */
    gridLineMajor: '#bdbdbd',
    /** Dimension / measurement annotation lines */
    dimensionLine: '#005ac4',
    /** Selection area highlight fill */
    selectionBlue: 'rgba(0, 90, 196, 0.2)',
    /** Selection area border */
    selectionBorder: '#005ac4',
  },

  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    xxl: '4rem',
  },

  radius: {
    sm: '0.375rem',
    md: '0.5rem',
    lg: '0.625rem',
    xl: '0.75rem',
    xxl: '1rem',
    full: '9999px',
  },

  shadow: {
    /** Ambient shadow for resting cards and containers */
    ambient: '0px 12px 32px rgba(45, 51, 56, 0.06)',
    /** Elevated shadow for modals and floating panels */
    elevated: '0px 8px 24px rgba(45, 51, 56, 0.12)',
    /** Toolbar / top-bar shadow */
    toolbar: '0px 4px 16px rgba(45, 51, 56, 0.08)',
  },

  font: {
    /** Headings and display text */
    display: "'Manrope', sans-serif",
    /** Body copy and UI labels */
    body: "'Inter', sans-serif",
    /** Code, coordinates, and numeric readouts */
    mono: "'JetBrains Mono', monospace",
  },

  fontSize: {
    /** 11px - micro labels, keyboard shortcuts */
    xs: '0.6875rem',
    /** 12px - secondary labels, metadata */
    sm: '0.75rem',
    /** 13px - default body text in compact UI */
    base: '0.8125rem',
    /** 14px - primary body text */
    md: '0.875rem',
    /** 16px - section headings */
    lg: '1rem',
    /** 20px - panel titles */
    xl: '1.25rem',
    /** 24px - page titles, display headings */
    xxl: '1.5rem',
  },

  transition: {
    /** Micro-interactions: button presses, toggles */
    fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
    /** Standard transitions: panel open/close */
    normal: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
    /** Emphasis transitions: modal entrance */
    slow: '350ms cubic-bezier(0.4, 0, 0.2, 1)',
  },

  zIndex: {
    canvas: 1,
    grid: 2,
    walls: 10,
    furniture: 20,
    dimensions: 30,
    selection: 40,
    toolbar: 100,
    sidebar: 100,
    panel: 100,
    modal: 200,
    tooltip: 300,
  },
} as const;

/** Utility type to extract a dot-path value from the tokens object. */
export type TokenColor = keyof typeof tokens.color;
export type TokenSpacing = keyof typeof tokens.spacing;
export type TokenRadius = keyof typeof tokens.radius;
export type TokenShadow = keyof typeof tokens.shadow;
export type TokenFont = keyof typeof tokens.font;
export type TokenFontSize = keyof typeof tokens.fontSize;
export type TokenTransition = keyof typeof tokens.transition;
export type TokenZIndex = keyof typeof tokens.zIndex;
