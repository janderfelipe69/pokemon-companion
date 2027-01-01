import { redirect } from "next/navigation";
import { BannerPicker } from "@/components/guild/banner/BannerPicker";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { GUILD_BANNERS, bannerById, bannerImage, unlockLabel } from "@/config/guildBanners";
import { getCurrentMember } from "@/lib/guild/currentMember";
import { GuildSettingsError, getGuildSettings, type GuildSettings } from "@/lib/guild/guildSettings";

export const dynamic = "force-dynamic";

export default async function GuildBannerPage() {
  if (!(await getCurrentMember())) redirect("/guilda"); // o layout mostra a tela de entrada

  let settings: GuildSettings | null = null;
  let problem = "";
  try {
    settings = await getGuildSettings();
  } catch (e) {
    problem = e instanceof GuildSettingsError ? e.message : "Não foi possível carregar o banner da guilda.";
  }
  const current = settings ? bannerById(settings.banner) : undefined;

  return (
    <>
      <PageHeader href="/guilda/banner" title="Banner da guilda" description="O banner que a guilda usa e quais já estão liberados. Os banners liberam conforme a guilda sobe de nível." />
      {problem || !settings || !current ? (
        <Notice tone="error" role="alert">{problem || "Banner indisponível."}</Notice>
      ) : (
        <div className="space-y-8">
          <Card className="flex flex-wrap items-center gap-6 border-gold/30">
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem local pequena e fixa */}
            <img src={bannerImage(current.id)} alt="" width={112} height={112} className="size-28 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gold">Banner em uso</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight">{current.name}</p>
              <p className="mt-1 text-sm text-muted">Guilda no nível <b className="text-fg">{settings.level}</b> · {unlockLabel(current).toLowerCase()}</p>
            </div>
          </Card>
          {(() => {
            const total = GUILD_BANNERS.length;
            const unlocked = GUILD_BANNERS.filter((b) => settings.level >= b.unlock).length;
            const next = Math.min(...GUILD_BANNERS.filter((b) => b.unlock > settings.level).map((b) => b.unlock));
            return (
              <div>
                <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    <b className="tabular-nums">{unlocked}</b> de {total} banners liberados
                  </span>
                  <span className="text-muted">{Number.isFinite(next) ? `Próxima liberação no nível ${next}` : "Todos liberados"}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink" role="progressbar" aria-label="Banners liberados" aria-valuemin={0} aria-valuemax={total} aria-valuenow={unlocked}>
                  <div className="h-full rounded-full bg-gold" style={{ width: `${(unlocked / total) * 100}%` }} />
                </div>
              </div>
            );
          })()}
          <section aria-labelledby="todos-banners">
            <h2 id="todos-banners" className="mb-1 text-xl font-semibold tracking-tight">Todos os banners</h2>
            <p className="mb-4 text-sm text-muted">Só o administrador troca o banner. Os bloqueados liberam quando a guilda chega ao nível indicado.</p>
            <BannerPicker level={settings.level} active={settings.banner} />
          </section>
        </div>
      )}
    </>
  );
}
