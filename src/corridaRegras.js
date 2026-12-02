// Recompensa da Corrida do Castelo: pequena, fixa e limitada. Não depende da pontuação (ela vem do aparelho
// do aluno e não dá para provar). Vale uma vez por dia, na primeira corrida que passar de uma distância mínima,
// com teto por mundo. Funções puras.

export const CORRIDA_PADRAO = { premio: 2, teto: 100, metros: 100 };

export const configCorrida = (eco) => ({ ...CORRIDA_PADRAO, ...(eco?.corrida ?? {}) });

// Quantos dias de prêmio cabem no teto do mundo.
export const diasPremiaveis = (eco) => { const c = configCorrida(eco); return c.premio > 0 ? Math.floor(c.teto / c.premio) : 0; };

// Dias com prêmio de um documento corridas/{uid}_{mundo}, já respeitando o teto (os primeiros dias contam).
export const diasComPremio = (doc, eco) => Object.keys(doc?.dias ?? {}).sort().slice(0, diasPremiaveis(eco));

// O que vale esta corrida: ganha se passou da distância, se hoje ainda não rendeu e se o teto não acabou.
export function premioDaCorrida({ doc, dia, metros, eco }) {
  const c = configCorrida(eco);
  if (metros < c.metros) return { ganha: false, motivo: 'curta' };
  if (doc?.dias?.[dia]) return { ganha: false, motivo: 'hoje' };
  if (Object.keys(doc?.dias ?? {}).length >= diasPremiaveis(eco)) return { ganha: false, motivo: 'teto' };
  return { ganha: true, valor: c.premio };
}

// "AAAAMMDD" em milissegundos (meio-dia de Brasília), para a linha da carteira.
export const msDoDia = (dia) => { const n = Number(dia); return Date.UTC(Math.floor(n / 10000), Math.floor((n % 10000) / 100) - 1, n % 100, 15); };
