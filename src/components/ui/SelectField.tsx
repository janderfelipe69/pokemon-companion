import type { ReactNode } from "react";
import { fieldClass, fieldLabelClass } from "./field";

type SelectFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
};

export function SelectField({ label, value, onChange, children, className = "" }: SelectFieldProps) {
  return (
    <label className={`block ${className}`}>
      <span className={fieldLabelClass}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={fieldClass}>
        {children}
      </select>
    </label>
  );
}
