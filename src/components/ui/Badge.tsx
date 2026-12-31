import type { ReactNode } from "react";

const tones = {
  gold: "border-gold/35 bg-gold/10 text-gold",
  teal: "border-teal/35 bg-teal/10 text-teal",
  danger: "border-danger/35 bg-danger/10 text-danger",
  info: "border-info/35 bg-info/10 text-info",
  violet: "border-violet/40 bg-violet/10 text-violet",
  muted: "border-line bg-raised text-muted",
} as const;

type BadgeProps = {
  children: ReactNode;
  tone?: keyof typeof tones;
};

export function Badge({ children, tone = "muted" }: BadgeProps) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}
