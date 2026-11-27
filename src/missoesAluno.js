// Missão Pessoal na tela do aluno: o cartão na lista de fases e a tela da missão. Funções puras de HTML,
// mais a gravação da resposta.
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { htmlTela } from './jogo.js';
import { idMissao, statusMissao, ROTULO_ALUNO, INTRO } from './missoes.js';

const CHIP = { nova: 'sit-inicio', comecada: 'sit-andamento', enviada: 'sit-concluida', recebida: 'sit-validada' };

// O cartão é igual para todo mundo: nada nele revela o tipo da missão.
export function htmlCartaoMissao(m, entrega) {
  const s = statusMissao(m, entrega);
  return `<button type="button" class="jg-missao ${s === 'recebida' ? 'feita' : ''}" data-missao-abrir="${m.bim}"><span class="selo-carta" aria-hidden="true">✉</span>
    <span class="txt"><strong>Missão Pessoal</strong><small>${m.bim}º bimestre · só você vê</small></span><span class="chip ${CHIP[s]}">${ROTULO_ALUNO[s]}</span></button>`;
}

export function htmlMissao({ m, entrega, rec, ver, aviso }) {
  const s = statusMissao(m, entrega);
  const travada = ver || s === 'enviada' || s === 'recebida';
  const respostas = entrega?.respostas ?? {};
  const tarefas = m.tarefas.map((t, i) => `<li class="ms-tarefa"><h2><span class="num">${i + 1}</span> ${esc(t.titulo)}</h2>
      <p class="nota">${esc(t.contexto)}</p><p><strong>O que entregar:</strong> ${esc(t.entregar)}</p>
      <label for="ms-${i}">Sua resposta</label><textarea id="ms-${i}" rows="4" maxlength="3000" data-missao="${esc(t.id)}" ${travada ? 'disabled' : ''}>${esc(respostas[t.id] ?? '')}</textarea></li>`).join('');
  const rodape = ver ? ''
    : s === 'recebida' ? '<p class="banner">O professor recebeu a sua missão. Parabéns por concluir!</p>'
      : s === 'enviada' ? '<p class="banner">Missão enviada. Se quiser mudar algo, dá para reabrir enquanto o professor não receber.</p><button type="button" class="botao secundario" data-missao-reabrir>Reabrir para editar</button>'
        : `<label class="check"><input type="checkbox" data-missao-maos ${entrega?.emMaos ? 'checked' : ''}> Vou entregar (ou já entreguei) em mãos, no caderno ou em papel</label>
          <button type="button" class="botao" data-missao-enviar>Enviar missão</button>`;
  return htmlTela({
    aba: 'fases', rec, selo: `${m.bim}º BIMESTRE`, titulo: 'Missão Pessoal', voltar: 'voltar', textoVoltar: 'Voltar',
    corpo: `<p class="ms-intro">${esc(INTRO[m.tipo] ?? INTRO.bonus)}</p><ul class="lista ms-lista">${tarefas}</ul>
      <p class="erro" id="msg">${esc(aviso ?? '')}</p>${rodape}`,
  });
}

// Grava só o que mudou; o resto da entrega continua como está.
export function gravarEntrega({ uid, turma, bim, entrega, mudanca }) {
  const dados = {
    uid, turma, bim,
    emMaos: entrega?.emMaos === true, enviada: entrega?.enviada === true,
    // um mapa vazio apagaria as respostas já salvas: só entra quando a entrega ainda não existe
    ...(entrega ? {} : { respostas: {} }), ...mudanca, atualizadoEm: serverTimestamp(),
  };
  return setDoc(doc(db, 'entregas', idMissao(uid, bim)), dados, { merge: true });
}
