import type { ReactNode } from "react";

type DataTableProps = {
  children: ReactNode;
  /** Largura mínima antes de rolar para o lado, ex.: "min-w-[820px]". */
  minWidth?: string;
  /** Limita a altura (ex.: "max-h-[70vh]"): o cabeçalho fica fixo enquanto a lista rola. */
  maxHeight?: string;
};

/** Moldura de tabela: rolagem lateral, cabeçalho destacado e primeira coluna fixa. */
export function DataTable({ children, minWidth = "", maxHeight = "" }: DataTableProps) {
  return (
    <div className={`overflow-auto rounded-xl border border-line ${maxHeight}`}>
      <table className={`data-table ${maxHeight ? "data-table-sticky" : ""} ${minWidth}`}>{children}</table>
    </div>
  );
}
