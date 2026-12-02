// Voz da turma: caixa de sugestões, banco de referências e enquete do fim do mundo. Funções puras.
import { etapasDe } from './fases.js';

export const TIPOS = { avatar: 'Item para o avatar', personagem: 'Personagem', mapa: 'Detalhe do mapa', atividade: 'Atividade ou fase', outro: 'Outra ideia' };
export const STATUS = { nova: 'Nova', aprovada: 'Aprovada', recusada: 'Recusada', nojogo: 'No jogo' };
export const LIMITE = 3;
export const MAXIMO = 280;

export const idSugestao = (uid, mundo, n) => `${uid}_${mundo}_${n}`;

// primeira vaga livre das três sugestões do aluno no mundo, ou null
export function proximaVaga(lista, mundo) {
  const usadas = new Set(lista.filter((s) => s.mundo === mundo).map((s) => s.n));
  return [1, 2, 3].find((n) => !usadas.has(n)) ?? null;
}

// ---------- referências ----------
const CAMPOS_REF = { jogos: 'Jogos', series: 'Séries e filmes', musicas: 'Músicas e artistas' };
const sem = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Junta o que a turma escreveu nos campos de referências (fase 1-1). Cada item aparece uma vez, com a contagem.
export function referencias({ alunos, progresso, fases }) {
  const saida = Object.fromEntries(Object.keys(CAMPOS_REF).map((k) => [k, new Map()]));
  for (const f of fases) {
    const campos = etapasDe(f).flatMap((e) => (e.campos ?? []).filter((c) => c.id in CAMPOS_REF).map((c) => ({ e, c })));
    if (!campos.length) continue;
    for (const a of alunos) {
      const p = progresso[`${a.uid}_${f.id}`];
      for (const { e, c } of campos) {
        const itens = String(p?.respostas?.[e.id]?.[c.id] ?? '').split(/[,;\n/]+/).map((x) => x.trim().replace(/^[-•*]\s*/, '')).filter((x) => x.length >= 2);
        const ja = new Set();
        for (const nome of itens) {
          const chave = sem(nome);
          if (ja.has(chave)) continue;
          ja.add(chave);
          const atual = saida[c.id].get(chave) ?? { nome, qtd: 0, quem: [] };
          atual.qtd += 1; atual.quem.push(a.uid);
          saida[c.id].set(chave, atual);
        }
      }
    }
  }
  return Object.fromEntries(Object.entries(saida).map(([k, m]) => [k, { rotulo: CAMPOS_REF[k], itens: [...m.values()].sort((x, y) => y.qtd - x.qtd || x.nome.localeCompare(y.nome, 'pt-BR')) }]));
}

// ---------- enquete ----------
export const idEnquete = (turma, mundo) => `${turma}_${mundo}`;

export function perguntasPadrao(fases) {
  return [
    { id: 'q1', tipo: 'escolha', titulo: 'Qual fase foi a mais interessante?', opcoes: fases.filter((f) => !['chefao', 'excel'].includes(f.tipo)).map((f) => ({ id: f.id, texto: `${f.codigo} ${f.nome}`.trim() })) },
    {
      id: 'q2', tipo: 'escolha', titulo: 'O que mais ajudou você a aprender neste mundo?',
      opcoes: [{ id: 'din', texto: 'As dinâmicas na sala' }, { id: 'grupo', texto: 'O trabalho em grupo' }, { id: 'caderno', texto: 'O caderno' }, { id: 'excel', texto: 'O Excel' }, { id: 'jogo', texto: 'O jogo' }],
    },
    { id: 'q3', tipo: 'texto', titulo: 'Uma coisa que podemos melhorar (opcional)' },
  ];
}

export function contarEnquete(enquete, respostas) {
  return (enquete?.perguntas ?? []).map((p) => {
    const dadas = respostas.map((r) => r.respostas?.[p.id]).filter((x) => typeof x === 'string' && x.trim());
    if (p.tipo === 'texto') return { ...p, textos: dadas, total: dadas.length };
    const contagem = Object.fromEntries(p.opcoes.map((o) => [o.id, 0]));
    for (const d of dadas) if (d in contagem) contagem[d] += 1;
    return { ...p, contagem, total: dadas.length };
  });
}

// pergunta de escolha respondida e, nas de texto, qualquer coisa: só a escolha é obrigatória
export const enqueteCompleta = (enquete, respostas) => (enquete?.perguntas ?? []).filter((p) => p.tipo === 'escolha').every((p) => typeof respostas?.[p.id] === 'string' && respostas[p.id]);
