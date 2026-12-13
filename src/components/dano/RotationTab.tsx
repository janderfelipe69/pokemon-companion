"use client";

import { useEffect, useState, type Dispatch } from "react";
import { Cherry, Copy, Eraser, Plus, Shield, TriangleAlert, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { DexOption, Indexed } from "@/lib/damageTest/search";
import { analyze, BRUTE_BERRY_PCT, DEBUFF_OPTIONS, type DebuffPct } from "@/lib/damageTest/solver";
import { MAX_SLOTS, parseDmg, smallStatus, toMons, type Action, type DamageState, type Slot } from "@/lib/damageTest/state";
import { AttackRune } from "./AttackRune";
import { PokemonCombobox } from "./PokemonCombobox";
import { RotationResults, type RotationResult, type SmallResult } from "./RotationResults";
import { btnGhost, btnIcon, btnPrimary, inputClass } from "./ui";

type Props = {
  state: DamageState;
  dispatch: Dispatch<Action>;
  index: readonly Indexed[];
  byId: ReadonlyMap<string, DexOption>;
};

export function RotationTab({ state, dispatch, index, byId }: Props) {
  const team = state.teams[state.cur]!;
  const lookup = (id: string | null) => (id ? (byId.get(id) ?? null) : null);
  const nameOf = (s: Slot) => lookup(s.id)?.name ?? s.name;

  // Resultado do último "Montar rotação", com o que existia na tela naquele momento.
  const [result, setResult] = useState<(RotationResult & { sig: string; cur: number }) | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  const signature = JSON.stringify([state.cur, state.teams.map((t) => [t.rune, t.slots.map((s) => [s.id ?? s.name, s.dmg, s.small, s.lure, s.berry, s.debuff])])]);
  const shown = result && result.cur === state.cur ? result : null;
  const stale = shown !== null && shown.sig !== signature;
  const filled = team.slots.filter((s) => nameOf(s).trim()).length;

  const run = () => {
    dispatch({ type: "commit", at: Date.now() });
    // O time é montado duas vezes: com o dano do full combo e (se todos tiverem) com o do small combo.
    const full = analyze(toMons(team.slots, nameOf), team.rune);
    const status = smallStatus(team.slots, nameOf);
    const small: SmallResult = status.kind === "ok" ? { kind: "ok", analysis: analyze(toMons(team.slots, nameOf), team.rune, "small"), usingFull: status.usingFull } : status;
    setResult({ full, small, sig: signature, cur: state.cur });
  };

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-3 text-lg font-semibold">Times</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Escolher time">
          {state.teams.map((t, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === state.cur}
              onClick={() => dispatch({ type: "select-team", index: i })}
              className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${i === state.cur ? "border-gold bg-gold/10 text-gold" : "border-line bg-raised text-muted hover:border-gold/50 hover:text-fg"}`}
            >
              {t.name || "Sem nome"}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="min-w-40 flex-1 text-xs text-muted">
            <span className="mb-1 block">Nome do time</span>
            <input className={`${inputClass} w-full`} value={team.name} maxLength={40} onChange={(e) => dispatch({ type: "rename-team", name: e.target.value })} />
          </label>
          <button type="button" className={btnGhost} onClick={() => dispatch({ type: "new-team" })}>
            <Plus className="size-4" aria-hidden /> Novo time
          </button>
          <button type="button" className={btnGhost} onClick={() => dispatch({ type: "duplicate-team" })}>
            <Copy className="size-4" aria-hidden /> Duplicar
          </button>
          <button
            type="button"
            className={btnGhost}
            disabled={state.teams.length < 2}
            onClick={() => {
              if (!confirmDelete) return setConfirmDelete(true);
              setConfirmDelete(false);
              dispatch({ type: "delete-team" });
            }}
          >
            {confirmDelete ? "Confirmar exclusão" : "Excluir"}
          </button>
        </div>
        <p className="mt-3 text-sm text-muted">Guarde várias variações de time e troque entre elas.</p>
      </Card>

      <AttackRune teamName={team.name} rune={team.rune} dispatch={dispatch} />

      <Card>
        <h2 className="flex items-baseline gap-2 text-lg font-semibold">
          Pokémons <span className="text-sm font-normal text-muted">({filled})</span>
        </h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Coloque quantos pokémons quiser (até {MAX_SLOTS}), todos eficazes na hunt. O app escolhe os <b className="text-fg">6 melhores</b> e a melhor divisão em rotações, separado para o 3x3 e para
          o 2x2x2.
        </p>
        <div className="mb-1 hidden items-center gap-2 px-0.5 text-xs text-muted sm:flex">
          <span className="flex-1">Pokémon (da Pokédex)</span>
          <span className="w-28" title="Dano com todas as skills">Full combo (k)</span>
          <span className="w-28" title="Dano sem a skill mais longa">Small combo (k)</span>
          <span className="w-16 text-center">Lure</span>
          <span className="w-16 text-center">Berry</span>
          <span className="w-36">Debuff</span>
          <span className="w-9" />
        </div>
        <ul className="space-y-2">
          {team.slots.map((s, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 max-sm:border-b max-sm:border-line max-sm:pb-3 sm:flex-nowrap">
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                <PokemonCombobox
                  label={`Pokémon ${i + 1}`}
                  selected={lookup(s.id)}
                  fallbackName={s.name}
                  index={index}
                  onPick={(o) => dispatch({ type: "pick", slot: i, id: o.id, name: o.name })}
                />
              </div>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                aria-label={`Dano do full combo de ${nameOf(s) || `Pokémon ${i + 1}`} (em k)`}
                placeholder="Full (k)"
                className={`${inputClass} w-28`}
                value={s.dmg}
                disabled={!s.id && !s.name}
                onChange={(e) => dispatch({ type: "dmg", slot: i, value: e.target.value })}
                onBlur={() => dispatch({ type: "commit", at: Date.now() })}
              />
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                aria-label={`Dano do small combo de ${nameOf(s) || `Pokémon ${i + 1}`} (em k)`}
                title="Dano sem a skill mais longa (small combo). Vazio = usa o dano do full"
                placeholder="Small (k)"
                className={`${inputClass} w-28 ${parseDmg(s.small) > 0 && parseDmg(s.dmg) > 0 && parseDmg(s.small) > parseDmg(s.dmg) ? "border-red-400/70" : ""}`}
                value={s.small}
                disabled={!s.id && !s.name}
                onChange={(e) => dispatch({ type: "small", slot: i, value: e.target.value })}
              />
              <label className="flex w-16 cursor-pointer items-center justify-center gap-1.5 text-sm text-muted" title="Pokémon que faz o lure (offtank)">
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--color-gold)]"
                  checked={s.lure}
                  onChange={(e) => dispatch({ type: "lure", slot: i, value: e.target.checked })}
                />
                <Shield className="size-4" aria-hidden />
                <span className="sr-only">Faz o lure</span>
              </label>
              <label className="flex w-16 cursor-pointer items-center justify-center gap-1.5 text-sm text-muted" title={`Brute Berry: +${BRUTE_BERRY_PCT}% de dano neste Pokémon`}>
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--color-gold)]"
                  checked={s.berry}
                  disabled={!s.id && !s.name}
                  onChange={(e) => dispatch({ type: "berry", slot: i, value: e.target.checked })}
                />
                <Cherry className="size-4" aria-hidden />
                <span className="sr-only">Usa Brute Berry</span>
              </label>
              <select
                aria-label={`Debuff de dano de ${nameOf(s) || `Pokémon ${i + 1}`}`}
                title="Debuff de dano para hunt em que o Pokémon não bate 2x: -12,5% se bate 1,75x, -25% se bate 1,5x, -50% se bate 1x"
                className={`${inputClass} w-36 px-2`}
                value={s.debuff}
                disabled={!s.id && !s.name}
                onChange={(e) => dispatch({ type: "debuff", slot: i, value: Number(e.target.value) as DebuffPct })}
              >
                <option value={0}>Sem (2x)</option>
                {DEBUFF_OPTIONS.map((o) => (
                  <option key={o.pct} value={o.pct}>{o.hint} ({o.label})</option>
                ))}
              </select>
              <button type="button" className={btnIcon} aria-label={`Remover espaço ${i + 1}`} onClick={() => dispatch({ type: "remove-slot", slot: i })}>
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btnGhost} disabled={team.slots.length >= MAX_SLOTS} onClick={() => dispatch({ type: "add-slot" })}>
            <Plus className="size-4" aria-hidden /> Adicionar
          </button>
          <button type="button" className={btnGhost} onClick={() => dispatch({ type: "clear-list" })}>
            <Eraser className="size-4" aria-hidden /> Limpar lista
          </button>
          <button type="button" className={btnPrimary} onClick={run}>
            Montar rotação
          </button>
        </div>
        <div className="mt-4 space-y-2 text-sm text-muted">
          <p>
            <b className="text-fg">Lista maior que 6:</b> o app testa todas as combinações e mostra, em cada modo, quais 6 entram, como ficam as rotações e quem ficou de fora. Com mais pokémons na
            lista o resultado só melhora (ou fica igual): você não precisa montar vários times para testar.
          </p>
          <p>
            <b className="text-fg">Full combo e Small combo:</b> o app monta o time duas vezes e você escolhe qual ver. No <b className="text-fg">Full</b>, todos entram com o dano do full (todas as
            skills). No <b className="text-fg">Small</b> (hunt mais rápida), quem <b className="text-fg">tanka</b> (marcado como lure) usa o dano do <b className="text-fg">full</b> e quem{" "}
            <b className="text-fg">bate</b> usa o dano do <b className="text-fg">small</b> (sem a skill mais longa): o app escolhe os 3 que tankam e os 3 que batem entre os da lista, e esse time
            pode ser diferente do time do full. Marque como lure quem pode tankar. Quem é lure e não tem small preenchido só entra tankando (com o dano do full); quem não é lure e fica sem small, se bater, entra com o dano do full. Lure, berry, debuff e runa valem para os dois.
          </p>
          <p>
            <b className="text-fg">Lure:</b> marque nos pokémons que fazem o lure (offtank). No 3x3 cada time precisa de pelo menos 1 lure (pode ter mais). No 2x2x2
            cada dupla tem 1 lure + 1 normal. Se marcar mais lures do que times (mais de 3 no 2x2x2), todos os marcados passam a poder ser
            tank e o app escolhe quais entram e a melhor divisão, mesmo que dois fiquem juntos.
          </p>
          <p>
            <b className="text-fg">Berry:</b> simula a <b className="text-fg">Brute Berry</b> (+{BRUTE_BERRY_PCT}% de dano só no pokémon marcado, dura 1 h). Marque em quantos quiser e veja até qual hazard dá para subir antes de
            comprar. Digite o dano <b className="text-fg">sem</b> a berry; o app soma o bônus (junto com o da runa).
          </p>
          <p>
            <b className="text-fg">Debuff:</b> para hunt em que o Pokémon não bate a efetividade máxima (2x), escolha em quanto ele bate:{" "}
            <b className="text-fg">1,75x</b> (-12,5%), <b className="text-fg">1,5x</b> (-25%) ou <b className="text-fg">1x</b> (-50%). O dano é proporcional à efetividade, então o app
            tira essa parte do dano dele e fecha a rotação já com o debuff, para você ver se o dano ainda fecha. Digite o dano normal (o de 2x), como o jogo mostra.
          </p>
          <p>Digite o dano que o jogo mostra para cada pokémon (o histórico em Logs guarda só o do full combo). Os Pokémon e os danos ficam salvos neste navegador: da próxima vez, só atualize os danos.</p>
        </div>
      </Card>

      {shown && stale && (
        <p className="flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/5 px-4 py-3 text-sm" role="status">
          <TriangleAlert className="size-4 shrink-0 text-gold" aria-hidden />
          Você mudou os dados depois do último cálculo. Clique em <b>Montar rotação</b> para atualizar o resultado abaixo.
        </p>
      )}
      {shown && <RotationResults result={shown} lookup={lookup} />}
    </div>
  );
}
