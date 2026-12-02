// Gestos da guilda, do lado do professor: avisos que os alunos mandaram sobre um gesto recebido.
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { FRASES } from './gestos.js';

const dia = (d) => `${String(d % 100).padStart(2, '0')}/${String(Math.floor(d / 100) % 100).padStart(2, '0')}`;

// Lista dos avisos ainda abertos da turma (os mais novos primeiro).
export function htmlAvisosGestos(st, ativos) {
  const apelido = (u) => ativos.find((a) => a.uid === u)?.apelido ?? 'aluno';
  const lista = (st.gestosAvisos ?? []).filter((a) => ativos.some((x) => x.uid === a.de || x.uid === a.para)).sort((a, b) => (b.em?.toMillis?.() ?? 0) - (a.em?.toMillis?.() ?? 0));
  return `<div class="px-card"><h2>Avisos sobre gestos</h2>
    <p class="nota">Quando um aluno avisa sobre um gesto que recebeu, ele aparece aqui. Só você vê. Os gestos são frases prontas e positivas; um aviso costuma pedir uma conversa, não uma punição.</p>
    ${lista.length ? `<ul class="lista">${lista.map((a) => `<li class="aluno"><div class="nome"><strong>${esc(apelido(a.para))}</strong> avisou sobre um gesto de <strong>${esc(apelido(a.de))}</strong><br><span class="nota">“${esc(FRASES[a.tipo] ?? '')}” · ${esc(dia(Number(String(a.gesto).split('_').pop())))}</span></div>
      <button class="mini" data-acao="gv-resolver" data-id="${esc(a.id)}">Marcar como resolvido</button></li>`).join('')}</ul>` : '<p class="nota">Nenhum aviso aberto.</p>'}</div>`;
}

export async function tratarGestos(acao, b) {
  if (acao === 'gv-resolver') await deleteDoc(doc(db, 'gestosAvisos', b.dataset.id));
}
