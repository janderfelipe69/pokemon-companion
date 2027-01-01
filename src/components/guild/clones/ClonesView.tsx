"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Clock, Crown, SearchX, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { FilterChip } from "@/components/ui/FilterChip";
import { LoadingList } from "@/components/ui/LoadingList";
import { Notice } from "@/components/ui/Notice";
import { RefreshStatus } from "@/components/ui/RefreshStatus";
import { ResultsBar } from "@/components/ui/ResultsBar";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { emptyCloneFilters, filterTeams, sortTeams, vacancies, type CloneFilters, type CloneSort } from "@/lib/guild/cloneView";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { CLONE_DIFFICULTIES, CLONE_NOTE_MAX, CLONE_RESET_TEXT, CLONE_TEAM_SIZE, cloneDifficulty, type CloneDifficultyKey, type CloneTeam } from "@/config/guildClones";

type State = { me: string; myTeamId: number | null; teams: CloneTeam[]; discord: boolean };
type Feedback = { kind: "ok" | "error"; text: string };

const tone: Record<CloneDifficultyKey, "teal" | "gold" | "muted"> = { easy: "teal", medium: "gold", hard: "muted" };
const accent: Record<CloneDifficultyKey, string> = {
  easy: "border-teal/50 bg-teal/10 text-teal",
  medium: "border-gold/50 bg-gold/10 text-gold",
  hard: "border-red-400/50 bg-red-400/10 text-red-300",
};

