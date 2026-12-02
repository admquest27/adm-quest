// "Meu caminho": o que o aluno já fez no mundo, as menções em palavras, os recados e o que chegou para ele.
// Só dados dele. Não mostra frequência nem nada de colegas. Funções puras.
import { esc } from './ui.js';
import { situacao, SITUACAO_ROTULO, contarTarefas } from './fases.js';
import { MAPA } from './fechamento.js';
import { temaDe, NOME_HAB } from './cartas.js';

const CHIP = { validada: 'sit-validada', concluida: 'sit-concluida', afazer: 'sit-afazer', naoconcluida: 'sit-naoconcluida', andamento: 'sit-andamento', inicio: 'sit-inicio' };

// Menção atual de cada habilidade do bimestre: a da fase mais recente já validada (a recuperação, quando houver,
// aparece na Carta do Bimestre).
export function habilidadesDoMundo(bim, fases, aval) {
  const ordem = [...fases].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  return (MAPA[bim]?.habs ?? []).map((cod) => {
    const comFase = ordem.some((f) => (f.habilidades ?? []).includes(cod));
    const m = [...ordem].reverse().map((f) => (aval[f.id]?.validada ? aval[f.id].mencoes?.[cod] : null)).find(Boolean) ?? null;
    return { cod, nome: temaDe(cod), mencao: m, semFase: !comFase };
  });
}

const dia = (ts) => (ts?.toMillis ? new Date(ts.toMillis()).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '');

export function htmlCaminho({ bim, fases, estados, progresso, aval, recados, missoes = [], cartas = [], entregas = {}, trilha = null }) {
  const abertas = fases.filter((f) => ['aberta', 'encerrada'].includes(estados[f.id] ?? 'trancada') && f.tipo !== 'excel');
  const sit = (f) => situacao(f, progresso[f.id], aval[f.id], estados[f.id]);
  const validadas = abertas.filter((f) => sit(f) === 'validada').length;
  const total = fases.filter((f) => f.tipo !== 'excel').length;

  const linhaFase = (f) => {
    const s = sit(f); const a = aval[f.id];
    const { total: t, feitas } = contarTarefas(f, progresso[f.id]);
    const mencoes = s === 'validada' ? Object.entries(a?.mencoes ?? {}).filter(([, m]) => m).map(([cod, m]) => `<span class="par">${esc(temaDe(cod))} <span class="chip m-${esc(m)}">${esc(NOME_HAB[m] ?? m)}</span></span>`).join('') : '';
    const nota = s === 'afazer' && a?.faltou ? '<p class="nota">Você faltou na dinâmica, então esta fase ficou a fazer.</p>'
      : s === 'naoconcluida' ? '<p class="nota">Esta fase foi encerrada sem ser concluída.</p>' : '';
    return `<li><button type="button" class="fase cam-fase" data-fase="${esc(f.id)}"><span class="cod">${esc(f.tipo === 'chefao' ? '' : f.codigo)}</span><span class="nm">${esc(f.nome)}</span>
      <span class="chip ${CHIP[s]}">${SITUACAO_ROTULO[s]}${['andamento', 'afazer', 'naoconcluida'].includes(s) && t ? ` ${feitas}/${t}` : ''}</span></button>${mencoes ? `<div class="cam-mencoes">${mencoes}</div>` : ''}${nota}</li>`;
  };

  const habs = habilidadesDoMundo(bim, fases, aval);
  const linhaHab = (h) => `<li><span>${esc(h.nome)}</span>${h.mencao ? `<span class="chip m-${esc(h.mencao)}">${esc(NOME_HAB[h.mencao])}</span>` : `<span class="chip">${h.semFase ? 'Avaliada no fechamento' : 'Sem avaliação ainda'}</span>`}</li>`;

  const itens = [
    ...(trilha ? [`<button type="button" class="jg-missao trilha" data-trilha-abrir><span class="selo-carta" aria-hidden="true">⛰</span><span class="txt"><strong>Trilha do Viajante</strong><small>${trilha.itens.filter((i) => trilha.confirmados?.[i.id]).length} de ${trilha.itens.length} confirmados</small></span></button>`] : []),
    ...cartas.map((c) => `<button type="button" class="jg-missao carta ${c.lidaEm ? 'feita' : ''}" data-carta-abrir="${c.bim}"><span class="selo-carta" aria-hidden="true">✦</span><span class="txt"><strong>Carta do ${c.bim}º bimestre</strong><small>${c.lidaEm ? 'Já lida' : 'Nova'}</small></span></button>`),
    ...missoes.map((m) => `<button type="button" class="jg-missao ${m.recebida ? 'feita' : ''}" data-missao-abrir="${m.bim}"><span class="selo-carta" aria-hidden="true">✉</span><span class="txt"><strong>Missão Pessoal do ${m.bim}º bimestre</strong><small>${m.recebida ? 'Concluída' : entregas[m.bim]?.enviada ? 'Enviada' : 'Para fazer'}</small></span></button>`),
  ];
  const doMundo = recados.filter((r) => r.fase ? fases.some((f) => f.id === r.fase) : true);

  return `<div class="cam-resumo"><strong>${validadas} de ${total}</strong> fases validadas pelo professor</div>
    <h2>Suas fases</h2><ul class="lista jg-fases">${abertas.map(linhaFase).join('') || '<li class="vazio">Nenhuma fase aberta ainda.</li>'}</ul>
    <h2>Suas habilidades até agora</h2><ul class="carta-mencoes">${habs.map(linhaHab).join('')}</ul>
    <p class="nota">A menção aparece depois que o professor valida a fase. O resultado final do bimestre, com a recuperação, vem na sua Carta do Bimestre.</p>
    ${itens.length ? `<h2>Cartas e missões</h2><div class="cam-itens">${itens.join('')}</div>` : ''}
    ${doMundo.length ? `<h2>Recados do professor</h2><ul class="lista">${doMundo.map((r) => `<li class="reg ${r.tipoAtitude === 'atencao' ? 'atencao' : ''}"><span class="nota">${dia(r.criadoEm)} · ${esc(r.marca)}</span><p>${esc(r.texto)}</p></li>`).join('')}</ul>` : ''}`;
}
