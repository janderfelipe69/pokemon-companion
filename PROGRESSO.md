# Pokémon Companion — Progresso

## Etapa 1 — Estrutura visual inicial (concluída)

### O que foi feito
- Projeto criado do zero com Next.js (App Router), TypeScript e Tailwind CSS v4.
- Tema escuro com paleta definida em `src/app/globals.css` (tokens: `ink`, `panel`, `raised`, `line`, `fg`, `muted`, `gold`, `teal`).
- Menu lateral fixo no desktop e em gaveta no celular, com ícones e nomes.
- Dashboard com identidade do projeto, aviso de desenvolvimento, cards de resumo (marcados como "Exemplo") e atalhos.
- Páginas das 7 seções e da Administração, todas com mensagem de "em breve".
- Única dependência extra: `lucide-react` (ícones).
- Fonte do sistema (sem download externo).

### Arquivos principais
- `src/config/navigation.ts` — lista única dos itens de menu (edite aqui para adicionar seções).
- `src/components/layout/` — `AppShell`, `Sidebar`, `Header`, `Logo`.
- `src/components/ui/` — `Card`, `Badge`, `StatCard`, `ShortcutCard`, `PageHeader`, `PlaceholderPage`.
- `src/app/page.tsx` — Dashboard.
- `src/app/{pokedex,tiers,drops,pokelog,rotas-farm,montador-times,admin}/page.tsx` — páginas provisórias.

### Comandos
```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção
npm run lint     # checagem de tipos (tsc)
```

### Verificação feita
- `tsc --noEmit` e `next build` sem erros.
- Todas as 8 rotas retornam HTTP 200 no servidor de desenvolvimento.
- Não foi feita inspeção visual em navegador.

### Fora do escopo (não implementado)
Banco de dados, login, CRUD, importação, rotas de farm reais, cálculo de times.

### Próximo passo sugerido
Implementar a Pokédex: definir o formato dos dados de Pokémon e criar a listagem com busca e página de detalhes.

---

## Etapa 2 — Pokédex visual e estrutura dos dados (concluída)

### O que foi feito
- Modelo tipado `Pokemon` com ID único, nome, variante, tipos defensivos, tipos ofensivos (independentes), tier, valor estimado e observações (os três últimos opcionais).
- Dados de demonstração em arquivo separado, com 12 Pokémon fictícios (nomes terminados em "Demo"), marcados com `isDemo` e com selo "Demo" no card.
- Pokédex com cards (nome, variante, tipos de defesa e de ataque), busca por nome (ignora acentos e maiúsculas), filtro por tipo defensivo, filtro por tipo ofensivo e contador de resultados.
- Estado vazio com botão "Limpar busca e filtros".
- Nenhuma dependência nova. Nenhuma outra página foi alterada.

### Arquivos criados
- `src/types/pokemon.ts` — tipos `Pokemon`, `PokemonType`, `TalentDrop` e lista `POKEMON_TYPES`.
- `src/data/demoPokemon.ts` — dados de demonstração.
- `src/config/pokemonTypes.ts` — nome em português e cor de cada tipo.
- `src/lib/pokemonFilters.ts` — lógica de busca e filtros (função pura).
- `src/components/pokedex/` — `PokedexBrowser`, `PokemonCard`, `TypeBadge`, `TypeSelect`.
- `src/components/ui/EmptyState.tsx` — estado vazio reutilizável.

### Arquivo modificado
- `src/app/pokedex/page.tsx` — agora usa a listagem no lugar do aviso "em breve".

### Preparado, mas não implementado
- `tier` e `estimatedValue` existem no modelo, mas ainda não aparecem na interface.
- `talentDrops` (item e quantidade) está tipado e reservado para a etapa de drops.

### Verificação feita
- `npm run lint` e `npm run build` sem erros.
- Lógica de filtros testada com casos de busca, acentos, filtros combinados e resultado vazio.
- As 8 rotas retornam HTTP 200 e a página da Pokédex renderiza os dados de demonstração.
- Não foi feita inspeção visual em navegador.

### Pendente
- Dados reais de Pokémon (nenhum foi inventado como oficial).
- Exibição de tier e valor, página de detalhes, imagens e ordenação.
- Tiers e valores, drops de talentos, Pokélog, rotas de farm, montador de times, banco de dados e administração.

### Próximo passo recomendado
Etapa 3: definir a origem dos dados reais (arquivo, planilha ou banco) e implementar a página de Tiers e valores, reaproveitando o modelo e o `EmptyState`.

---

## Etapa 3 — Tiers e importação da lista (concluída)

