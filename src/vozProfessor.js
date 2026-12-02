// Voz da turma do lado do professor (Alunos, Voz da turma): sugestões, referências e enquete.
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { nomeDe } from './alunos.js';
import { esc } from './ui.js';
import { TIPOS, STATUS, referencias, idEnquete, perguntasPadrao, contarEnquete } from './voz.js';

const fasesDoMundo = (st) => (st.fasesTodas?.length ? st.fasesTodas : st.fases).filter((f) => !f.arquivada);

function blocoSugestoes(st, ativos) {
  const por = new Map(ativos.map((a) => [a.uid, a]));
  const lista = (st.sugestoes ?? []).filter((s) => por.has(s.uid)).sort((a, b) => (b.criadaEm?.toMillis?.() ?? 0) - (a.criadaEm?.toMillis?.() ?? 0));
  const novas = lista.filter((s) => s.status === 'nova').length;
  const item = (s) => `<li class="fc-rec"><div class="fech-topo"><strong>${esc(nomeDe(por.get(s.uid)))}</strong><span class="chip">${esc(TIPOS[s.tipo] ?? 'Ideia')}</span><span class="chip ${s.status === 'nova' ? 'm-PA' : s.status === 'recusada' ? 'm-NA' : 'm-A'}">${esc(STATUS[s.status] ?? s.status)}</span></div>
      <p>${esc(s.texto)}</p>
      <div class="linha-btn">${Object.entries(STATUS).filter(([k]) => k !== s.status).map(([k, r]) => `<button class="mini" data-acao="vz-status" data-id="${esc(s.id)}" data-v="${k}">${r}</button>`).join('')}</div>
      <label>Resposta para o aluno (ele vê)</label><textarea class="fc-edita" rows="2" maxlength="300" data-vz="resposta" data-id="${esc(s.id)}">${esc(s.resposta ?? '')}</textarea></li>`;
  return `<section class="fc-bloco"><h3>Caixa de sugestões${novas ? ` · ${novas} nova(s)` : ''}</h3>
    <p class="nota">Só você lê. Cada aluno manda até 3 por mundo. "No jogo" significa que a ideia já foi usada: combine com o aluno antes de usar o nome dele.</p>
    <ul class="fech-lista">${lista.map(item).join('') || '<li class="vazio">Nenhuma sugestão ainda.</li>'}</ul></section>`;
}

export function textoReferencias(refs) {
  return Object.values(refs).filter((g) => g.itens.length).map((g) => `${g.rotulo}:\n${g.itens.map((i) => `- ${i.nome}${i.qtd > 1 ? ` (${i.qtd})` : ''}`).join('\n')}`).join('\n\n');
}

function blocoReferencias(st, ativos) {
  const refs = referencias({ alunos: ativos, progresso: st.progresso ?? {}, fases: fasesDoMundo(st) });
  const total = Object.values(refs).reduce((s, g) => s + g.itens.length, 0);
  const nomes = st.vozNomes === true;
  const por = new Map(ativos.map((a) => [a.uid, a]));
  return `<section class="fc-bloco"><h3>Referências da turma</h3>
    <p class="nota">Tirado do que os alunos escreveram na fase 1-1. Use para escrever as próximas fases e para o Ancião das Referências. O humor nunca é às custas de um aluno.</p>
    <div class="linha-btn"><button class="mini" data-acao="vz-copiar-ref">Copiar a lista</button><button class="mini ${nomes ? 'ok cheio' : ''}" data-acao="vz-ref-nomes">${nomes ? 'Mostrando quem citou' : 'Mostrar quem citou'}</button></div>
    <p class="nota" id="vz-msg"></p>
    ${total ? Object.values(refs).map((g) => `<h4>${esc(g.rotulo)} (${g.itens.length})</h4><p>${g.itens.map((i) => `${esc(i.nome)}${i.qtd > 1 ? ` <strong>×${i.qtd}</strong>` : ''}${nomes ? ` <span class="nota">(${i.quem.map((u) => esc(nomeDe(por.get(u)))).join(', ')})</span>` : ''}`).join(' · ')}</p>`).join('') : '<p class="vazio">Ainda não há referências escritas.</p>'}</section>`;
}

