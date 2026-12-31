# Pasta data/guild

Coloque aqui os JSONs exportados da guilda, um por dia, por exemplo:

    GuildMembers_T_R_U_E_2026-10-23_181640.json

- A página **/guilda** lê esta pasta a cada acesso e mostra a exportação **mais recente**.
- O seletor "Exportação da pasta" permite abrir dias anteriores.
- A exportação imediatamente anterior é usada para mostrar a variação de nível (+N / -N)
  e quem entrou ou saiu da guilda.
- O nome do arquivo não importa; a data vem do campo `exportedAt` dentro do JSON.
- Arquivos que não seguirem o formato (`guild`, `exportedAt`, `members[]` com
  `name`, `rank`, `level`, `status`, `lastLogin`, `points`, `contribution`) são ignorados
  e listados num aviso na página.

Regras de pontuação: `src/lib/guild/board.ts` (constante `GUILD_RULES`).
Desenho da imagem: `src/lib/guild/render.ts`.

## Banco de pontos (mensal)

O quadro calcula o banco **a partir dos JSONs desta pasta**, sem tabela nova no Supabase:

- O que passa de 60 na semana vai pro banco; semana abaixo de 60 desconta dele. O banco zera todo mês.
- A semana vai de **segunda a domingo** e conta inteira no mês onde cai a **maior parte dos dias** (o mês da quinta-feira).
  Ex.: 28/12 a 03/01 é toda de dezembro, então o banco de dezembro só zera na semana que começa em 04/01.
  Ex.: a semana de 30/11 a 06/12 é de dezembro.
- O total final da semana de cada membro é o **maior** valor de pontos e de doações visto nas
  exportações daquela semana (os números só crescem dentro da semana, então exportar logo
  depois do reset não perde nada).
- A semana em curso ainda não entra no banco. Ela aparece como "Semana" e soma no "Mês".
- **Exporte pelo menos uma vez no domingo** (antes do reset). Se a última exportação da semana
  for anterior ao domingo, o quadro avisa que os pontos do fim da semana podem ter ficado de fora.
- Membro que entra no meio do mês começa com banco 0 e não é cobrado pelas semanas anteriores.
- "Em risco" = abaixo de 50% da meta **e** sem banco para cobrir o que falta.

Regras e metas: `src/lib/guild/rules.ts`. Cálculo do banco: `src/lib/guild/bank.ts`.

## Salvando exportações pelo painel

**Enviar JSON** já salva sozinho, sem precisar de outro clique:

1. A exportação vai para o **banco de dados** (tabela `guild_exports`,
   migration `supabase/migrations/0026_guild_exports.sql`).
2. Se o banco não estiver configurado (por exemplo, rodando local sem Supabase), tenta gravar em `data/guild`.

Regras:

- Fica **uma exportação por guilda e por dia: a mais recente** (pelo horário do `exportedAt`).
  Enviar de novo no mesmo dia troca a anterior. Enviar uma mais antiga do que a já salva é ignorado.
  Essa regra vale também para os arquivos da pasta: de cada dia o quadro usa só a mais recente.
- O quadro e o banco de pontos usam pasta + banco de dados juntos. Se a mesma exportação existir
  nas duas, vale a da pasta.
- Exportações salvas no banco podem ser apagadas pelo botão "Apagar do banco".
- Se o salvamento falhar, o arquivo continua na tela e aparece "Tentar salvar de novo".
- Depois de salvar, a tela volta para a exportação mais recente, onde o banco de pontos já aparece somado.

Quem **não aparece** numa semana (que tem exportação) saiu da guilda: o banco dele zera.
Se voltar no mesmo mês, começa do zero.

## Quadro para os membros (só leitura)

- Os membros logados na área da guilda veem o quadro em **`/guilda/quadro`** (atalho "Quadro da guilda" no hub `/guilda`).
  Sempre aparece a **última atualização** que você enviou: não precisa avisar ninguém, é só enviar o JSON em `/quadro-guilda`.
- Quem vê não consegue enviar, apagar nem trocar de exportação. Só você, logado na Administração, em `/quadro-guilda`.
- A linha da própria pessoa fica destacada ("você") e ela tem o botão **Meu histórico**.
- **Clicar (ou tocar) no nome** de qualquer membro abre o histórico dele: o mês atual semana a semana
  (diárias, doações, total, saldo e banco acumulado) e, recolhidos, os meses anteriores com o resultado final de cada um.
  O mesmo clique funciona no quadro do admin.
- Para os membros só vão nome, pontos e doações das exportações antigas (o histórico é calculado no navegador).

## Logins automáticos e novatos

Ao **salvar uma exportação que é a mais nova**, o app deixa os logins da área da guilda iguais a ela:

- **Quem entrou** (nick novo na exportação) ganha login na hora: o login é o nick e a senha é a senha dos membros
  (`1`, a não ser que exista `GUILD_MEMBER_PASSWORD` na Vercel). A data de entrada é guardada.
- **Quem saiu** (nick que sumiu da exportação) perde o login. O que ele tinha em boosts, trocas e medalhas sai junto.
- Salvar uma exportação **antiga** (retroativa) não mexe nos logins.
- **Trava de segurança:** se sumirem mais de 5 nicks de uma vez, ou a exportação tiver menos de 10 membros,
  ninguém é removido (provavelmente o arquivo veio incompleto). Aparece um aviso e dá para remover pela Administração.
- O botão **Sincronizar logins** (em `/quadro-guilda`) faz isso com a última exportação, sem precisar enviar nada.
  Use depois de publicar esta versão, para pegar quem entrou antes.

**Novatos:** quem entrou há menos de 5 dias aparece com o **cartão roxo**, o nome em roxo, a etiqueta "novo" e
"entrou dd/mm" (no quadro dos membros, no do admin e na tabela do admin). Depois disso volta ao normal.
A data de entrada vem do banco (coluna criada em `supabase/migrations/0027_guild_members_joined_at.sql`) e, quando não há
data guardada, o app descobre pelo histórico: o dia da primeira exportação em que o nick apareceu. Por isso o destaque
funciona mesmo sem a migration, desde que haja exportações anteriores sem a pessoa. Quem já estava na primeira exportação
guardada fica sem data (não aparece como novato). A data também aparece na janela do histórico da pessoa.