### Formato da fonte
3 colunas (separadas por tabulação): **Nome, Tier, Tipo**. Há um único tipo por Pokémon, sem distinção entre defensivo e ofensivo. Por isso o tipo foi guardado em `listedType` e **não** foi copiado para `defensiveTypes`/`offensiveTypes` (que ficam vazios nos registros importados).

### O que foi feito
- `Tier` com exatamente as 11 categorias (T1–T7, Super Rare, Ultra Rare, Legendary, Mythic). Tier não definido = `null`, mostrado em categoria própria.
- Lista original gravada em `src/data/pokemonSource.ts` (texto, uma linha por registro). Para atualizar, edite esse texto.
- Parser com validação (`src/lib/importPokemon.ts`): nome preservado em `sourceName`; "Shiny" e "Mega" também viram `variant`; `?` e vazio viram `null`; anomalias vão para `importIssues`.
- Página Tiers e valores: contagem por tier (clicável como filtro), busca, filtro por tier e por tipo, ordem da lista ou A–Z, seções recolhíveis, categoria "Tier não definido" e estado vazio.
- Cores dos tiers centralizadas em `src/config/tiers.ts` (não são cores oficiais).
- Pokédex da Etapa 2 continua com os dados de demonstração e não foi alterada.

### Arquivos
Criados: `src/data/pokemonSource.ts`, `src/data/pokemon.ts`, `src/lib/importPokemon.ts`, `src/lib/tierFilters.ts`, `src/config/tiers.ts`, `src/components/tiers/TiersBrowser.tsx`.
Modificados: `src/types/pokemon.ts` (Tier, `tier`, `sourceName`, `listedType`), `src/lib/pokemonFilters.ts` (`normalize` exportada), `src/app/tiers/page.tsx`.

### Contagens (854 registros)
- Tier definido: 796. Sem tier: 58.
- T1 89, T2 119, T3 112, T4 149, T5 157, T6 84, T7 18, Super Rare 32, Ultra Rare 15, Legendary 18, Mythic 3.
- Sem tipo: 60. Com tier **ou** tipo indefinido (para revisão): 66.
- 423 Shiny e 5 Mega.

### Para revisão
- Campo vazio (e não "?"): Audino (tipo), Shiny Audino (tier e tipo).
- Tier definido e tipo "?": Shiny Smeargle, Volbeat, Shiny Volbeat, Illumise, Shiny Illumise, Gulpin, Shiny Gulpin (e Audino, tipo vazio).
- Tipo definido e tier "?": Shinx, Shiny Shinx, Luxio, Shiny Luxio, Lopuny, Shiny Lopuny.
- "Lopuny" parece erro de digitação de outro nome; foi mantido como está na fonte.
- Os demais 52 registros têm tier e tipo "?" (lendários, fósseis e outros).

### Verificação
`npm run lint` e `npm run build` sem erros; 8 rotas com HTTP 200; IDs únicos (854); soma por tier confere com o total.

### Pendente / próximo passo
Preços e valores, drops de talentos, Pokélog, rotas de farm, montador de times, banco de dados, administração. Próximo passo sugerido: Etapa de valores (preço por Pokémon), reaproveitando `estimatedValue`.

---

## Etapa 4 — Preços em KK e R$ (concluída)

### O que foi feito
- Dois preços independentes por Pokémon: `priceKk` e `priceBrl`. Nada é convertido de um para o outro.
- Representação: **texto decimal canônico** (ex.: `"1500"`, `"2.5"`), sem ponto flutuante e sem limite prático de tamanho. KK aceita até 4 casas decimais e R$ até 2; até 15 dígitos inteiros.
- `null` = não definido (exibido como "Não definido"). `"0"` é um preço cadastrado e é diferente de ausente.
- Preços ficam em arquivo próprio, `src/data/prices.ts`, indexados pelo ID. **Está vazio**: a lista original não traz preços e nenhum foi inventado.
- `estimatedValue` (número sem moeda, nunca usado) foi removido do modelo e substituído pelos dois campos.
- Nova aba "Tabela de valores" em `/tiers/valores` (a aba "Por tier" é a página anterior). Colunas: nome e variante, tier, tipo, KK e R$. Em celular, cada linha vira um cartão.
- Busca, filtro por tier e por tipo, filtro Todos / Somente com preço / Somente sem preço, ordenação (lista, A–Z, KK, R$), direção crescente/decrescente para KK e R$, e contadores (com preço, sem preço, com KK, com R$). Preço não definido fica sempre no fim.
- Funções reutilizáveis: `formatKk`, `formatBrl`, `parsePrice`, `compareDecimal` (`src/lib/money.ts`) e `updatePrices`, `applyPrices` (`src/lib/prices.ts`).

