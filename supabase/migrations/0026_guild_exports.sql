-- Exportações da guilda salvas pelo painel (botão "Salvar" em /quadro-guilda).
-- Rode DEPOIS dos anteriores. Seguro para executar mais de uma vez.
-- Na Vercel o disco é somente leitura, então o site não consegue gravar JSON na pasta data/guild:
-- as exportações salvas pelo painel ficam aqui e são somadas às da pasta no quadro e no banco de pontos.
-- Uma linha por guilda + momento da exportação. Só o servidor do site (service role) lê e escreve.

create table if not exists public.guild_exports (
  guild       text        not null check (char_length(guild) between 1 and 80),
  exported_at text        not null check (exported_at ~ '^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$'),
  data        jsonb       not null,
  created_at  timestamptz not null default now(),
  primary key (guild, exported_at)
);

create index if not exists guild_exports_exported_at_idx on public.guild_exports (exported_at desc);

alter table public.guild_exports enable row level security;

notify pgrst, 'reload schema';
