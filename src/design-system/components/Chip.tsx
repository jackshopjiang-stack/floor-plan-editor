/**
 * Chip.tsx
 * "The Architectural Atelier" design system
 *
 * A compact chip / badge component used to label room types, material
 * tags, and status indicators throughout the floor plan editor.
 */

import React from 'react';
import styles from './Chip.module.css';

export type ChipVariant = 'filled' | 'outlined';

export interface ChipProps {
  /** Text content of the chip. */
  children: React.ReactNode;
  /** Visual variant. @default 'filled' */
  variant?: ChipVariant;
  /** Leading icon element. */
  icon?: React.ReactNode;
  /** When provided, a small close button is rendered. */
  onRemove?: () => void;
  /** Additional CSS class names. */
  className?: string;
}

/**
 * Inline close icon (X). Kept local to avoid an external icon dependency.
 */
const CloseIcon: React.FC = () => (
  <svg
    viewBox="0 0 10 10"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <line x1="2" y1="2" x2="8" y2="8" />
    <line x1="8" y1="2" x2="2" y2="8" />
  </svg>
);

export const Chip: React.FC<ChipProps> = ({
  children,
  variant = 'filled',
  icon,
  onRemove,
  className,
}) => {
  const classNames = [styles.chip, styles[variant], className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classNames}>
      {icon && <span className={styles.chipIcon}>{icon}</span>}
      {children}
      {onRemove && (
        <button
          type="button"
          className={styles.remove}
          onClick={onRemove}
          aria-label="Remove"
        >
          <CloseIcon />
        </button>
      )}
    </span>
  );
};

Chip.displayName = 'Chip';
