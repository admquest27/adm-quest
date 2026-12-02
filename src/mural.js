// Mural da turma: a torre do castelo acende uma janela a cada etapa da meta coletiva.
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

export const textoEtapa = (m) => (m.pct == null ? 'A torre começa a acender quando a turma concluir as primeiras fases.'
  : m.etapa >= ETAPAS.length ? 'A torre está toda acesa. A turma chegou lá junta!'
    : m.etapa === 0 ? 'A torre ainda está apagada. Cada fase concluída ajuda a acendê-la.'
      : `${m.etapa === 1 ? 'Uma janela acesa' : `${m.etapa} janelas acesas`}. Faltam ${m.proxima - m.pct}% para a próxima.`);

// Desenho da torre (SVG): quatro janelas que acendem conforme a etapa.
export function svgTorre(etapa, tam = 96) {
  const jan = [[26, 52], [46, 52], [26, 82], [46, 82]];
  return `<svg class="torre" width="${tam}" height="${Math.round(tam * 1.25)}" viewBox="0 0 80 100" role="img" aria-label="Torre da turma com ${etapa} de 4 janelas acesas">
    <rect x="14" y="34" width="52" height="64" fill="#8b7d6b" stroke="#3b332b" stroke-width="3"/>
    <path d="M10 36 L40 10 L70 36 Z" fill="#9b3d2e" stroke="#3b332b" stroke-width="3"/>
    <rect x="34" y="82" width="12" height="16" rx="6" fill="#4a3322"/>
    ${jan.map(([x, y], i) => `<rect x="${x}" y="${y}" width="9" height="13" rx="2" fill="${i < etapa ? '#ffd35a' : '#3b332b'}" stroke="#3b332b" stroke-width="2"/>${i < etapa ? `<rect x="${x - 3}" y="${y - 3}" width="15" height="19" rx="4" fill="#ffd35a" opacity="0.28"/>` : ''}`).join('')}
  </svg>`;
}
