import { Search } from "lucide-react";
import { fieldClass, fieldLabelClass } from "./field";

type SearchFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function SearchField({ label, value, onChange, placeholder, className = "" }: SearchFieldProps) {
  return (
    <label className={`block ${className}`}>
      <span className={fieldLabelClass}>{label}</span>
      <span className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${fieldClass} pl-9`} />
      </span>
    </label>
  );
}