### Edição: limitação importante
`updatePrices(prices, knownIds, id, { kk, brl })` valida o ID e os valores e devolve um **novo mapa em memória**; ela **não grava nada**. Só lê `kk` e `brl`, então não consegue alterar nome, tier ou tipo. Se qualquer valor for inválido, nada muda. **Não há botão de edição** e **nada é persistente**: sem banco de dados e sem login, qualquer alteração se perderia ao recarregar. Por enquanto, preços só entram editando `src/data/prices.ts` à mão.

### Arquivos
Criados: `src/lib/money.ts`, `src/lib/prices.ts`, `src/lib/priceFilters.ts`, `src/data/prices.ts`, `src/components/tiers/PricesBrowser.tsx`, `src/components/tiers/TiersTabs.tsx`, `src/app/tiers/valores/page.tsx`.
Modificados: `src/types/pokemon.ts` (tipos de preço, remoção de `estimatedValue`), `src/data/pokemon.ts` (exporta `pokemonWithPrices`), `src/lib/tierFilters.ts` (exporta `compareByName`), `src/app/tiers/page.tsx` (abas e texto).
Preservados sem alteração: os 854 registros, `pokemonSource.ts` e o importador (incluindo os 66 registros em revisão), a Pokédex e as demais páginas.

### Verificação
`npm run lint` e `npm run build` sem erros; 9 rotas com HTTP 200; 854 linhas na tabela. Lógica testada com preços sintéticos (não gravados): validação, zero diferente de ausente, ordenação crescente/decrescente, filtros, contadores, e nome/tier/tipo intactos após atualizar preços.

### Pendente / próximo passo
Banco de dados e autenticação, e então a área de administração para cadastrar preços. Depois: drops de talentos, Pokélog, rotas de farm, montador de times.

---

## Etapa 5 — Preparação do Supabase (concluída no código; conexão depende de você)

**O banco NÃO está conectado nem populado.** Os passos manuais estão em `supabase/README.md`. Sem as variáveis de ambiente, o site usa os arquivos do projeto, como antes.

### O que foi feito
- Esquema SQL com RLS: `supabase/migrations/0001_schema.sql` (tabelas `pokemon`, `tiers`, `pokemon_types`, tipos defensivos e ofensivos separados, `talent_items`, `pokemon_talent_drops`, `admin_users`, função `is_admin()`).
- Preço `NULL` = não definido; `0` = preço zero. Origem da importação preservada (`source_name`, `source_tier_raw`, `source_type_raw`, `source_line`, `review_notes`); `is_incomplete` calculada.
- Importação: `npm run db:seed:generate` gera `supabase/seed/0002_pokemon.sql` (854 registros). Idempotente: não duplica e não sobrescreve edições. Sem chaves secretas (o SQL é colado no SQL Editor).
- Cliente: `@supabase/supabase-js` (única dependência nova), `src/lib/supabase/{config,client,catalog}.ts`. Só chave pública; `service_role` nunca é usada.
- `getCatalog()` lê do Supabase e usa os arquivos do projeto se não houver configuração, se houver erro ou se a tabela estiver vazia. Páginas Tiers e Tabela de valores passam a usá-la (revalidam a cada 60 s) e informam a fonte dos dados. O visual não mudou.
- `.env.example` criado e `.gitignore` protege `.env*`.
- O parser agora guarda a origem de cada linha (`source` no modelo).

### Testes executados
- `npm run lint` e `npm run build` sem erros; 9 rotas HTTP 200.
- SQL em PostgreSQL 16 local (com `auth` e papéis simulados): esquema 2x e seed 2x sem erro e sem duplicar (854); 11 tiers e 18 tipos.
- RLS: visitante só lê e não vê `admin_users`; usuário comum não escreve nem se torna admin; admin edita; tier inválido e preço negativo rejeitados; tiers e `admin_users` não editáveis pela API; zero diferente de nulo; re-seed preserva edições; exclusão em cascata funciona.
- Cliente contra um servidor simulado do PostgREST (não é o Supabase real): leitura paginada (1854 linhas em 2 requisições), 854/854 idênticos aos arquivos, preços convertidos sem perda, valores inválidos viram nulo, fallback com servidor inacessível e sem variáveis.
- **Não testado**: conexão com um projeto Supabase real e login (não há credenciais).

### Pendente
Seus passos manuais (criar projeto, rodar os dois SQL, preencher `.env.local`, criar o administrador). Depois: login, área administrativa protegida (editar preços, tiers, tipos, observações), cadastro de drops, publicação, Pokélog, rotas de farm, montador de times. A Pokédex segue com dados de demonstração.

---

## Etapa 6 — Pokédex integrada aos dados reais (concluída)

