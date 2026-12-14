/** Regras confirmadas com o dono da guilda. Mude aqui, e só aqui. */
export const GUILD_RULES = {
  /** Meta semanal, em pontos (diárias + doações). */
  goal: 60,
  /** Meta do mês, em pontos (60 por semana). */
  monthGoal: 240,
  /** Máximo semanal de pontos de diárias: 42 x 4. Escala da barra e limite do destaque dourado. */
  dailyWeekMax: 168,
  /** Escala da barra de doações, em pontos (13.300 de saldo / 300). */
  donationWeekPts: 44,
  /** Cada 300 de doação (saldo) vale 1 ponto. */
  balancePerPoint: 300,
  /** Quantos dias um membro novo aparece com outra cor no quadro (contando o dia em que entrou). */
  newMemberDays: 5,
  /** Abaixo disso (% da meta) o membro aparece "em risco" (se o banco não cobrir). */
  riskThreshold: 50,
} as const;
