// Missão Pessoal: na semana de recuperação todo aluno recebe uma, com o mesmo nome e o mesmo visual.
// Quem está em recuperação recebe uma tarefa por habilidade; os demais, uma missão de aprofundamento.
// O formato das duas é igual, para ninguém perceber pela tela do colega. Funções puras.
import { TEMAS, HABILIDADES } from './catalogo.js';
import { sugestaoRecuperacao } from './fechamento.js';

export const idMissao = (uid, bim) => `${uid}_${bim}`;

export const INTRO = {
  recuperacao: 'Esta é a sua atividade de recuperação: uma nova oportunidade de mostrar o que você aprendeu.',
  bonus: 'Esta é a sua missão de aprofundamento: uma chance de levar um pouco mais longe o que você aprendeu.',
};

// Rascunhos da missão de aprofundamento. O professor edita na tela dele.
export const BONUS_PADRAO = {
  1: [
    {
      titulo: 'Plano de ação na vida real',
      contexto: 'Escolha um problema pequeno da sua casa, da escola ou do bairro.',
      entregar: 'Escreva um plano de ação com o que será feito, por quê, quem, quando e como. Explique como saber se deu certo.',
    },
    {
      titulo: 'Cultura de um lugar que você conhece',
      contexto: 'Pense numa loja, um time, um grupo ou uma empresa que você conhece.',
      entregar: 'Descreva dois costumes desse lugar e explique como eles ajudam ou atrapalham o trabalho. Não cite nomes de pessoas.',
    },
  ],
};
const BONUS_GERAL = [
  { titulo: 'Conceito na vida real', contexto: 'Escolha uma ideia do bimestre que você achou interessante.', entregar: 'Mostre um exemplo de onde ela aparece fora da escola e explique a ligação.' },
  { titulo: 'Sugestão de melhoria', contexto: 'Escolha uma atividade do bimestre.', entregar: 'Proponha uma melhoria para ela e justifique a sua proposta.' },
];

export const bonusDe = (bim, config) => (config?.bonus?.length ? config.bonus : BONUS_PADRAO[bim] ?? BONUS_GERAL);

const maiuscula = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

function contextoDe(h) {
  const ultima = [...(h?.evid ?? [])].reverse().find((e) => e.m || e.faltou);
  if (!ultima) return 'Ainda falta uma atividade avaliada sobre este tema.';
  if (!ultima.m) return `Você não participou da fase ${ultima.codigo}, e este tema ficou sem avaliação.`;
  if (ultima.m === 'A') return 'Mais uma oportunidade de trabalhar este tema.';
  const como = ultima.m === 'NA' ? 'ainda não foi atendido' : 'foi atendido em parte';
  return `Na fase ${ultima.codigo}, este tema ${como}.`;
}

// linha = { c, fech } do fechamento. Entra na recuperação quem o professor marcou e ainda não tem resultado,
// ou quem já tem resultado (a missão continua mostrando o que foi pedido).
export function montarMissao({ linha, fases, descricao, bonus }) {
  const marcadas = Object.entries(linha.fech?.recup ?? {}).filter(([h, r]) => r?.vai && linha.c.habs[h]).sort(([a], [b]) => a.localeCompare(b));
  if (!marcadas.length) return { tipo: 'bonus', tarefas: bonus.map((t, i) => ({ id: `b${i + 1}`, titulo: t.titulo, contexto: t.contexto, entregar: t.entregar })) };
  return {
    tipo: 'recuperacao',
    tarefas: marcadas.map(([h, r]) => ({
      id: h,
      titulo: maiuscula(TEMAS[h] ?? HABILIDADES[h] ?? h),
      contexto: contextoDe(linha.c.habs[h]),
      entregar: r.proposta || sugestaoRecuperacao(h, fases, descricao),
    })),
  };
}

const assinatura = (m) => JSON.stringify([m?.tipo, (m?.tarefas ?? []).map((t) => [t.id, t.titulo, t.contexto, t.entregar])]);
export const missaoMudou = (guardada, nova) => assinatura(guardada) !== assinatura(nova);

// 'nova' | 'comecada' | 'enviada' | 'recebida'
export function statusMissao(missao, entrega) {
  if (missao?.recebida) return 'recebida';
  if (entrega?.enviada) return 'enviada';
  if (entrega && (entrega.emMaos || Object.values(entrega.respostas ?? {}).some((t) => String(t).trim()))) return 'comecada';
  return 'nova';
}

export const ROTULO_ALUNO = { nova: 'Nova', comecada: 'Em andamento', enviada: 'Enviada', recebida: 'Concluída' };

// Para enviar: todas as tarefas respondidas no jogo, ou marcado que entregou em mãos.
export const faltaResponder = (missao, respostas = {}, emMaos = false) => (emMaos ? [] : (missao?.tarefas ?? []).filter((t) => !String(respostas[t.id] ?? '').trim()));

export const missoesVisiveis = (lista = []) => lista.filter((m) => !m.recolhida).sort((a, b) => b.bim - a.bim);
