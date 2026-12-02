// Peças soltas do avatar (estilo Roblox): o aluno começa com roupas simples e compra o resto na loja.
// A peça comprada e vestida vale em todo lugar (cartão, mapa e colegas). O banco guarda só ids; o desenho é montado
// no aparelho. Funções puras.

// Espaços onde cabe uma peça. "cima", "baixo" e "pes" trocam a roupa básica; os outros ficam por cima.
export const SLOTS = ['cima', 'baixo', 'pes', 'chapeu', 'oculos', 'barba', 'capa'];
export const ROTULO_SLOT = { cima: 'Parte de cima', baixo: 'Parte de baixo', pes: 'Calçado', chapeu: 'Chapéu', oculos: 'Óculos', barba: 'Barba', capa: 'Capa' };

// Roupas com que todo aluno pode começar (as outras do catálogo viram peças da loja).
export const INICIAIS = {
  cima: ['camiseta', 'polo', 'manga', 'regata'],
  baixo: ['calca', 'bermuda', 'saia', 'legging'],
  pes: ['tenis', 'sapato', 'sandalia'],
};

// Peças da loja: [slot, id da peça no catálogo, nome, preço, cor opcional]. Preços: peça simples 20 a 40.
const LISTA = [
  ['cima', 'gola-v', 'Camiseta gola V', 20], ['cima', 'decote', 'Camiseta decote', 20], ['cima', 'botoes', 'Camisa curta', 25], ['cima', 'polol', 'Polo manga longa', 25], ['cima', 'cardiga', 'Cardigã', 30],
  ['baixo', 'larga', 'Calça larga', 25], ['baixo', 'dobrada', 'Calça dobrada', 25], ['baixo', 'social', 'Calça social', 30], ['baixo', 'saiareta', 'Saia reta', 25],
  ['pes', 'bota', 'Bota', 30], ['pes', 'sapatilha', 'Sapatilha', 25],
  ['oculos', 'oculos', 'Óculos', 30], ['oculos', 'redondo', 'Óculos redondos', 30], ['oculos', 'escuros', 'Óculos escuros', 35],
  ['barba', 'barba', 'Barba média', 30], ['barba', 'barbacheia', 'Barba comum', 30],
  ['chapeu', 'coco', 'Chapéu-coco', 40], ['chapeu', 'cartola', 'Cartola', 40], ['chapeu', 'mago', 'Chapéu de mago', 40], ['chapeu', 'celeste', 'Chapéu celeste', 40], ['chapeu', 'lua', 'Chapéu da lua', 40], ['chapeu', 'luaprata', 'Chapéu da lua com detalhe', 45],
  ['capa', 'capa', 'Capa vermelha', 40, 'red'], ['capa', 'capa', 'Capa azul', 40, 'blue'], ['capa', 'capa', 'Capa preta', 40, 'black'],
];

export const idPeca = (slot, peca, cor) => `p-${slot}-${peca}${cor ? `-${cor}` : ''}`;

export const PECAS_LOJA = Object.fromEntries(LISTA.map(([slot, peca, nome, preco, cor], i) => [idPeca(slot, peca, cor), { tipo: 'peca', slot, peca, ...(cor ? { cor } : {}), nome, preco, ordem: 100 + i }]));

// Itens de peça que o catálogo do jogo tem e a loja do banco ainda não tem.
export const pecasFaltando = (loja) => Object.keys(PECAS_LOJA).filter((id) => !loja?.[id]);

// Avatar com as peças que o aluno veste. "usando" é { slot: idDoItem }; a loja diz qual peça cada item é.
export function vestir(av, usando, loja) {
  const r = { ...av };
  for (const slot of SLOTS) {
    const item = loja?.[usando?.[slot]];
    if (!item || item.tipo !== 'peca' || item.slot !== slot) continue;
    r[slot] = item.peca;
    if (slot === 'capa' && item.cor) r.corCapa = item.cor;
  }
  return r;
}

// O que vai para o perfil que os colegas leem: só os ids dos itens vestidos.
export function pecasDoPerfil(usando, loja) {
  const saida = {};
  for (const slot of SLOTS) { const id = usando?.[slot]; if (id && loja?.[id]?.tipo === 'peca' && loja[id].slot === slot) saida[slot] = id; }
  return saida;
}

// Perfil de um colega já com as peças dele (a loja é a mesma para a turma toda).
export const perfilVestido = (perfil, loja) => (perfil ? { ...perfil, avatar: vestir(perfil.avatar ?? {}, perfil.visual?.pecas ?? {}, loja) } : perfil);

// Opções do criador: só as roupas iniciais (mais a que o aluno já tem, se for de antes).
export const opcoesIniciais = (grupo, lista, atual) => (INICIAIS[grupo] ? lista.filter((p) => INICIAIS[grupo].includes(p.id) || p.id === atual) : lista);
