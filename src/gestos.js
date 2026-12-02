// Gestos entre integrantes da guilda: seis frases prontas e positivas, um gesto por colega por dia.
// Sem texto livre. Funções puras.

export const FRASES = ['Valeu pela ajuda!', 'Boa ideia!', 'Conta comigo!', 'Mandou bem!', 'Vamos juntos?', 'Calma, a gente consegue!'];

// Dia no horário de Brasília (UTC-3) como número AAAAMMDD, igual ao que as regras do banco calculam.
export function diaDe(ms = Date.now()) {
  const d = new Date(ms - 3 * 3600 * 1000);
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}

// Hoje e ontem (os dias em que um gesto ainda aparece para quem recebeu).
export const diasRecentes = (ms = Date.now()) => [diaDe(ms), diaDe(ms - 24 * 3600 * 1000)];

export const idGesto = (de, para, dia) => `${de}_${para}_${dia}`;

// Colegas da guilda do aluno (sem ele), na ordem dos integrantes.
export const colegasDaGuilda = (guilda, eu) => (guilda?.membros ?? []).filter((u) => u !== eu);

// Para quem o aluno ainda pode acenar hoje.
export const podeAcenar = (colegas, enviados, dia) => colegas.filter((u) => !enviados.some((g) => g.para === u && g.dia === dia));

// Gestos recebidos hoje e ontem, do mais novo para o mais antigo; novos são os que chegaram depois da última visita.
export function recebidos(lista, dias, visto = 0) {
  const ord = lista.filter((g) => dias.includes(g.dia) && FRASES[g.tipo] !== undefined).sort((a, b) => (b.em ?? 0) - (a.em ?? 0));
  return { lista: ord, novos: ord.filter((g) => (g.em ?? 0) > visto).length };
}
