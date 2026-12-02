// Voz da turma na tela do aluno: caixa de sugestões e enquete. Só HTML e gravação.
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { htmlTela } from './jogo.js';
import { TIPOS, STATUS, LIMITE, MAXIMO, idSugestao, proximaVaga } from './voz.js';

export function htmlCartaoEnquete(enq, resposta) {
  return `<button type="button" class="jg-missao enquete ${resposta ? 'feita' : ''}" data-enquete-abrir><span class="selo-carta" aria-hidden="true">?</span>
    <span class="txt"><strong>Enquete do mundo</strong><small>${resposta ? 'Respondida, dá para mudar enquanto estiver aberta' : '3 perguntas rápidas'}</small></span><span class="chip ${resposta ? 'sit-validada' : 'sit-inicio'}">${resposta ? 'Feita' : 'Nova'}</span></button>`;
}

export function htmlEnquete({ enq, resposta, rec, ver, aviso }) {
  const r = resposta?.respostas ?? {};
  const perguntas = enq.perguntas.map((p, i) => `<li class="ms-tarefa"><h2><span class="num">${i + 1}</span> ${esc(p.titulo)}</h2>${p.tipo === 'texto'
    ? `<textarea rows="3" maxlength="400" data-enq="${esc(p.id)}" ${ver ? 'disabled' : ''}>${esc(r[p.id] ?? '')}</textarea>`
    : `<div class="opcoes-voto">${p.opcoes.map((o) => `<button type="button" class="opcao-voto ${r[p.id] === o.id ? 'sel' : ''}" data-enq-op="${esc(p.id)}" data-v="${esc(o.id)}" ${ver ? 'disabled' : ''}>${esc(o.texto)}</button>`).join('')}</div>`}</li>`).join('');
  return htmlTela({
    aba: 'fases', rec, selo: 'FIM DE MUNDO', titulo: 'Enquete do mundo', voltar: 'voltar', textoVoltar: 'Voltar',
    corpo: `<p class="ms-intro">Três perguntas rápidas sobre este mundo. O professor vê o conjunto das respostas, não a de cada pessoa, mas o jogo guarda quem respondeu para ninguém responder duas vezes.</p>
      <ul class="lista ms-lista">${perguntas}</ul><p class="erro" id="msg">${esc(aviso ?? '')}</p>
      ${ver ? '' : `<button type="button" class="botao" data-enquete-enviar>${resposta ? 'Atualizar as minhas respostas' : 'Enviar'}</button>`}`,
  });
}

export const gravarEnquete = ({ enq, uid, turma, respostas }) => setDoc(doc(db, 'enqueteRespostas', `${enq.id}_${uid}`), { uid, turma, enquete: enq.id, respostas, em: serverTimestamp() });

export function htmlSugestoes({ lista, mundo, rec, ver, aviso }) {
  const minhas = lista.filter((s) => s.mundo === mundo).sort((a, b) => a.n - b.n);
  const vaga = proximaVaga(lista, mundo);
  const form = ver ? '' : vaga
    ? `<section class="ms-tarefa"><h2>Nova sugestão <small class="nota">(${LIMITE - minhas.length} de ${LIMITE} restantes neste mundo)</small></h2>
        <label for="sg-tipo">Sobre o quê?</label><select id="sg-tipo">${Object.entries(TIPOS).map(([k, r]) => `<option value="${k}">${r}</option>`).join('')}</select>
        <label for="sg-texto">Conte a sua ideia (até ${MAXIMO} letras)</label><textarea id="sg-texto" rows="4" maxlength="${MAXIMO}" data-sug></textarea>
        <p class="nota">Só o professor lê. Não escreva nomes de colegas. Se a ideia entrar no jogo, ele combina com você antes de usar o seu nome.</p>
        <p class="erro" id="msg">${esc(aviso ?? '')}</p><button type="button" class="botao" data-sugestao-enviar>Enviar sugestão</button></section>`
    : '<p class="banner">Você já usou as suas 3 sugestões deste mundo. No próximo mundo tem mais.</p>';
  const feitas = minhas.map((s) => `<li class="ms-tarefa"><h2>${esc(TIPOS[s.tipo] ?? 'Ideia')} <span class="chip ${s.status === 'aprovada' || s.status === 'nojogo' ? 'sit-validada' : ''}">${esc(STATUS[s.status] ?? 'Nova')}</span></h2>
      <p>${esc(s.texto)}</p>${s.resposta ? `<p class="banner"><strong>Resposta do professor:</strong> ${esc(s.resposta)}</p>` : ''}</li>`).join('');
  return htmlTela({
    aba: 'fases', rec, selo: 'IDEIAS DA TURMA', titulo: 'Caixa de sugestões', voltar: 'voltar', textoVoltar: 'Voltar',
    corpo: `<p class="ms-intro">Tem uma ideia para o jogo? Um item de avatar, um personagem, um detalhe do mapa? Mande aqui.</p>${form}${feitas ? `<h2>Suas sugestões</h2><ul class="lista ms-lista">${feitas}</ul>` : ''}`,
  });
}

export function gravarSugestao({ uid, turma, mundo, lista, tipo, texto }) {
  const n = proximaVaga(lista, mundo);
  if (!n) return Promise.reject(new Error('sem vaga'));
  return setDoc(doc(db, 'sugestoes', idSugestao(uid, mundo, n)), { uid, turma, mundo, n, tipo, texto, status: 'nova', resposta: '', criadaEm: serverTimestamp() });
}
