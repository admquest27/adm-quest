// Peças soltas do avatar (estilo Roblox): o aluno começa com roupas simples e compra o resto na loja.
// A peça comprada e vestida vale em todo lugar (cartão, mapa e colegas). O banco guarda só ids; o desenho é montado
// no aparelho. Funções puras.

// Espaços onde cabe uma peça. "cima", "baixo" e "pes" trocam a roupa básica; os outros ficam por cima.
export const SLOTS = ['fantasia', 'cima', 'baixo', 'pes', 'chapeu', 'oculos', 'barba', 'capa'];
export const ROTULO_SLOT = { fantasia: 'Fantasia', cima: 'Parte de cima', baixo: 'Parte de baixo', pes: 'Calçado', chapeu: 'Chapéu', oculos: 'Óculos', barba: 'Barba', capa: 'Capa' };

// Fantasias: um conjunto desenhado para o jogo (camada com os adereços e a roupa) sobre o corpo do aluno. Ela troca
// o cabelo e a roupa básica ("av"), mantém o tom de pele e o rosto de quem veste e pode esconder partes do corpo.
// As imagens ficam em public/lpc/fantasias; "pele" é a camada que o jogo pinta com o tom de pele de quem veste.
export const FANTASIAS = {
  encanador: { nome: 'Encanador de boné', preco: 100, av: { cabelo: 'curto', corCabelo: 'chestnut', cima: 'manga', corCima: 'white', baixo: 'calca', corBaixo: 'navy', pes: 'bota', corPes: 'walnut' } },
  aventura: { nome: 'Herói de túnica verde', preco: 110, pele: 'aventura-pele', av: { cabelo: 'franja', corCabelo: 'blonde', cima: 'manga', corCima: 'forest', baixo: 'calca', corBaixo: 'tan', pes: 'bota', corPes: 'walnut' } },
  bichinho: { nome: 'Bichinho elétrico', preco: 100, av: { cabelo: 'franja', cima: 'manga', corCima: 'yellow', baixo: 'calca', corBaixo: 'yellow', pes: 'tenis', corPes: 'brown' } },
  esqueleto: { nome: 'Esqueleto', preco: 100, esconde: ['corpo', 'rosto', 'nariz', 'sobrancelha', 'cabelo', 'cima', 'baixo', 'pes'], av: {} },
  guerreiro: { nome: 'Guerreiro de energia', preco: 110, av: { cabelo: 'curto', corCabelo: 'black', cima: 'regata', corCima: 'orange', baixo: 'larga', corBaixo: 'orange', pes: 'bota', corPes: 'navy', sobrancelha: 'grossa' } },
  bruxaverde: { nome: 'Bruxa verde', preco: 100, av: { pele: 'bright_green', cabelo: 'tranca', corCabelo: 'black', cima: 'manga', corCima: 'black', baixo: 'saia', corBaixo: 'black', pes: 'bota', corPes: 'black' } },
  coquette: { nome: 'Coquette', preco: 95, av: { cabelo: 'ondulado', corCabelo: 'light_brown', cima: 'decote', corCima: 'white', baixo: 'saia', corBaixo: 'pink', pes: 'sapatilha', corPes: 'white' } },
  lunar: { nome: 'Guerreira lunar', preco: 110, av: { cabelo: 'franja', corCabelo: 'blonde', cima: 'camiseta', corCima: 'white', baixo: 'saiareta', corBaixo: 'navy', pes: 'bota', corPes: 'red' } },
  popstar: { nome: 'Caçadora do pop', preco: 100, av: { cabelo: 'tranca', corCabelo: 'purple', cima: 'manga', corCima: 'black', baixo: 'legging', corBaixo: 'black', pes: 'bota', corPes: 'black' } },
  selecao: { nome: 'Craque da seleção', preco: 90, av: { cabelo: 'raboalto', corCabelo: 'dark_brown', cima: 'camiseta', corCima: 'yellow', baixo: 'bermuda', corBaixo: 'blue', pes: 'tenis', corPes: 'white' } },
};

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

const FANTASIAS_LISTA = Object.entries(FANTASIAS).map(([id, f]) => ['fantasia', id, `Fantasia: ${f.nome}`, f.preco]);

export const PECAS_LOJA = Object.fromEntries([...FANTASIAS_LISTA, ...LISTA].map(([slot, peca, nome, preco, cor], i) => [idPeca(slot, peca, cor), { tipo: 'peca', slot, peca, ...(cor ? { cor } : {}), nome, preco, ordem: slot === 'fantasia' ? 10 + i : 100 + i }]));

// Itens de peça que o catálogo do jogo tem e a loja do banco ainda não tem.
export const pecasFaltando = (loja) => Object.keys(PECAS_LOJA).filter((id) => !loja?.[id]);

// Avatar com as peças que o aluno veste. "usando" é { slot: idDoItem }; a loja diz qual peça cada item é.
export function vestir(av, usando, loja) {
  const r = { ...av };
  const roupa = loja?.[usando?.fantasia];
  const fantasia = roupa?.tipo === 'peca' && roupa.slot === 'fantasia' && FANTASIAS[roupa.peca] ? roupa.peca : null;
  if (fantasia) Object.assign(r, FANTASIAS[fantasia].av, { fantasia });
  for (const slot of SLOTS) {
    // com fantasia, as roupas soltas não entram (a fantasia já traz a dela)
    if (slot === 'fantasia' || (fantasia && ['cima', 'baixo', 'pes'].includes(slot))) continue;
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
