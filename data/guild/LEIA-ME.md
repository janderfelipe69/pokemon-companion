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
- A semana vai de **segunda a domingo** e pertence ao mês em que **termina** (o domingo).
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