function blocoEnquete(st, ativos) {
  const id = idEnquete(st.turma, st.mundoId ?? 'm1');
  const enq = (st.enquetes ?? []).find((e) => e.id === id);
  if (!enq) {
    return `<section class="fc-bloco"><h3>Enquete do fim do mundo</h3><p class="nota">Três perguntas: a fase mais interessante, o que mais ajudou a aprender e uma coisa para melhorar. Os alunos veem um cartão na lista de fases.</p>
      <div class="linha-btn"><button class="botao" data-acao="vz-enq-abrir">Abrir a enquete para a turma</button></div></section>`;
  }
  const respostas = (st.enqueteRespostas ?? []).filter((r) => r.enquete === id);
  const por = contarEnquete(enq, respostas);
  const grupo = (p) => (p.tipo === 'texto'
    ? `<h4>${esc(p.titulo)}</h4>${p.textos.length ? `<ul>${p.textos.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="vazio">Sem respostas.</p>'}`
    : `<h4>${esc(p.titulo)}</h4><ul class="resultado-voto">${p.opcoes.map((o) => `<li><span>${esc(o.texto)}</span><span class="barra-voto"><span style="width:${p.total ? Math.round((100 * p.contagem[o.id]) / p.total) : 0}%"></span></span><strong>${p.contagem[o.id]}</strong></li>`).join('')}</ul>`);
  return `<section class="fc-bloco"><h3>Enquete do fim do mundo · ${enq.estado === 'aberta' ? 'aberta' : 'encerrada'}</h3>
    <p>${respostas.length} de ${ativos.length} aluno(s) responderam. A tela mostra só o conjunto; o banco guarda quem respondeu.</p>
    ${por.map(grupo).join('')}
    <div class="linha-btn">${enq.estado === 'aberta' ? '<button class="botao" data-acao="vz-enq-fechar">Encerrar a enquete</button>' : '<button class="mini" data-acao="vz-enq-reabrir">Reabrir</button>'}</div></section>`;
}

export function htmlVoz(st, ativos) {
  return `${blocoSugestoes(st, ativos)}${blocoReferencias(st, ativos)}${blocoEnquete(st, ativos)}`;
}

export async function tratarVoz(acao, b, st, ativos, desenhar) {
  if (acao === 'vz-status') await updateDoc(doc(db, 'sugestoes', b.dataset.id), { status: b.dataset.v });
  else if (acao === 'vz-ref-nomes') { st.vozNomes = !st.vozNomes; desenhar(); }
  else if (acao === 'vz-copiar-ref') {
    const t = textoReferencias(referencias({ alunos: ativos, progresso: st.progresso ?? {}, fases: fasesDoMundo(st) }));
    const msg = document.getElementById('vz-msg');
    try { await navigator.clipboard.writeText(t); if (msg) msg.textContent = 'Lista copiada.'; } catch { if (msg) msg.textContent = 'Não consegui copiar neste navegador.'; }
  } else if (acao === 'vz-enq-abrir') {
    const mundo = st.mundoId ?? 'm1';
    if (!confirm('Abrir a enquete? Os alunos da turma veem o cartão na lista de fases.')) return;
    await setDoc(doc(db, 'enquetes', idEnquete(st.turma, mundo)), { turma: st.turma, mundo, estado: 'aberta', perguntas: perguntasPadrao(fasesDoMundo(st).filter((f) => f.mundo === mundo).sort((a, c) => (a.ordem ?? 0) - (c.ordem ?? 0))), abertaEm: serverTimestamp() });
  } else if (acao === 'vz-enq-fechar' || acao === 'vz-enq-reabrir') {
    await updateDoc(doc(db, 'enquetes', idEnquete(st.turma, st.mundoId ?? 'm1')), { estado: acao === 'vz-enq-fechar' ? 'fechada' : 'aberta' });
  }
}

export async function mudarVoz(el) {
  if (el?.dataset?.vz !== 'resposta') return false;
  await updateDoc(doc(db, 'sugestoes', el.dataset.id), { resposta: el.value.trim().slice(0, 300) });
  return true;
}