### Fontes de dados
- **Registro, tier, preços e tipo ofensivo:** os mesmos 854 registros de Tiers e Valores (`getCatalog()`), sem segunda lista. A Pokédex só lê; nada é copiado nem alterado.
- **Tipos ofensivos das skills:** `listedType` do registro (ou `offensiveTypes`, se o banco tiver vários). Nunca deduzidos da tipagem original.
- **Tipos originais:** `src/data/pokedexReference.ts`, gerado de dados estruturados do PokéAPI (CSV oficial no GitHub). Separado do campo de Tiers e Valores.
- **Imagens:** PokeAPI/sprites (`official-artwork`; `showdown` como alternativa, ainda não necessária). URLs montadas a partir de IDs, sem requisição por card. Base configurável em `src/config/images.ts`.

### Associação (exata, sem comparar nomes soltos)
ID do registro (sem o prefixo `shiny-`) → espécie do PokéAPI (normalização fixa + 2 exceções explícitas: Nidoran fêmea/macho) → forma padrão da espécie, ou `<espécie>-mega` para Mega → tipos e imagem dessa forma. Shiny usa os tipos da forma e a imagem `shiny/` correspondente; **nunca** cai para a imagem normal.

### O que foi feito
- Pokédex em grade de cards (imagem, nome, variante, tipos originais, tipos ofensivos das skills, tier e preços quando existem), com esqueleto de carregamento, fallback de imagem e "Mostrar mais" (48 por vez).
- Busca por nome (sem acento/maiúsculas, inclui "Shiny"/"Mega") e filtros combináveis: tipo original, tipo ofensivo, tier (inclui "não definido") e variante (lida dos dados). Botão para limpar e contador de resultados.
- Ficha detalhada em janela modal (`Dialog`, `<dialog>` nativo), com seção de pendências do registro e fácil de estender (nova `<Section>`).
- `src/data/pokedexOverrides.ts` (vazio): corrige/completa tipos e imagem por ID de registro, para Pokémon customizados do servidor.
- Removidos: dados de demonstração, `isDemo` e o filtro antigo da Pokédex.
- Nenhuma alteração no banco, nas migrações ou em Tiers e Valores.

### Arquivos
Criados: `src/types/pokedex.ts`, `src/data/pokedexReference.ts` (gerado), `src/data/pokedexOverrides.ts`, `src/config/images.ts`, `src/lib/pokedex.ts`, `src/lib/pokedexFilters.ts`, `src/components/ui/Dialog.tsx`, `src/components/pokedex/{PokemonImage,TypeGroup,PokemonDetail}.tsx`, `src/components/tiers/TierLabel.tsx`, `scripts/generate-pokedex-reference.ts`, `scripts/check-pokedex.ts`.
Reescritos: `src/app/pokedex/page.tsx`, `src/components/pokedex/{PokedexBrowser,PokemonCard}.tsx`.
Modificados: `src/types/pokemon.ts`, `src/lib/pokemonFilters.ts` (só `normalize`), `package.json` (scripts `pokedex:generate` e `check:pokedex`).
Removido: `src/data/demoPokemon.ts`.

### Comandos
- `npm run check:pokedex`: 12 verificações de integridade.
- `npm run pokedex:generate`: regenera `pokedexReference.ts` (precisa de internet). Rode após mudar a lista de Pokémon.

### Resultado da integração
- 854 registros (423 Shiny, 5 Mega, 426 normais); 430 de 431 formas resolvidas.
- **Pendentes (2 registros):** `Lopuny` e `Shiny Lopuny`: o nome não existe no PokéAPI (provável erro de digitação). Ficam com tipos originais "Indisponível" e sem imagem. Correção: ajustar o nome em `pokemonSource.ts` (e rodar `pokedex:generate`) ou adicionar `"lopuny": { originalTypes: [...], imageUrl: "..." }` em `pokedexOverrides.ts` com os dados corretos.
- Todas as outras 852 imagens distintas foram verificadas (HTTP 200, `image/*`); nenhuma variante Shiny/Mega ficou sem imagem.

### Testes
- `npm run lint`, `npm run build` e `check:pokedex` (12/12) sem erros; 9 rotas com HTTP 200; sem erros no log do servidor; Tiers e Valores com 854 linhas e contagens iguais.
- Imagens do Shiny Blaziken e da Mega Clefable conferidas visualmente.
- **Não testado em navegador** (não há navegador no ambiente): cliques, janela de detalhes, filtros na tela, layout em celular e console do navegador. A lógica por trás (busca, filtros, associação) está coberta pelo script.

