// Trilha do Viajante: um caminho curto para quem entrou depois do começo do mundo. O jogo só sugere os itens
// (as fases essenciais que a turma já abriu antes da entrada); quem cria, ajusta e confirma é o professor.
// Funções puras.
export const GUIA = 'Viajante';
export const VALOR_PADRAO = 10;

const entrouDepois = (aluno, turma, f) => {
  const aberta = turma?.datas?.[f.id]?.aberta;
  return Boolean(aluno?.dataEntrada && aberta && aberta < aluno.dataEntrada);
};

// Fases essenciais que a turma abriu antes da entrada do aluno.
export function fasesPerdidas(aluno, fases, turma) {
  return [...fases]
    .filter((f) => f.essencial && !f.arquivada && !['chefao', 'excel'].includes(f.tipo) && entrouDepois(aluno, turma, f))
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
}

export const itemDaFase = (f) => ({ id: `f_${f.id}`, tipo: 'fase', fase: f.id, titulo: `${f.codigo} ${f.nome}`.trim() });

// Itens sugeridos: boas-vindas, uma etapa por fase perdida e o caderno.
export function sugerirItens(aluno, fases, turma) {
  return [
    { id: 'bv', tipo: 'boasvindas', titulo: 'Conversa de boas-vindas com o professor', texto: 'Combine com o professor um momento para conversar sobre como a turma trabalha.' },
    ...fasesPerdidas(aluno, fases, turma).map(itemDaFase),
    { id: 'cad', tipo: 'caderno', titulo: 'Montar o caderno', texto: 'Monte o caderno com a capa e as seções fixas, do jeito que a turma usa. Peça ajuda ao professor se precisar.' },
  ];
}

// O aluno só marca o que depende dele; a conversa quem confirma é o professor.
export const aluno_marca = (item) => item.tipo !== 'boasvindas';

export function andamento(trilha, marcas) {
  const itens = trilha?.itens ?? [];
  const feitos = itens.filter((i) => marcas?.feitos?.[i.id] === true || trilha?.confirmados?.[i.id]).length;
  const confirmados = itens.filter((i) => trilha?.confirmados?.[i.id]).length;
  return { total: itens.length, feitos, confirmados, completa: itens.length > 0 && confirmados === itens.length };
}

export const novoIdLivre = (itens) => `x${Math.max(0, ...itens.filter((i) => /^x[0-9]+$/.test(i.id)).map((i) => Number(i.id.slice(1)))) + 1}`;
