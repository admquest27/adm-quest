// Trilha do Viajante do lado do professor: sugestão, criação, ajuste e confirmação, na ficha do aluno.
import { doc, setDoc, deleteDoc, updateDoc, serverTimestamp, deleteField } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { fasesPerdidas, sugerirItens, itemDaFase, andamento, aluno_marca, novoIdLivre } from './trilhas.js';
import { formatar } from './agenda.js';

const fasesDoMundo = (st) => (st.fasesTodas?.length ? st.fasesTodas : st.fases).filter((f) => !f.arquivada && !['chefao', 'excel'].includes(f.tipo));
const turmaDe = (st) => st.turmas.find((t) => t.id === st.turma);

// alunos ativos que entraram depois de fases essenciais e ainda não têm trilha (aviso em Hoje)
export function semTrilha(st, ativos) {
  return ativos.filter((a) => !st.trilhas?.[a.uid] && fasesPerdidas(a, fasesDoMundo(st), turmaDe(st)).length);
}

export function htmlTrilhaProfessor(st, aluno) {
  const trilha = st.trilhas?.[aluno.uid] ?? null;
  const marcas = st.trilhasMarcas?.[aluno.uid] ?? null;
  const fases = fasesDoMundo(st);
  const perdidas = fasesPerdidas(aluno, fases, turmaDe(st));
  if (!trilha) {
    return `<section class="fc-bloco"><h3>Trilha do Viajante</h3>
      <p class="nota">${aluno.dataEntrada ? `Entrou em ${esc(formatar(aluno.dataEntrada))}.` : 'Sem data de entrada registrada (Editar cadastro).'} ${perdidas.length
    ? `Antes da entrada a turma abriu ${perdidas.length} fase(s) essencial(is): ${perdidas.map((f) => esc(f.codigo)).join(', ')}.` : 'A turma não abriu fases essenciais antes da entrada.'}</p>
      <div class="linha-btn"><button class="botao ${perdidas.length ? '' : 'secundario'}" data-acao="tv-criar" data-uid="${esc(aluno.uid)}">Criar a trilha${perdidas.length ? ' com essas fases' : ''}</button></div></section>`;
  }
  const a = andamento(trilha, marcas);
  const jaTem = new Set(trilha.itens.map((i) => i.fase).filter(Boolean));
  const item = (i) => {
    const conf = Boolean(trilha.confirmados?.[i.id]); const feito = marcas?.feitos?.[i.id] === true;
    return `<li class="fc-rec"><div class="fech-topo"><strong>${esc(i.titulo)}</strong>
      <span class="chip ${conf ? 'm-A' : feito ? 'm-PA' : 'sem-evid'}">${conf ? 'confirmado' : feito ? 'aluno marcou' : aluno_marca(i) ? 'pendente' : 'conversa pendente'}</span>${i.tipo === 'fase' ? '<span class="chip">vale AdmBux</span>' : ''}</div>
      <div class="linha-btn"><button class="mini ${conf ? '' : 'ok'}" data-acao="tv-confirmar" data-uid="${esc(aluno.uid)}" data-id="${esc(i.id)}">${conf ? 'Desfazer confirmação' : 'Confirmar'}</button>
        <button class="mini ruim" data-acao="tv-tirar" data-uid="${esc(aluno.uid)}" data-id="${esc(i.id)}">Tirar da trilha</button></div></li>`;
  };
  const faltam = fases.filter((f) => !jaTem.has(f.id));
  return `<section class="fc-bloco"><h3>Trilha do Viajante</h3>
    <p><strong>${a.confirmados} de ${a.total}</strong> itens confirmados · ${a.feitos} marcados pelo aluno. Cada fase confirmada rende AdmBux como uma fase validada, sem menção.</p>
    <ul class="fech-lista">${trilha.itens.map(item).join('')}</ul>
    <details><summary>Acrescentar um item</summary>
      <div class="form">${faltam.length ? `<label for="tv-fase">Uma fase</label><select id="tv-fase">${faltam.map((f) => `<option value="${esc(f.id)}">${esc(f.codigo)} ${esc(f.nome)}</option>`).join('')}</select>
        <div class="linha-btn"><button class="mini" data-acao="tv-add-fase" data-uid="${esc(aluno.uid)}">Acrescentar a fase</button></div>` : ''}
        <label for="tv-titulo">Ou um item livre (por exemplo, um desafio de Excel)</label><input id="tv-titulo" maxlength="80" placeholder="Título">
        <textarea id="tv-texto" rows="2" maxlength="400" placeholder="O que fazer"></textarea>
        <div class="linha-btn"><button class="mini" data-acao="tv-add-livre" data-uid="${esc(aluno.uid)}">Acrescentar item livre</button></div></div></details>
    <div class="linha-btn"><button class="mini ruim" data-acao="tv-apagar" data-uid="${esc(aluno.uid)}">Apagar a trilha</button></div></section>`;
}

const ref = (uid) => doc(db, 'trilhas', uid);

export async function tratarTrilha(acao, b, st) {
  const uid = b.dataset.uid; const aluno = st.alunos.find((x) => x.uid === uid);
  const trilha = st.trilhas?.[uid];
  if (acao === 'tv-criar') {
    await setDoc(ref(uid), { uid, turma: aluno.turma, itens: sugerirItens(aluno, fasesDoMundo(st), turmaDe(st)), confirmados: {}, criadaEm: serverTimestamp() });
  } else if (acao === 'tv-apagar') {
    if (confirm('Apagar a trilha deste aluno? O que ele marcou também deixa de contar.')) await deleteDoc(ref(uid));
  } else if (acao === 'tv-confirmar') {
    const ja = Boolean(trilha.confirmados?.[b.dataset.id]);
    await updateDoc(ref(uid), { [`confirmados.${b.dataset.id}`]: ja ? deleteField() : Date.now() });
  } else if (acao === 'tv-tirar') {
    await setDoc(ref(uid), { ...trilha, itens: trilha.itens.filter((i) => i.id !== b.dataset.id), confirmados: Object.fromEntries(Object.entries(trilha.confirmados ?? {}).filter(([k]) => k !== b.dataset.id)) });
  } else if (acao === 'tv-add-fase') {
    const f = fasesDoMundo(st).find((x) => x.id === document.getElementById('tv-fase')?.value);
    if (f) await updateDoc(ref(uid), { itens: [...trilha.itens, itemDaFase(f)] });
  } else if (acao === 'tv-add-livre') {
    const titulo = document.getElementById('tv-titulo')?.value.trim();
    if (!titulo) return;
    await updateDoc(ref(uid), { itens: [...trilha.itens, { id: novoIdLivre(trilha.itens), tipo: 'livre', titulo, texto: document.getElementById('tv-texto')?.value.trim() ?? '' }] });
  }
}