### Aviso de uso das imagens
O repositório PokeAPI/sprites não traz licença para as imagens; as artes são da Nintendo, Game Freak e The Pokémon Company. O site mostra aviso e atribuição e deve ser usado sem fins comerciais. Se o site for monetizado, o uso das imagens pode exigir autorização (consulte um profissional). A fonte pode ser trocada em `src/config/images.ts`.

### Limitações
- Imagens vêm de `raw.githubusercontent.com` (ok para projeto pequeno; não é um CDN com garantia). ~133 KB por imagem, carregadas sob demanda.
- Tipagem original reflete os dados atuais do PokéAPI.
- Filtro de tipo original não tem opção "indisponível".

### Próximo passo sugerido
Login e área administrativa (editar preços, tiers, tipos e observações), com a edição de `pokedexOverrides` possivelmente movida para o banco.

---

## Etapa 7 — Página Guilda (imagem do progresso semanal) (concluída)

### O que foi feito
- Nova página **/guilda** (item "Guilda" no menu): monta no navegador a imagem de progresso semanal da guilda a partir do JSON exportado do jogo. É a mesma imagem da skill `daylis-guild`, agora desenhada em `<canvas>` (2x, nítida).
- **JSON direto da pasta:** a página lê `data/guild/*.json` a cada acesso e mostra a exportação mais recente. Um JSON novo na pasta aparece ao recarregar. Seletor para abrir dias anteriores.
- A exportação imediatamente anterior da pasta é usada para mostrar variação de nível (+N / -N) e quem entrou ou saiu da guilda.
- Botões: **Baixar PNG**, **Copiar imagem** (para colar no Discord/WhatsApp), **Enviar JSON** (vê a imagem sem salvar nada) e, só para quem está logado na Administração, **Salvar na pasta** (grava o JSON enviado em `data/guild`).
- Tudo em **pontos**: nenhum valor de saldo aparece na imagem. 300 de doação = 1 ponto (arredondado para baixo; o resto é ignorado).

### Regras (um só lugar: `src/lib/guild/board.ts`, constante `GUILD_RULES`)
Meta 60 pontos; máximo semanal de pontos de diárias 168 (42 x 4: escala da barra e destaque dourado); barra de doações em escala de 44 pontos; em risco abaixo de 50% da meta.

### Arquivos
Criados: `src/lib/guild/{types,parse,board,render,files}.ts`, `src/components/guild/GuildBoard.tsx`, `src/app/guilda/page.tsx`, `src/app/api/admin/guild/route.ts`, `public/guild/emblem.png`, `data/guild/` (JSON de exemplo e `LEIA-ME.md`).
Modificados: `src/config/navigation.ts` (item no menu), `next.config.ts` (`outputFileTracingIncludes` para levar `data/guild` no build serverless).

### Limitações
- "Salvar na pasta" só grava onde o disco é gravável (local / servidor próprio). Em hospedagem de disco somente leitura (ex.: Vercel) ele avisa o erro; nesse caso coloque o arquivo em `data/guild` e publique de novo.
- A pasta `data/guild` vai para o repositório: se o repositório for público, nomes e doações dos membros ficam públicos.
- Apenas o formato JSON (com `points`). O CSV antigo (`dailiesCompleted`) não é lido pelo site.

### Verificação
- Módulos de cálculo e desenho checados com `tsc --strict`; totais conferidos contra o script Python com o JSON real (798 / 216 / 1014 / 56% / 11 em risco).
- Componente testado em Chromium (Playwright): desenho, emblema, PNG baixado, envio de JSON válido/inválido, seletor, botão salvar só com admin.
- Leitura da pasta testada em Node: ordenação, arquivos quebrados ignorados com aviso, duplicado recusado, nome de arquivo sanitizado.
- **Não testado:** `npm run build` com Next real e o visual com Tailwind (sem `node_modules`/rede no ambiente de teste). Rode `npm run lint` e `npm run build` localmente.

---

## Etapa 8 — Guilda restrita ao administrador (concluída no código; teste local pendente)

### O que foi feito
- **/guilda** agora exige a sessão de administrador. Sem login, a página mostra só o formulário de senha da Administração e **não lê `data/guild` nem envia dados da guilda ao navegador**. Depois de entrar, a página recarrega já com a guilda. A página também ganhou `noindex`.
- O item **Guilda** do menu (`adminOnly: true` em `src/config/navigation.ts`) só aparece para quem está logado; o atalho também sai do Dashboard. Isso é só visual: a proteção real é no servidor.
- `POST /api/admin/guild` (salvar JSON na pasta) já exigia admin e continua igual.

### Arquivos modificados
`src/app/guilda/page.tsx`, `src/config/navigation.ts`, `src/components/layout/{AppShell,Sidebar}.tsx`, `src/app/page.tsx`.

