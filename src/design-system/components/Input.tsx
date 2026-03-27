/**
 * Input.tsx
 * "The Architectural Atelier" design system
 *
 * Clean, borderless input fields with optional label and unit suffix.
 * Supports both standard text input and a numeric variant that renders
 * a monospace font and a measurement unit indicator (mm, m2, deg, etc.).
 */

import React, { forwardRef, useId, useRef, useEffect } from 'react';
import styles from './Input.module.css';

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Visible label above the input. */
  label?: string;
  /** Unit suffix displayed inside the input (e.g. "mm", "m2", "deg"). */
  suffix?: string;
  /** Error message displayed below the input. */
  error?: string;
  /** HTML input type override. Defaults to "text", or "number" when `suffix` is set. */
  type?: React.HTMLInputTypeAttribute;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      suffix,
      error,
      type,
      disabled,
      className,
      id: externalId,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = externalId ?? generatedId;
    const suffixRef = useRef<HTMLSpanElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    const resolvedType = type ?? (suffix ? 'number' : 'text');
    const isNumber = resolvedType === 'number';

    // Measure the suffix element to set right-padding on the input
    useEffect(() => {
      if (suffixRef.current && wrapperRef.current) {
        const width = suffixRef.current.offsetWidth + 4; // 4px extra breathing room
        wrapperRef.current.style.setProperty('--suffix-width', `${width}px`);
      }
    }, [suffix]);

    const wrapperClassNames = [
      styles.wrapper,
      disabled ? styles.disabled : '',
      error ? styles.error : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' ');

    const inputWrapperClassNames = [
      styles.inputWrapper,
      suffix ? styles.hasSuffix : '',
    ]
      .filter(Boolean)
      .join(' ');

    const inputClassNames = [styles.input, isNumber ? styles.number : '']
      .filter(Boolean)
      .join(' ');

    return (
      <div className={wrapperClassNames}>
        {label && (
          <label htmlFor={inputId} className={styles.label}>
            {label}
          </label>
        )}

        <div className={inputWrapperClassNames} ref={wrapperRef}>
          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            className={inputClassNames}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            {...rest}
          />
          {suffix && (
            <span ref={suffixRef} className={styles.suffix} aria-hidden="true">
              {suffix}
            </span>
          )}
        </div>

        {error && (
          <span id={`${inputId}-error`} className={styles.errorMessage} role="alert">
            {error}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
