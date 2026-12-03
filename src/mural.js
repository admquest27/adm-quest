// Mural da turma: o castelo acende um grupo de janelas a cada etapa da meta coletiva.
// Cada aluno guarda no próprio perfil quantas fases do mundo ele concluiu (campo "marcos", só um número por mundo).
// A turma lê os perfis que já lê e soma. O mural mostra só o total, nunca quem contribuiu mais ou menos. Funções puras.

export const ETAPAS = [25, 50, 75, 100];

// Fases que contam para a meta: as encerradas do mundo, sem chefão e sem Excel (como na meta da Roleta).
export const fasesDaMeta = (fases, estados, mundo) => fases.filter((f) => (f.mundo ?? 'm1') === mundo && estados?.[f.id] === 'encerrada' && !['chefao', 'excel'].includes(f.tipo));

// Quantas dessas fases o aluno concluiu.
export const marcosDoAluno = (fases, estados, progresso, uid, mundo) => fasesDaMeta(fases, estados, mundo).filter((f) => progresso?.[`${uid}_${f.id}`]?.concluida || progresso?.[f.id]?.concluida).length;

// Meta da turma: soma dos marcos dividida pelo que seria possível (fases da meta vezes alunos com perfil).
export function muralDaTurma({ fases, estados, perfis, mundo }) {
  const nf = fasesDaMeta(fases, estados, mundo).length;
  const lista = Object.values(perfis ?? {});
  const total = lista.length * nf;
  if (!nf || !lista.length) return { pct: null, etapa: 0, proxima: ETAPAS[0] };
  const feitas = lista.reduce((s, p) => s + Math.min(nf, Math.max(0, Number(p.marcos?.[mundo]) || 0)), 0);
  const pct = Math.min(100, Math.round((100 * feitas) / total));
  const etapa = ETAPAS.filter((e) => pct >= e).length;
  return { pct, etapa, proxima: ETAPAS[etapa] ?? null };
}

export const textoEtapa = (m) => (m.pct == null ? 'O castelo começa a acender quando a turma concluir as primeiras fases.'
  : m.etapa >= ETAPAS.length ? 'Todas as janelas estão acesas. A turma chegou lá junta!'
    : m.etapa === 0 ? 'O castelo ainda está apagado. Cada fase concluída ajuda a acender as janelas.'
      : `${m.etapa === 1 ? 'Uma janela acesa' : `${m.etapa} janelas acesas`}. Faltam ${m.proxima - m.pct}% para a próxima.`);
