// Carta do Bimestre: o feedback revisado chega ao aluno com as menções finais, entregue pelo guia do mundo.
// É uma cópia do que o professor liberou; o fechamento continua só dele. Funções puras.
import { MAPA, paragrafoFinal } from './fechamento.js';
import { COMPETENCIAS, HABILIDADES, TEMAS } from './catalogo.js';

export const idCarta = (uid, bim) => `${uid}_${bim}`;

export const NOME_HAB = { A: 'Atendido', PA: 'Atendido em parte', NA: 'Ainda não atendido' };
export const NOME_COMP = { D: 'Desenvolvida', ED: 'Em desenvolvimento', ND: 'Ainda não desenvolvida' };

const maiuscula = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
export const temaDe = (cod) => maiuscula(TEMAS[cod] ?? HABILIDADES[cod] ?? cod);

// linha = { c, campos, fb } do fechamento
export function montarCarta({ bim, linha, guia }) {
  const mapa = MAPA[bim];
  const { c } = linha;
  return {
    guia: guia || 'Consultor',
    texto: paragrafoFinal(linha.campos),
    habilidades: mapa.habs.map((h) => ({ nome: temaDe(h), mencao: c.habs[h].final ?? '' })),
    atitude: c.atitude?.mencao ?? '',
    competencias: mapa.comps.map((k) => ({ nome: String(COMPETENCIAS[k] ?? k).replace(/\.$/, ''), mencao: c.comps[k].final ?? '' })),
  };
}

const assinatura = (c) => JSON.stringify([c?.guia, c?.texto, (c?.habilidades ?? []).map((h) => [h.nome, h.mencao]), c?.atitude, (c?.competencias ?? []).map((k) => [k.nome, k.mencao])]);
export const cartaMudou = (guardada, nova) => assinatura(guardada) !== assinatura(nova);

// Só vai para o aluno o texto que existe e que o professor revisou.
export const prontaParaEnviar = (linha) => linha.fb.revisado === true && Boolean(paragrafoFinal(linha.campos));

// o que ainda está em aberto e o professor deve ver antes de enviar
export function pendenciasDaCarta(linha, carta) {
  const semMencao = [...carta.habilidades, ...carta.competencias].filter((x) => !x.mencao).length;
  const recup = Object.values(linha.fech?.recup ?? {}).some((r) => r?.vai && !r.resultado && !r.naoFez);
  return [semMencao && 'há menção em aberto', recup && 'recuperação sem resultado'].filter(Boolean);
}

export const cartasVisiveis = (lista = []) => lista.filter((c) => !c.recolhida).sort((a, b) => b.bim - a.bim);