### Verificação
`tsc --noEmit` sem erros. `npm run build` e o teste no navegador devem ser feitos localmente (ver checklist na conversa).

---

## Etapa 9 — Pokédex global e cadastro simplificado (concluída no código; teste local pendente)

### O que foi feito
- **Pokédex global** (aba no cadastro do admin): todas as formas do PokéAPI (espécies, Mega, Primal, Alolan, Galarian, Hisuian, Paldean) com número, tipos originais e evoluções. Fica separada do catálogo do site: só o que você adiciona é publicado.
- **Cadastro simplificado:** escolhe o Pokémon na global e abre a janela já preenchida. Nome, ID, variante, número, tipos oficiais, evolução e imagem são automáticos. Normal/Shiny é um botão. Você preenche só tier, preços individuais (opcionais), tipos ofensivos (máx. 2), item de evolução (opcional), Pokélog e observações. Removidos: nível no jogo e tipo/categoria.
- **Aba "Meu catálogo":** lista com busca, miniatura e botão Editar (nome, ID e variante dos registros existentes são preservados).
- **Pokédex pública** agora usa número, imagem, tipos e evolução gravados no banco para Pokémon que não estão em `pokedexReference.ts` (os 854 atuais continuam iguais).

### Passo manual (uma vez, com internet)
`npm run dex:global` gera `src/data/globalDex.ts` com todos os Pokémon. Sem isso, a global usa só as formas de `pokedexReference.ts` (lista parcial, sem evoluções). Faça commit do arquivo gerado.

### Arquivos
Criados: `scripts/{global-dex-builder,generate-global-dex}.ts`, `src/types/globalDex.ts`, `src/data/globalDex.ts` (gerado), `src/lib/globalDex.ts`, `src/components/admin/{types.ts,GlobalDexBrowser.tsx,PokemonForm.tsx}`.
Reescrito: `src/components/admin/PokemonManager.tsx`.
Modificados: `src/types/pokemon.ts`, `src/lib/supabase/catalog.ts`, `src/lib/pokedex.ts`, `src/components/pokedex/PokemonDetail.tsx`, `package.json` (script `dex:global`).

### Verificação
`tsc --noEmit` e `check:pokedex` (12/12) sem erros. Construtor da global testado com dados de exemplo (regionais, Mega, evoluções exclusivas de forma regional). Interface testada em Chromium com servidor simulado: busca, formulário, Shiny, forma regional, edição, payload enviado. **Não verificado:** visual com Tailwind e `npm run build` (sem Next/Tailwind para Linux no ambiente).

## Boosts da guilda: nível por tipo
- Em **Meus boosts**, cada tipo marcado ganha uma linha com os níveis Novice, Elemental, Common, Enhanced, Potent e Advanced. Ao marcar um tipo vem só **Advanced**; dá para somar outros (ex.: Ghost = Potent + Advanced). Sempre fica pelo menos um nível por tipo. Atalhos "Todos: Só Advanced / Potent + Advanced / Todos os níveis".
- Em **Drops do boss**, os nomes aparecem em cada linha de stone (ex.: "Potent Ghost"), só de quem quer aquele nível.
- Banco: `supabase/migrations/0010_guild_boost_tiers.sql` (coluna `tiers` + função `save_guild_tier_wants`). Rodar no SQL Editor **antes** de publicar o código novo.
- A API agora usa `{ wants: [{ type, tiers }] }` no lugar de `{ types: [] }` (`/api/guild/wants`, `/api/guild/session`, `/api/guild/overview`, `/api/admin/guild-members`).
- Editor de membro do admin usa o mesmo seletor.

## Boosts da guilda: plano de trocas
- Em **Drops do boss**, quem está logado cola o log (ou clica em **Colar**) e **Publica meus drops**. O drop vale até **3h da manhã (Brasília)** seguinte e some sozinho, junto com o dos outros da mesma rodada (`src/lib/guild/boostRound.ts`). Publicar de novo substitui o anterior; dá para **retirar meu drop**.
- O site monta o **Plano de trocas** só com quem publicou: cada pessoa vê o que **recebe**, o que **entrega** (e para quem) e o que **fica com ela**, com botão **copiar meu plano**. Sem confirmação; atualiza a cada 30s. Sem ninguém publicado, mostra "Aguardando o próximo boss (domingo às 21:30)".
- Regras (`src/lib/guild/boostTrades.ts`, `planTrades`): 1) quem dropou o que quer, fica; 2) o resto vai para quem quer aquele tipo e nível, sempre para quem está com menos stones; 3) as mais fortes primeiro; o que ninguém quer vai para **Sobrou**.
- **Visual:** a janela da guilda é larga (duas colunas no computador, tela cheia no celular). Em Meus boosts, tipos à esquerda e níveis à direita; em Drops do boss, o seu drop à esquerda e o plano à direita. As colunas dependem da largura da janela (container queries), então o editor do admin continua em uma coluna.
- **Discord (opcional):** com `DISCORD_WEBHOOK_URL` configurada, o site posta o plano completo numa mensagem (embed) na primeira publicação da rodada e **edita a mesma** nas seguintes (plano grande vira mais de uma mensagem). Botão **Atualizar no Discord** (no máximo a cada 15s). Menções são bloqueadas e nicks são escapados. Falha no Discord nunca atrapalha a publicação. Código: `src/lib/guild/discord.ts`.
- Banco: `0011_guild_boost_drops.sql` e `0012_guild_discord_rounds.sql`. API: `/api/guild/drops` (GET público; PUT/DELETE de quem está logado) e `/api/guild/discord` (POST de quem está logado).
- No canal do Discord, para só cargos escreverem: negar "Enviar mensagens" ao @everyone e liberar no cargo desejado. Webhook posta mesmo assim.

