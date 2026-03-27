/**
 * Button.tsx
 * "The Architectural Atelier" design system
 *
 * A versatile button component supporting multiple visual variants,
 * three sizes, icon-only mode, and an active toggle state for tool
 * buttons in the floor plan editor toolbar.
 */

import React, { forwardRef } from 'react';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual variant. @default 'primary' */
  variant?: ButtonVariant;
  /** Size preset. @default 'md' */
  size?: ButtonSize;
  /** Leading icon element (rendered before children). */
  icon?: React.ReactNode;
  /** Trailing icon element (rendered after children). */
  iconRight?: React.ReactNode;
  /** Render as a square icon-only button (no text label). */
  iconOnly?: boolean;
  /** Active / pressed state for toggle-style tool buttons. */
  active?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      icon,
      iconRight,
      iconOnly = false,
      active = false,
      className,
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => {
    const classNames = [
      styles.button,
      styles[variant],
      styles[size],
      iconOnly ? styles.iconOnly : '',
      active ? styles.active : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button ref={ref} type={type} className={classNames} {...rest}>
        {icon && <span className={styles.icon}>{icon}</span>}
        {!iconOnly && children}
        {iconRight && <span className={styles.icon}>{iconRight}</span>}
      </button>
    );
  },
);

Button.displayName = 'Button';
