import type { ReactNode } from "react";

type DataTableProps = {
  children: ReactNode;
  /** Largura mínima antes de rolar para o lado, ex.: "min-w-[820px]". */
  minWidth?: string;
};

/** Moldura de tabela: rolagem lateral, cabeçalho destacado e primeira coluna fixa. */
export function DataTable({ children, minWidth = "" }: DataTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className={`data-table ${minWidth}`}>{children}</table>
    </div>
  );
}
