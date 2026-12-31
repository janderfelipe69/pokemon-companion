"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Clipboard, Download, FolderInput, Trash2, Undo2, Upload, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { GuildBankPanel } from "@/components/guild/GuildBankPanel";
import { GuildBoardCanvas } from "@/components/guild/GuildBoardCanvas";
import { BoardViewTabs, GuildDashboard } from "@/components/guild/GuildDashboard";
import { MemberHistoryDialog } from "@/components/guild/MemberHistoryDialog";
import { computeBoard, parseExportedAt } from "@/lib/guild/board";
import { describeRoster, type RosterSync } from "@/lib/guild/rosterLogic";
import { parseGuildExport } from "@/lib/guild/parse";
import type { GuildExport, GuildFileInfo } from "@/lib/guild/types";

const MAX_UPLOAD_BYTES = 1_000_000;

type Props = {
  /** Exportação escolhida na pasta (a mais recente, ou a do ?arquivo=). */
  current: GuildExport | null;
  /** Exportação logo anterior na pasta, para mostrar variação de nível e quem entrou/saiu. */
  previous: GuildExport | null;
  currentFile: string | null;
  files: GuildFileInfo[];
  /** Todas as exportações da pasta (das quais sai o banco de pontos do mês). */
  history: GuildExport[];
  /** Dia de entrada de cada membro (para destacar os novatos). */
  joined: Record<string, string>;
  /** Só quem está logado na Administração pode gravar na pasta. */
  canSave: boolean;
};

const buttonClass =
  "inline-flex items-center gap-2 rounded-lg border border-line bg-raised px-3.5 py-2 text-sm font-medium transition-colors hover:border-gold/50 hover:text-gold disabled:cursor-not-allowed disabled:opacity-50";

