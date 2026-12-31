import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, type LucideIcon } from "lucide-react";

const tones: Record<"success" | "error" | "warning" | "info", { icon: LucideIcon; className: string }> = {
  success: { icon: CheckCircle2, className: "border-teal/35 bg-teal/10 text-teal" },
  error: { icon: AlertCircle, className: "border-danger/40 bg-danger/10 text-red-200" },
  warning: { icon: TriangleAlert, className: "border-gold/40 bg-gold/10 text-gold" },
  info: { icon: Info, className: "border-info/35 bg-info/10 text-blue-200" },
};

type NoticeProps = {
  tone: keyof typeof tones;
  children: ReactNode;
  /** Use "alert"/"status" quando não houver uma região aria-live em volta. */
  role?: "alert" | "status";
  className?: string;
};

/** Faixa de retorno ao usuário: sucesso, erro, atenção ou informação. */
export function Notice({ tone, children, role, className = "" }: NoticeProps) {
  const { icon: Icon, className: toneClass } = tones[tone];
  return (
    <div role={role} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${toneClass} ${className}`}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
