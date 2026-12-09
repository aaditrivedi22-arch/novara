import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
};

export function Input({ label, error, hint, leftIcon, id, className, ...rest }: Props) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <div className={`field ${error ? "field--error" : ""}`}>
      {label && (
        <label className="field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className="field__control">
        {leftIcon && <span className="field__icon">{leftIcon}</span>}
        <input id={inputId} className={`field__input ${className ?? ""}`} {...rest} />
      </div>
      {error && <p className="field__error">{error}</p>}
      {!error && hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}
