import { useId, type InputHTMLAttributes } from 'react';
import './Input.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({
  label,
  hint,
  error,
  id,
  className = '',
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`v2-field ${className}`.trim()}>
      {label && (
        <label htmlFor={inputId} className="v2-field__label">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`v2-field__input ${error ? 'v2-field__input--error' : ''}`.trim()}
        aria-invalid={Boolean(error)}
        {...rest}
      />
      {error ? (
        <span className="v2-field__error" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="v2-field__hint">{hint}</span>
      )}
    </div>
  );
}