---

## Boosts da guilda: plano de trocas ao vivo (trocas fixas + "Já troquei")
- **Trocas fixas:** quando alguém publica, o site aponta cada stone **inteira** para uma única pessoa que a quer (a que está com menos poder; as mais fortes primeiro) e grava no banco (`guild_boost_transfers`, migração `0022_guild_boost_transfers.sql`). Depois de apontada, **nada é recalculado nem dividido**: quem publica depois só recebe o que sobrou ou o que ainda não tinha dono. Lógica pura em `reconcileTransfers` / `buildPlan` (`src/lib/guild/boostTrades.ts`); persistência em `reconcileRound` (`boostData.ts`), chamada ao publicar, retirar e ao mudar o que se quer.
- **Quando uma troca sai:** só se deixou de fazer sentido (o dono retirou o drop, o destino não quer mais, ou a quantidade publicada diminuiu) e **nunca** se já foi marcada como feita. Nesse caso a stone vai inteira para outra pessoa que a queira.
- **"Já troquei":** em cada linha do plano, quem entrega ou quem recebe marca/desmarca (`PATCH /api/guild/transfers`). Todos veem "✓ trocado", o contador de trocadas e, no Discord, ✅.
- **Tempo real:** a tela escuta `guild_boost_drops`, `guild_boost_wants` e `guild_boost_transfers` (migração `0021_guild_realtime.sql` + a 0022). Sem tempo real, polling de 8 s. Selo "Ao vivo", feed de atividade, aviso "Seu plano mudou" (agora = coisas novas para você), destaque das linhas que envolvem você, "Ainda não publicaram" e, nas sobras, quem ainda pode pegar.
- **Discord:** usa as trocas guardadas (✅ nas feitas), bloco "⏳ Ainda não publicaram", atualiza ao publicar, mudar o que quer ou marcar troca, e se refaz se duas edições se cruzarem.
- **Ordem das migrações:** 0011 → 0021 → 0022.

---

## Teste de dano: Brute Berry
- Cada Pokémon do time tem uma caixinha **Berry** (ao lado do Lure): marca que ele usaria a Brute Berry (+5% de dano só nele, dura 1 h; vem da doação no buff global). Dá para marcar em quantos quiser, até nos 6.
- O dano digitado é **sem** a berry; o solver soma o bônus por Pokémon (`BRUTE_BERRY_PCT` em `src/lib/damageTest/solver.ts`). Soma com a runa do time (runa 6% + berry 5% = +11% no marcado). O resultado mostra "berry" nos Pokémon marcados e quantos usam.
- Salvo por time no navegador (`Slot.berry`); salvamentos antigos carregam com a berry desligada. Para comparar "com" e "sem", use **Duplicar** time e marque a berry só na cópia.

---

## Montador de times: aba "Criar meu time"
- Nova aba com **6 espaços em cards**. Clique num espaço vazio, busque (aceita "sh tauros") e escolha; dá para filtrar por Shiny/Normal e por tipo de ataque. Nunca mais nem menos de 6 espaços.
- Embaixo aparece, ao vivo, **o que o time caça**: só entra o alvo que **todos** os Pokémon batem (super efetivo) ao mesmo tempo. Separado em Caças e Sealed (Megas), e em 2x / com algum no 1.5x. Clicar num alvo abre o montador dele.
- Coringa (Smeargle) pede o tipo de ataque; fica fora da conta até escolher.
- Cada card mostra se aquele Pokémon está limitando ("sem ele o time caçaria N"). Time sem nenhum alvo lista quem está atrapalhando.
- O mesmo registro não entra duas vezes, mas o normal e o Shiny da mesma espécie podem entrar juntos (tiers diferentes).
- A busca só mostra Pokémon completos da Pokédex: com tier e com imagem.
- O time vai para o endereço (`?aba=meu-time&time=...`, dá para mandar no Discord) e fica salvo no navegador.
- Arquivos: `src/lib/customTeam.ts` (lógica), `src/components/team/MyTeam.tsx` (tela). Alterados: `TeamTools.tsx`, `montador-times/page.tsx`.