function formatDate(exportedAt: string): string {
  const d = parseExportedAt(exportedAt);
  if (!d) return exportedAt || "data desconhecida";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function fileSlug(guild: string): string {
  return guild.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "guilda";
}

export function GuildBoard({ current, previous, currentFile, files, history, joined, canSave }: Props) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"painel" | "imagem">("painel");
  const [local, setLocal] = useState<{ data: GuildExport; name: string } | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const currentSource = files.find((f) => f.file === currentFile)?.source ?? "pasta";

  const active = local?.data ?? current;
  const board = useMemo(() => (active ? computeBoard(active, local ? null : previous, history, joined) : null), [active, previous, local, history, joined]);

  function toBlob(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  async function handleDownload() {
    const blob = await toBlob();
    if (!blob || !active) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileSlug(active.guild)}-${active.exportedAt.slice(0, 10) || "semana"}.png`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ tone: "ok", text: "Imagem baixada." });
  }

  async function handleCopy() {
    try {
      const blob = await toBlob();
      if (!blob) throw new Error("sem imagem");
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        setMessage({ tone: "error", text: "Este navegador não permite copiar imagens. Use “Baixar PNG”." });
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setMessage({ tone: "ok", text: "Imagem copiada. É só colar no Discord ou no WhatsApp." });
    } catch {
      setMessage({ tone: "error", text: "Não foi possível copiar. Use “Baixar PNG”." });
    }
  }

  /** Envia para o servidor, que guarda só a exportação mais recente de cada dia. */
  async function saveExport(data: GuildExport, name: string) {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/guild", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        storage?: "pasta" | "banco";
        status?: "saved" | "same" | "kept_newer";
        replaced?: number;
        keptAt?: string;
        roster?: RosterSync | null;
        error?: string;
      };
      if (!response.ok) {
        // Não salvou: o arquivo continua na tela para você poder tentar de novo.
        setLocal({ data, name });
        setMessage({ tone: "error", text: result.error ?? "Não foi possível salvar." });
        return;
      }
      setLocal(null);
      if (result.status === "kept_newer") {
        setMessage({ tone: "ok", text: `Já existe uma exportação mais recente desse dia (${formatDate(result.keptAt ?? "")}). Ela foi mantida e este arquivo foi ignorado.` });
      } else if (result.status === "same") {
        setMessage({ tone: "ok", text: "Essa exportação já estava salva." });
      } else {
        const replaced = result.replaced ?? 0;
        const where = result.storage === "pasta" ? "Salvo na pasta data/guild (para valer no site publicado, envie o arquivo pelo git)." : "Salvo.";
        const base = replaced > 0 ? `${where} Trocou ${replaced === 1 ? "a exportação anterior" : `as ${replaced} exportações anteriores`} desse dia.` : where;
        const roster = result.roster ? describeRoster(result.roster) : "";
        setMessage({ tone: "ok", text: roster ? `${base} ${roster}` : base });
      }
      // Volta para a exportação mais recente: é onde o banco de pontos já aparece somado.
      router.push("/quadro-guilda");
      router.refresh();
    } catch {
      setLocal({ data, name });
      setMessage({ tone: "error", text: "Falha de conexão ao salvar. Tente de novo." });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > MAX_UPLOAD_BYTES) throw new Error("Arquivo grande demais (máximo 1 MB).");
      let json: unknown;
      try {
        json = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
      } catch {
        throw new Error("Esse arquivo não é um JSON válido.");
      }
      const data = parseGuildExport(json);
      if (canSave) await saveExport(data, file.name);
      else {
        setLocal({ data, name: file.name });
        setMessage({ tone: "ok", text: "Arquivo carregado. Ele só existe nesta tela (entre na Administração para salvar)." });
      }
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Não foi possível ler o arquivo." });
    }
  }

  function handleSave() {
    if (local) void saveExport(local.data, local.name);
  }

  /** Deixa os logins iguais à exportação mais recente: quem entrou ganha login, quem saiu perde. */
  async function handleSync() {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/guild/roster", { method: "POST" });
      const result = (await response.json()) as { ok?: boolean; roster?: RosterSync; error?: string };
      if (!response.ok || !result.roster) {
        setMessage({ tone: "error", text: result.error ?? "Não foi possível sincronizar os logins." });
        return;
      }
      setMessage({ tone: "ok", text: describeRoster(result.roster) || "Os logins já estavam iguais à última exportação." });
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!active || local || currentSource !== "banco") return;
    if (!window.confirm(`Apagar do banco de dados a exportação de ${formatDate(active.exportedAt)}? Isso muda o banco de pontos.`)) return;
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/guild", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guild: active.guild, exportedAt: active.exportedAt }),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) {
        setMessage({ tone: "error", text: result.error ?? "Não foi possível apagar." });
        return;
      }
      setMessage({ tone: "ok", text: "Exportação apagada do banco de dados." });
      router.push("/quadro-guilda");
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-x-6 gap-y-4">
        {files.length > 0 && (
          <div className="min-w-0 grow basis-64">
            <label htmlFor="guild-file" className="mb-1.5 block text-xs text-muted">
              Exportações salvas
            </label>
            <select
              id="guild-file"
              value={local ? "" : (currentFile ?? "")}
              onChange={(e) => {
                setLocal(null);
                setMessage(null);
                router.push(`/quadro-guilda?arquivo=${encodeURIComponent(e.target.value)}`);
              }}
              className="w-full rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg"
            >
              {local && <option value="">Arquivo enviado: {local.name}</option>}
              {files.map((f) => (
                <option key={f.file} value={f.file}>
                  {formatDate(f.exportedAt)} · {f.source === "banco" ? "banco de dados" : f.file}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleDownload} disabled={!board} className={buttonClass}>
            <Download className="size-4" aria-hidden /> Baixar PNG
          </button>
          <button type="button" onClick={handleCopy} disabled={!board} className={buttonClass}>
            <Clipboard className="size-4" aria-hidden /> Copiar imagem
          </button>
          <label className={`${buttonClass} cursor-pointer focus-within:outline-2 focus-within:outline-gold`}>
            <Upload className="size-4" aria-hidden /> {saving ? "Salvando…" : "Enviar JSON"}
            <input type="file" accept="application/json,.json" onChange={handleUpload} className="sr-only" />
          </label>
          {!local && canSave && (
            <button type="button" onClick={handleSync} disabled={saving} className={buttonClass} title="Quem entrou na guilda ganha login e quem saiu perde">
              <Users className="size-4" aria-hidden /> Sincronizar logins
            </button>
          )}
          {!local && canSave && currentSource === "banco" && (
            <button type="button" onClick={handleDelete} disabled={saving} className={buttonClass}>
              <Trash2 className="size-4" aria-hidden /> Apagar do banco
            </button>
          )}
          {local && (
            <>
              <button type="button" onClick={() => { setLocal(null); setMessage(null); }} className={buttonClass}>
                <Undo2 className="size-4" aria-hidden /> Voltar para a pasta
              </button>
              {canSave && (
                <button type="button" onClick={handleSave} disabled={saving} className={buttonClass}>
                  <FolderInput className="size-4" aria-hidden /> {saving ? "Salvando…" : "Tentar salvar de novo"}
                </button>
              )}
            </>
          )}
        </div>
      </Card>

      <div aria-live="polite" className="min-h-5 text-sm">
        {message && (
          <p className={message.tone === "ok" ? "flex items-center gap-2 text-teal" : "text-red-400"}>
            {message.tone === "ok" && <Check className="size-4" aria-hidden />}
            {message.text}
          </p>
        )}
      </div>

      {active && board ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge tone={local ? "gold" : "teal"}>{local ? "Arquivo enviado (não salvo)" : currentSource === "banco" ? "Salva no banco de dados" : "Pasta data/guild"}</Badge>
            <span>Exportado em {formatDate(active.exportedAt)}</span>
            {!local && !previous && files.length > 0 && <span>· sem exportação anterior para comparar níveis</span>}
            {local && <span>· ainda não foi salvo: mostra o quadro nesta data. Clique em Salvar para entrar no banco de pontos.</span>}
          </div>
          <BoardViewTabs view={view} onChange={setView} />
          <div className={view === "painel" ? "" : "hidden"}>
            <GuildDashboard board={board} onSelectMember={setSelected} />
          </div>
          {/* A imagem fica montada (escondida no painel) para o "Baixar PNG" e o "Copiar imagem" funcionarem nas duas telas. */}
          <div className={view === "imagem" ? "space-y-2" : "hidden"}>
            <div className="overflow-hidden rounded-xl border border-line">
              <GuildBoardCanvas
                board={board}
                canvasRef={canvasRef}
                onSelectMember={setSelected}
                ariaLabel={`Progresso semanal da guilda ${active.guild}: ${board.totals.guild} pontos no total e ${board.totals.risk} membros em risco.`}
              />
            </div>
          </div>
          <p className="text-xs text-muted">Clique no nome de um membro para ver o histórico dele. Os membros veem este quadro (só leitura) em /guilda/quadro.</p>
          <GuildBankPanel board={board} />
          <MemberHistoryDialog name={selected} board={board} history={history} onClose={() => setSelected(null)} />
        </>
      ) : (
        <Card className="px-6 py-12 text-center">
          <h2 className="text-lg font-medium">Nenhuma exportação encontrada</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Use “Enviar JSON” para mandar a exportação da guilda: ela é salva sozinha. Também dá para colocar o arquivo na pasta{" "}
            <code className="rounded bg-raised px-1.5 py-0.5">data/guild</code> do projeto.
          </p>
        </Card>
      )}
    </div>
  );
}
