/**
 * ToolButton.tsx
 *
 * A compact icon button used inside the floating toolbar. Supports an
 * active/inactive visual state and displays a keyboard shortcut badge
 * in the bottom-right corner. Wraps the design-system Tooltip for
 * hover hints.
 */

import React from 'react';
import styles from './ToolButton.module.css';

export interface ToolButtonProps {
  /** SVG icon element rendered inside the button. */
  icon: React.ReactNode;
  /** Accessible label and tooltip text. */
  label: string;
  /** Keyboard shortcut key displayed as a badge (e.g. "V", "W"). */
  shortcut?: string;
  /** Whether this tool is currently active. */
  active?: boolean;
  /** Click handler. */
  onClick?: () => void;
  /** Additional CSS class name. */
  className?: string;
  /** Whether the button is disabled. */
  disabled?: boolean;
}

export const ToolButton: React.FC<ToolButtonProps> = ({
  icon,
  label,
  shortcut,
  active = false,
  onClick,
  className,
  disabled = false,
}) => {
  const classNames = [
    styles.button,
    active ? styles.active : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classNames}
      onClick={onClick}
      disabled={disabled}
      aria-label={shortcut ? `${label} (${shortcut})` : label}
      aria-pressed={active}
      title={shortcut ? `${label} (${shortcut})` : label}
    >
      <span className={styles.icon}>{icon}</span>
      {shortcut && (
        <span className={styles.shortcutBadge} aria-hidden="true">
          {shortcut}
        </span>
      )}
    </button>
  );
};

ToolButton.displayName = 'ToolButton';