## Correção: "Shiny X" não era achado na busca
Pokémon cadastrados pelo admin guardam `name: "Conkeldurr"` + `variant: "Shiny"` e **sem** `source_name`; todas as buscas usam `sourceName ?? name`, então "shiny conkeldurr" não batia. Agora `mapRowToPokemon` (`src/lib/supabase/catalog.ts`) monta o nome completo (`fullNameOf`) quando falta. Vale para Shiny, Mega, Alolan etc., em todas as telas.

## Teste de dano: lure flexível no 2x2x2
Marcar mais lures do que duplas (mais de 3) não dá mais erro: todos os marcados passam a poder ser tank. O solver (`src/lib/damageTest/solver.ts`) aceita qualquer divisão com pelo menos 1 marcado por dupla, mesmo com dois marcados juntos; em cada dupla só 1 faz o lure (o de maior dano na ordem da Pokébar) e o outro joga como normal. O resultado avisa quando o modo flexível foi usado (`flexLure`).

## Roleta de Pokémon (`/roleta`, em Ferramentas)
- Para quem não sabe o que caçar: adiciona na roleta os Pokémon que consegue caçar (busca com "sh", filtros de forma, tier e tipo, "adicionar todos os da lista"), gira e a sorte decide. Sem limite de quantidade.
- Chance igual para todos (100% ÷ quantidade: 2 = 50%, 3 = 33,3333%...). O sorteio usa `crypto.getRandomValues`, e o ponteiro sempre para dentro da fatia sorteada.
- Animação: aro dourado com lâmpadas piscando, ponteiro que dá tranco e "toc" a cada divisória, desaceleração longa, fanfarra, confete e janela do resultado (girar de novo / tirar da roleta). Botão de som liga e desliga. Respeita "reduzir movimento".
- Não trava com muitos Pokémon: a roleta é desenhada uma vez em canvas e gira por CSS. Com poucos aparecem imagem e nome; com muitos só as cores (o nome sai no resultado).
- A lista fica salva no navegador. Arquivos: `src/lib/roulette.ts` (lógica), `src/components/roleta/` (Roulette, drawWheel, effects), `src/app/roleta/page.tsx`, item novo em `src/config/navigation.ts`.

## Teste de dano: debuff por Pokémon
- Cada Pokémon da lista ganhou o campo **Debuff**: `Sem`, `-12,5%` (bate 1,75x na hunt), `-25%` (bate 1,5x) ou `-50%` (bate 1x). O dano é proporcional à efetividade (medido no jogo: 1x = 145.427 e 2x = 290.856); 1,75x e 1,5x seguem a mesma proporção, mas não foram medidos. Digite o dano normal; o app aplica o debuff e monta a rotação já com ele.
- Conta no solver: dano × (1 + runa + berry) × (1 − debuff). O resultado mostra o selo `-25%`/`-50%` no Pokémon e um aviso no resumo. Salvo no navegador junto com o resto (`Slot.debuff`; salvamentos antigos entram como sem debuff).

## Hazards = Bênçãos de Arceus (níveis 0 a 30)
- A aba "Efeitos de cada hazard" agora vai do **0 ao 30** (`HAZARD_LEVELS`, `MAX_HAZARD` em `src/lib/damageTest/hazards.ts`). O padrão por nível bate com os prints do jogo (níveis 0, 1, 2 e 11): -3% dano causado, +5% dano recebido, -1% crítico, +1% sofrer crítico, +5% XP, +0,5% saque.
- Colunas novas: **Amuleto Shiny** (+2% por nível) e **Evasão e precisão selvagem** (começa no 5 com 1% e sobe 1% por nível; o jogo mostra 7% no 11). A "Precision" que o time precisa continua sendo 5 por 1% de evasão.
- Drops: Legend a partir do 5, Mythic a partir do 10 e **Sealed Legend/Mythic a partir do 11**.
- **Dano exigido** só existe até o 17 (`HAZARD_DAMAGE`). Do 18 ao 30 aparece "—" e o teste de dano continua calculando até o 17. Para liberar mais, é só acrescentar o dano medido de cada nível em `HAZARD_DAMAGE`.
- Do 12 ao 30 os efeitos seguem o mesmo padrão (só vimos os níveis 0, 1, 2 e 11 em print).
