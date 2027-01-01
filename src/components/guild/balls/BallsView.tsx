"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, SearchX, Sparkles, Target, Trash2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { LoadingList } from "@/components/ui/LoadingList";
import { Notice as Feedback } from "@/components/ui/Notice";
import { RefreshStatus } from "@/components/ui/RefreshStatus";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { ballSlug, ballTotal, projectDays, shortDate, type BallData, type BallProject } from "@/config/guildBalls";
import { drawBallCard, canvasToPng, loadCardAssets, type CardCapture } from "@/lib/guild/ballsImage";
import { parseBallText } from "@/lib/guild/ballsParse";
import { BallCardCanvas } from "./BallCardCanvas";
import { CaptureForm } from "./CaptureForm";

type Notice = { kind: "ok" | "error"; text: string };
const ghostButton = "inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-fg disabled:opacity-40";
const fmt = (n: number) => n.toLocaleString("pt-BR");
const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const title = (p: BallData) => `${p.shiny ? "Shiny " : ""}${p.pokemon}${p.number ? ` #${p.number}` : ""}`;

async function readJson(response: Response) {
  return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

/**
 * Dados do selo "Capturado" de um projeto. O início só entra se o projeto existia antes da captura
 * (tem mais de uma linha no histórico); projeto que já nasceu capturado não tem "primeiro post".
 */
function cardCapture(p: BallProject): CardCapture | null {
  return p.capture ? { ball: p.capture.ball, spent: p.capture.spent, startedAt: p.history.length > 1 ? p.createdAt : null, capturedAt: p.capture.at } : null;
}

/** "4 dias de projeto (desde 25/10)" ou `null` se não há início registrado. */
function duration(p: BallProject): string | null {
  const c = cardCapture(p);
  const days = c?.startedAt && c.capturedAt ? projectDays(c.startedAt, c.capturedAt) : null;
  return days && c?.startedAt ? `${days} ${days === 1 ? "dia" : "dias"} de projeto (desde ${shortDate(c.startedAt)})` : null;
}

async function renderPng(data: BallData, capture?: CardCapture | null) {
  return canvasToPng(drawBallCard(data, await loadCardAssets(data), undefined, capture ?? null));
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Variação desde a atualização anterior (ou `null` se só houve uma). */
const delta = (p: BallProject) => (p.history.length > 1 ? p.history[0].total - p.history[1].total : null);

function Delta({ value }: { value: number | null }) {
  if (!value) return null;
  return <Badge tone={value > 0 ? "teal" : "muted"}>{value > 0 ? "+" : "−"}{fmt(Math.abs(value))}</Badge>;
}

function ProjectCard({ project: p, onOpen }: { project: BallProject; onOpen: (id: number) => void }) {
  const capture = p.capture;
  return (
    <button type="button" onClick={() => onOpen(p.id)} className={`group rounded-2xl border bg-panel p-3 text-left shadow-card transition-colors hover:bg-raised ${capture ? "border-teal/40 hover:border-teal" : "border-line hover:border-gold/50"}`}>
      <BallCardCanvas data={p} capture={cardCapture(p)} />
      <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
        <span className="font-semibold">{title(p)}</span>
        {capture ? <Badge tone="teal">✓ Capturado</Badge> : <Delta value={delta(p)} />}
      </div>
      <p className="mt-0.5 px-1 text-xs text-muted">
        {capture ? <>Capturado na {capture.ball} ({fmt(capture.spent)} gastas){capture.by ? <> por {capture.by}</> : null} em {when(capture.at)}{duration(p) ? <> · {duration(p)}</> : null}</> : <>{fmt(p.total)} balls · atualizado por {p.updatedBy ?? "?"} em {when(p.updatedAt)}</>}
      </p>
    </button>
  );
}

/** Projetos de balls: cole os dados do jogo, gere a imagem, salve para a guilda (e avise no Discord). */
export function BallsView() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [projects, setProjects] = useState<BallProject[] | null>(null);
  const [discord, setDiscord] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [text, setText] = useState("");
  const [preview, setPreview] = useState<BallData | null>(null);
  const [artMissing, setArtMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"recent" | "balls" | "name">("recent");
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/guild/balls", { cache: "no-store" });
      if (response.status === 401) return router.refresh();
      const data = await readJson(response);
      if (!response.ok) throw new Error(String(data.error || "Não foi possível carregar os projetos."));
      setMe(String(data.me));
      setProjects(data.projects as BallProject[]);
      setDiscord(data.discord === true);
      setLoadError("");
      setUpdatedAt(Date.now());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Erro ao carregar os projetos.");
    }
  }, [router]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(id);
  }, [load]);

  // Se o Pokémon já é um projeto aberto da guilda, salvar vira uma nova atualização dele.
  const existing = useMemo(() => (preview && projects ? projects.find((p) => !p.capture && ballSlug(p) === ballSlug(preview)) ?? null : null), [preview, projects]);
  const open = projects?.find((p) => p.id === openId) ?? null;
  const inRunning = projects?.filter((p) => !p.capture) ?? [];
  const inCaught = projects?.filter((p) => p.capture) ?? [];
  const matches = (p: BallProject) => title(p).toLowerCase().includes(query.trim().toLowerCase());
  const order = (date: (p: BallProject) => string) => (a: BallProject, b: BallProject) =>
    sort === "balls" ? b.total - a.total : sort === "name" ? a.pokemon.localeCompare(b.pokemon, "pt-BR") : Date.parse(date(b)) - Date.parse(date(a));
  const running = inRunning.filter(matches).sort(order((p) => p.updatedAt));
  const caught = inCaught.filter(matches).sort(order((p) => p.capture!.at));

  function generate() {
    const data = parseBallText(text);
    setNotice(null);
    if (!data) {
      setPreview(null);
      return setNotice({ kind: "error", text: "Não achei o Pokémon e as balls nesse texto. Cole como copiou do jogo: o nome na primeira linha e “Ultra Ball: 492” nas seguintes." });
    }
    setArtMissing(false);
    setPreview(data);
  }

  async function save() {
    if (!preview) return;
    setBusy(true);
    setNotice(null);
    try {
      const png = await renderPng(preview);
      const form = new FormData();
      form.append("data", JSON.stringify(preview));
      form.append("image", png, "projeto.png");
      const response = await fetch("/api/guild/balls", { method: "POST", body: form });
      const data = await readJson(response);
      if (response.status === 401) router.refresh();
      if (!response.ok) throw new Error(String(data.error || "Não foi possível salvar."));
      const discordText = data.discord === "sent" ? " e avisei no Discord" : data.discord === "failed" ? ", mas não consegui avisar no Discord agora" : "";
      setNotice({ kind: data.discord === "failed" ? "error" : "ok", text: `Projeto salvo${discordText}!` });
      setText("");
      setPreview(null);
      await load();
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof Error ? e.message : "Erro ao salvar." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(project: BallProject) {
    if (!window.confirm(`Apagar o projeto ${title(project)} e todo o histórico dele?`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/guild/balls", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: project.id }) });
      const data = await readJson(response);
      if (!response.ok) throw new Error(String(data.error || "Não foi possível apagar."));
      setOpenId(null);
      await load();
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof Error ? e.message : "Erro ao apagar." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader href="/guilda" title="Projetos de balls" description="Cole os dados das balls do Pokémon para gerar a imagem. O projeto fica salvo aqui para a guilda acompanhar, e a imagem também vai para o Discord. Quando capturar, é só encerrar o projeto mais abaixo." />

      <section aria-labelledby="novo" className="mb-10">
        <h2 id="novo" className="mb-3 text-xl font-semibold tracking-tight">Atualizar um projeto</h2>
        <Card>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Cole o texto copiado do jogo</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={"Shiny Houndoom #229\nUltra Ball: 492\nMoon Ball: 1.174\n..."} className="min-h-36 w-full resize-y rounded-lg border border-line bg-sunken p-3 font-mono text-xs text-fg placeholder:text-muted/60" />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={generate} disabled={!text.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink hover:opacity-90 disabled:opacity-40">
              <Sparkles className="size-4" aria-hidden /> Gerar imagem
            </button>
          </div>

          {notice && (
            <Feedback tone={notice.kind === "error" ? "error" : "success"} role={notice.kind === "error" ? "alert" : "status"} className="mt-3">
              {notice.text}
            </Feedback>
          )}

          {preview && (
            <div className="mt-5">
              <div className="mx-auto max-w-3xl">
                <BallCardCanvas data={preview} onLoaded={(a) => setArtMissing(!a.sprite && !!preview.number)} />
              </div>
              {artMissing && <p className="mt-2 text-sm text-muted">Não consegui buscar a arte oficial do Pokémon agora. A imagem sai igual, só sem a arte.</p>}
              <p className="mt-3 text-sm text-muted">
                {existing ? <>Esse Pokémon já é um projeto da guilda ({fmt(existing.total)} balls). Salvar vira uma nova atualização.</> : <>Projeto novo: {title(preview)} · {fmt(ballTotal(preview.balls))} balls.</>}{" "}
                {discord ? "A imagem também vai para o Discord." : "O Discord ainda não está configurado: só vai ficar salvo no site."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => void save()} disabled={busy} className="rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:opacity-90 disabled:opacity-40">
                  {busy ? "Salvando..." : "Salvar para a guilda"}
                </button>
                <button type="button" disabled={busy} onClick={() => void renderPng(preview).then((b) => download(b, title(preview)))} className={ghostButton}>
                  <Download className="size-4" aria-hidden /> Baixar imagem
                </button>
              </div>
            </div>
          )}
        </Card>
      </section>

      {projects && <CaptureForm projects={projects} discord={discord} onDone={load} />}

      {projects && projects.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <dl className="flex flex-wrap gap-2">
              {[
                ["Em andamento", fmt(inRunning.length)],
                ["Capturados", fmt(inCaught.length)],
                ["Balls nos projetos abertos", fmt(inRunning.reduce((n, p) => n + p.total, 0))],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-line bg-panel px-3.5 py-2">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="text-xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <RefreshStatus updatedAt={updatedAt} onRefresh={() => void load()} stale={loadError !== ""} />
          </div>
          <FilterBar className="sm:grid-cols-[minmax(0,1fr)_14rem]">
            <SearchField label="Buscar projeto" placeholder="Nome do Pokémon" value={query} onChange={setQuery} />
            <SelectField label="Ordenar por" value={sort} onChange={(v) => setSort(v as typeof sort)}>
              <option value="recent">Mais recentes</option>
              <option value="balls">Mais balls</option>
              <option value="name">Nome</option>
            </SelectField>
          </FilterBar>
        </div>
      )}

      <section aria-labelledby="galeria">
        <h2 id="galeria" className="mb-3 text-xl font-semibold tracking-tight">Projetos em andamento</h2>
        {loadError && !projects && (
          <Feedback tone="error" role="alert">
            {loadError}
          </Feedback>
        )}
        {!projects && !loadError && <LoadingList label="Carregando os projetos..." />}
        {projects && running.length === 0 &&
          (inRunning.length === 0 ? (
            <EmptyState icon={Target} title={projects.length === 0 ? "Nenhum projeto salvo ainda" : "Nenhum projeto em andamento"} description="Gere um projeto no quadro acima." />
          ) : (
            <EmptyState icon={SearchX} title="Nenhum projeto em andamento com esse nome" description="Tente outro nome." action={<Button onClick={() => setQuery("")}>Limpar busca</Button>} />
          ))}
        {running.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{running.map((p) => <ProjectCard key={p.id} project={p} onOpen={setOpenId} />)}</div>}
      </section>

      {caught.length > 0 && (
        <section aria-labelledby="capturados" className="mt-10">
          <h2 id="capturados" className="mb-3 flex items-baseline gap-2 text-xl font-semibold tracking-tight">
            Capturados <span className="text-sm font-normal tabular-nums text-muted">{caught.length}</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">{caught.map((p) => <ProjectCard key={p.id} project={p} onOpen={setOpenId} />)}</div>
        </section>
      )}

      <Dialog open={!!open} onClose={() => setOpenId(null)} title={open ? title(open) : "Projeto"} size="wide">
        {open && (
          <div className="p-5 pr-14">
            <h2 className="text-xl font-semibold">{title(open)}</h2>
            <p className="mt-1 text-sm text-muted">
              Aberto por {open.createdBy ?? "?"} · {fmt(open.total)} balls
              {open.capture && <> · <span className="text-teal">capturado na {open.capture.ball} ({fmt(open.capture.spent)} gastas) em {when(open.capture.at)}{duration(open) ? ` · ${duration(open)}` : ""}</span></>}
            </p>
            <div className="mt-4">
              <BallCardCanvas data={open} capture={cardCapture(open)} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => void renderPng(open, cardCapture(open)).then((b) => download(b, title(open)))} className={ghostButton}>
                <Download className="size-4" aria-hidden /> Baixar imagem
              </button>
              {open.createdBy === me && (
                <button type="button" disabled={busy} onClick={() => void remove(open)} className={`${ghostButton} hover:!text-red-300`}>
                  <Trash2 className="size-4" aria-hidden /> Apagar projeto
                </button>
              )}
            </div>
            <h3 className="mb-2 mt-6 flex items-center gap-2 text-sm font-semibold"><TrendingUp className="size-4 text-muted" aria-hidden /> Histórico de atualizações</h3>
            <ul className="space-y-1 text-sm">
              {open.history.map((h, i) => {
                const prev = open.history[i + 1];
                return (
                  <li key={`${h.at}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line bg-raised px-3 py-1.5">
                    <span className="font-medium">{fmt(h.total)}</span>
                    {prev && <Delta value={h.total - prev.total} />}
                    <span className="text-muted">{h.by ?? "?"} · {when(h.at)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Dialog>
    </>
  );
}
