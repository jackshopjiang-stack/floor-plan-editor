/**
 * Tooltip.tsx
 * "The Architectural Atelier" design system
 *
 * A lightweight tooltip that wraps its trigger element and displays a
 * glass-effect label on hover / focus. Supports four positions and an
 * optional keyboard-shortcut hint.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import styles from './Tooltip.module.css';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  /** Tooltip text content. */
  content: string;
  /** Optional keyboard shortcut displayed as a badge. */
  shortcut?: string;
  /** Position relative to the trigger element. @default 'top' */
  position?: TooltipPosition;
  /** Delay before the tooltip appears, in ms. @default 400 */
  delay?: number;
  /** The trigger element(s). */
  children: React.ReactNode;
  /** Additional class name applied to the wrapper. */
  className?: string;
  /** When true, tooltip is not rendered. Useful when a parent menu is open. */
  disabled?: boolean;
}

const TooltipInner: React.FC<TooltipProps> = ({
  content,
  shortcut,
  position = 'top',
  delay = 400,
  children,
  className,
  disabled = false,
}) => {
  const [visible, setVisible] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(() => {
    if (disabled) return;
    timeoutRef.current = setTimeout(() => setVisible(true), delay);
  }, [delay, disabled]);

  const hide = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setVisible(false);
  }, []);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const isVisible = visible && !disabled;

  const tooltipClassNames = [
    styles.tooltip,
    styles[position],
    isVisible ? styles.visible : '',
  ]
    .filter(Boolean)
    .join(' ');

  const wrapperClassNames = [styles.wrapper, className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={wrapperClassNames}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      <div className={tooltipClassNames} role="tooltip" aria-hidden={!isVisible}>
        {content}
        {shortcut && <span className={styles.shortcut}>{shortcut}</span>}
      </div>
    </div>
  );
};

export const Tooltip: React.FC<TooltipProps> = (props) => (
  <TooltipInner key={String(props.disabled)} {...props} />
);

Tooltip.displayName = 'Tooltip';