async function readJson(response: Response) {
  return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

const band: Record<CloneDifficultyKey, string> = { easy: "bg-teal", medium: "bg-gold", hard: "bg-danger" };

function Roster({ team, me }: { team: CloneTeam; me: string }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-1.5 text-sm">
      {Array.from({ length: CLONE_TEAM_SIZE }, (_, i) => {
        const name = team.members[i];
        const leader = name !== undefined && name === team.leader;
        return (
          <li key={i} className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-2 py-1.5 ${name ? (leader ? "border-gold/50 bg-gold/10" : "border-line bg-sunken") : "border-dashed border-line-strong text-muted"}`}>
            {name ? (
              <>
                {leader && <Crown className="size-3.5 shrink-0 text-gold" aria-hidden />}
                <span className="min-w-0">
                  <span className="block truncate font-medium">{name}</span>
                  {(leader || name === me) && <span className="block text-[11px] text-muted">{[leader && "líder", name === me && "você"].filter(Boolean).join(" · ")}</span>}
                </span>
              </>
            ) : (
              "vaga aberta"
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Um time: dificuldade, vagas, líder, integrantes e as ações. */
function TeamPanel({ team, me, children }: { team: CloneTeam; me: string; children?: ReactNode }) {
  const d = cloneDifficulty(team.difficulty);
  const free = vacancies(team);
  return (
    <article className="relative overflow-hidden rounded-2xl border border-line bg-panel p-4 pl-5 shadow-card">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${band[team.difficulty]}`} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">
          {d.label} <span className="text-sm font-normal text-muted">lvl {d.level}</span>
        </h3>
        <Badge tone={team.full ? "teal" : "gold"}>{team.full ? "Time completo" : `${free} ${free === 1 ? "vaga" : "vagas"}`}</Badge>
      </div>
      <p className="mt-0.5 text-sm text-muted">
        Líder: <b className="text-fg">{team.leader}</b> · {team.members.length}/{CLONE_TEAM_SIZE}
      </p>
      {team.note && (
        <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
          <Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words">{team.note}</span>
        </p>
      )}
      <Roster team={team} me={me} />
      {children}
    </article>
  );
}

/** Times para a missão de clones: o líder cria, a galera entra até fechar 4, e o Discord é avisado a cada passo. */
export function ClonesView() {
  const router = useRouter();
  const [state, setState] = useState<State | null>(null);
  const [loadError, setLoadError] = useState("");
  const [difficulty, setDifficulty] = useState<CloneDifficultyKey>("medium");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Feedback | null>(null);
  const [filters, setFilters] = useState<CloneFilters>(emptyCloneFilters);
  const [sort, setSort] = useState<CloneSort>("closing");
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/guild/clones", { cache: "no-store" });
      if (response.status === 401) return router.refresh();
      const data = await readJson(response);
      if (!response.ok) throw new Error(String(data.error || "Não foi possível carregar os times."));
      setState({ me: String(data.me), myTeamId: (data.myTeamId as number | null) ?? null, teams: data.teams as CloneTeam[], discord: data.discord === true });
      setLoadError("");
      setUpdatedAt(Date.now());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Erro ao carregar os times.");
    }
  }, [router]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 20_000);
    return () => window.clearInterval(id);
  }, [load]);

  async function act(body: Record<string, unknown>, success: string) {
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/guild/clones", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await readJson(response);
      if (response.status === 401) router.refresh();
      if (!response.ok) throw new Error(String(data.error || "Não foi possível concluir."));
      setNotice({ kind: "ok", text: success });
      if (body.action === "create") setNote("");
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof Error ? e.message : "Erro ao enviar." });
    } finally {
      await load();
      setBusy(false);
    }
  }

  const mine = state?.teams.find((t) => t.id === state.myTeamId) ?? null;
  // Os filtros valem para a lista; o seu time fica sempre em cima.
  const others = state?.teams.filter((t) => t.id !== state.myTeamId) ?? [];
  const listed = sortTeams(filterTeams(others, filters), sort);
  const patch = (p: Partial<CloneFilters>) => setFilters((f) => ({ ...f, ...p }));
  const clear = () => setFilters(emptyCloneFilters);
  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <>
      <PageHeader href="/guilda" title="Times de clones" description="Monte time de 4 para a missão de clones. Quem cria o time aparece no Discord da guilda; o pessoal entra aqui até fechar, e o horário vocês combinam entre si." />

      <Card className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {CLONE_DIFFICULTIES.map((d) => (
          <span key={d.key}>
            <Badge tone={tone[d.key]}>{d.label}</Badge> <span className="text-muted">lvl {d.level}</span>
          </span>
        ))}
        <span className="text-muted">· Missão só 1 vez por mês por jogador · reseta {CLONE_RESET_TEXT}</span>
      </Card>

      {notice && (
        <Notice tone={notice.kind === "error" ? "error" : "success"} role={notice.kind === "error" ? "alert" : "status"} className="mb-4">
          {notice.text}
        </Notice>
      )}
      {loadError && !state && (
        <Notice tone="error" role="alert">
          {loadError}
        </Notice>
      )}
      {!state && !loadError && <LoadingList label="Carregando os times..." />}

      {state && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <dl className="flex flex-wrap gap-2 text-sm">
              {[
                ["Times com vaga", state.teams.filter((t) => !t.full).length],
                ["Vagas abertas", state.teams.reduce((n, t) => n + vacancies(t), 0)],
                ["Times completos", state.teams.filter((t) => t.full).length],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-line bg-panel px-3.5 py-2">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="text-xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <RefreshStatus updatedAt={updatedAt} onRefresh={() => void refresh()} refreshing={refreshing} stale={loadError !== ""} />
          </div>

          {mine ? (
            <section aria-labelledby="meu-time" className="max-w-xl">
              <h2 id="meu-time" className="mb-3 text-xl font-semibold tracking-tight">Seu time</h2>
              <TeamPanel team={mine} me={state.me}>
                {mine.full ? <p className="mt-3 text-sm text-teal">Time completo! Combinem o horário no Discord.</p> : <p className="mt-3 text-sm text-muted">Esperando entrar mais gente...</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => void act({ action: "leave", teamId: mine.id }, "Você saiu do time.")}>
                    Sair do time
                  </Button>
                  {mine.leader === state.me && (
                    <Button variant="danger" disabled={busy} onClick={() => { if (window.confirm("Cancelar o time? Todo mundo sai dele.")) void act({ action: "cancel", teamId: mine.id }, "Time cancelado."); }}>
                      Cancelar time
                    </Button>
                  )}
                </div>
              </TeamPanel>
            </section>
          ) : (
            <section aria-labelledby="novo-time">
              <h2 id="novo-time" className="mb-3 text-xl font-semibold tracking-tight">Procurar time</h2>
              <Card>
                <p className="mb-3 text-sm text-muted">Escolha a dificuldade. {state.discord ? "Vai aparecer uma mensagem no Discord avisando que você procura time." : "O Discord ainda não está configurado no site, então não vai aparecer mensagem lá."}</p>
                <div role="radiogroup" aria-label="Dificuldade" className="grid gap-2 sm:grid-cols-3">
                  {CLONE_DIFFICULTIES.map((d) => (
                    <button key={d.key} type="button" role="radio" aria-checked={difficulty === d.key} onClick={() => setDifficulty(d.key)} className={`rounded-lg border px-4 py-3 text-left transition-colors ${difficulty === d.key ? accent[d.key] : "border-line bg-raised text-muted hover:text-fg"}`}>
                      <span className="block text-base font-semibold">{d.label}</span>
                      <span className="text-sm">lvl {d.level}</span>
                    </button>
                  ))}
                </div>
                <label className="mt-4 block">
                  <span className="mb-1 block text-xs text-muted">Horário que prefere (opcional)</span>
                  <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={CLONE_NOTE_MAX} placeholder="Ex.: hoje à noite, depois das 20h" className="w-full rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg placeholder:text-muted/60" />
                </label>
                <button type="button" disabled={busy} onClick={() => void act({ action: "create", difficulty, note }, "Time criado! Agora é esperar o pessoal entrar.")} className="mt-4 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:opacity-90 disabled:opacity-40">
                  {busy ? "Criando..." : "Procurar time"}
                </button>
              </Card>
            </section>
          )}

          <section aria-labelledby="times-do-mes" className="space-y-4">
            <h2 id="times-do-mes" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Users className="size-5 text-muted" aria-hidden /> {mine ? "Outros times do mês" : "Times do mês"}
            </h2>
            <FilterBar className="sm:grid-cols-[minmax(0,1fr)_16rem]">
              <SearchField label="Buscar por líder ou integrante" placeholder="Nick" value={filters.query} onChange={(query) => patch({ query })} />
              <SelectField label="Ordenar por" value={sort} onChange={(v) => setSort(v as CloneSort)}>
                <option value="closing">Mais perto de fechar</option>
                <option value="vacancies">Mais vagas</option>
                <option value="difficulty">Dificuldade</option>
                <option value="recent">Mais recentes</option>
              </SelectField>
              <div className="flex flex-wrap gap-2 sm:col-span-2" role="group" aria-label="Filtrar times">
                {([["all", "Todos"], ["open", "Com vaga"], ["full", "Completos"]] as const).map(([id, label]) => (
                  <FilterChip key={id} pressed={filters.availability === id} onClick={() => patch({ availability: id })}>
                    {label}
                  </FilterChip>
                ))}
                <span aria-hidden className="mx-1 hidden w-px bg-line sm:block" />
                {CLONE_DIFFICULTIES.map((d) => (
                  <FilterChip key={d.key} pressed={filters.difficulty === d.key} onClick={() => patch({ difficulty: filters.difficulty === d.key ? "all" : d.key })}>
                    {d.label}
                  </FilterChip>
                ))}
              </div>
            </FilterBar>
            <ResultsBar shown={listed.length} total={others.length} noun="times" />
            {listed.length === 0 ? (
              others.length === 0 ? (
                <EmptyState icon={Users} title={mine ? "Não há outros times neste mês" : "Nenhum time neste mês"} description={mine ? "Os times que os membros criarem aparecem aqui." : "Crie o primeiro no quadro acima."} />
              ) : (
                <EmptyState icon={SearchX} title="Nenhum time com esses filtros" description="Mude a busca ou os filtros." action={<Button onClick={clear}>Limpar filtros</Button>} />
              )
            ) : (
              <div className="grid items-start gap-3 sm:grid-cols-2">
                {listed.map((team) => (
                  <TeamPanel key={team.id} team={team} me={state.me}>
                    {!team.full && (
                      <>
                        <Button variant="primary" className="mt-4 w-full sm:w-auto" disabled={busy || !!mine} onClick={() => void act({ action: "join", teamId: team.id }, "Você entrou no time!")}>
                          Entrar no time
                        </Button>
                        {mine && <p className="mt-2 text-xs text-muted">Você já está em um time neste mês.</p>}
                      </>
                    )}
                  </TeamPanel>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
