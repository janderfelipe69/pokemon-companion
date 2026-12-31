/** Nome e cor de cada situação de um membro: os mesmos no painel e na tabela do banco. Só aparência. */
export type MemberStatus = "hit" | "covered" | "going" | "risk";

export const MEMBER_STATUS: Record<MemberStatus, { label: string; color: string; text: string; badge: string }> = {
  hit: { label: "Meta batida", color: "#43d0b4", text: "text-teal", badge: "border-teal/40 bg-teal/10 text-teal" },
  covered: { label: "Banco cobre", color: "#fbbf24", text: "text-amber-300", badge: "border-amber-300/40 bg-amber-300/10 text-amber-300" },
  going: { label: "Em andamento", color: "#6aa8ff", text: "text-blue-300", badge: "border-info/40 bg-info/10 text-blue-300" },
  risk: { label: "Em risco", color: "#f87171", text: "text-red-400", badge: "border-danger/40 bg-danger/10 text-red-400" },
};
