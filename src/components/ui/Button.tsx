import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "border-gold bg-gold text-ink hover:bg-[#ffca66]",
  secondary: "border-line bg-raised text-fg hover:border-gold/60 hover:text-gold",
  ghost: "border-transparent text-muted hover:bg-raised hover:text-fg",
  danger: "border-danger/40 bg-danger/10 text-danger hover:border-danger",
} as const;

const sizes = {
  sm: "min-h-8 px-3 py-1 text-sm",
  md: "min-h-10 px-4 py-2 text-sm",
  lg: "min-h-12 px-5 py-2.5 text-base",
} as const;

type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

/** Classes do botão, para usar também em <label> (envio de arquivo) e <Link>. */
export function buttonClass(variant: Variant = "secondary", size: Size = "md"): string {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}
