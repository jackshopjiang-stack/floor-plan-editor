/**
 * Card.tsx
 * "The Architectural Atelier" design system
 *
 * A glass-effect card container used for property panels, tool option
 * groups, and content sections throughout the floor plan editor.
 */

import React, { forwardRef } from 'react';
import styles from './Card.module.css';

export type CardVariant = 'default' | 'elevated';
export type CardPadding = 'compact' | 'default' | 'spacious';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Visual variant controlling glass intensity and shadow. @default 'default' */
  variant?: CardVariant;
  /** Padding preset. @default 'default' */
  padding?: CardPadding;
  /** Card title rendered in a header row. */
  title?: string;
  /** Subtitle rendered below the title. */
  subtitle?: string;
  /** Action elements rendered in the top-right of the header row. */
  actions?: React.ReactNode;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      variant = 'default',
      padding = 'default',
      title,
      subtitle,
      actions,
      className,
      children,
      ...rest
    },
    ref,
  ) => {
    const classNames = [
      styles.card,
      styles[variant],
      padding !== 'default' ? styles[padding] : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' ');

    const hasHeader = title || actions;

    return (
      <div ref={ref} className={classNames} {...rest}>
        {hasHeader && (
          <div className={styles.header}>
            <div>
              {title && <div className={styles.title}>{title}</div>}
              {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
            </div>
            {actions && <div className={styles.actions}>{actions}</div>}
          </div>
        )}
        <div className={styles.body}>{children}</div>
      </div>
    );
  },
);

Card.displayName = 'Card';
