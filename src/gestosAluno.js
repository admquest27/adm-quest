// Mural da turma e gestos da guilda, do lado do aluno.
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { imgAvatar } from './avatar.js';
import { FRASES, idGesto, colegasDaGuilda, podeAcenar } from './gestos.js';
import { textoEtapa } from './mural.js';

const nomeDe = (perfis, uid) => perfis[uid]?.apelido ?? 'Colega';

// Cartão do castelo da turma: só o total, nunca quem contribuiu mais ou menos. A imagem é preenchida depois (preencherTorres).
export function htmlMural(m) {
  return `<section class="mural"><div class="mural-torre"><img data-torre="${m.etapa}" alt="Castelo da turma com ${m.etapa} de 4 grupos de janelas acesos" width="112" height="135"></div>
    <div class="mural-texto"><h2>Castelo da turma</h2><p>${esc(textoEtapa(m))}</p>
    ${m.pct == null ? '' : `<div class="mural-barra" role="img" aria-label="${m.pct}% das fases concluídas pela turma"><i style="width:${m.pct}%"></i></div><p class="nota">${m.pct}% das fases concluídas pela turma</p>`}</div></section>`;
}

// Gestos entre os integrantes da guilda: seis frases prontas, um gesto por colega por dia.
// ctx: { guilda, perfis, eu, ver, dia, enviados, recebidos: { lista, novos }, abertoPara, oculto, aviso }
export function htmlGestos(ctx) {
  const { guilda, perfis, eu, ver, dia, enviados, recebidos, abertoPara, oculto } = ctx;
  const colegas = colegasDaGuilda(guilda, eu);
  if (!colegas.length) return '';
  const livres = new Set(podeAcenar(colegas, enviados, dia));
  const pessoa = (u) => `<span class="pessoa">${imgAvatar(perfis[u]?.avatar, 'avatar pq')}<span>${esc(nomeDe(perfis, u))}</span></span>`;
  const linhas = colegas.map((u) => `<li class="gesto-linha">${pessoa(u)}
    ${ver ? '' : livres.has(u) ? `<button class="mini" data-gesto="abrir" data-p="${esc(u)}" aria-expanded="${abertoPara === u}">Acenar</button>` : '<span class="nota">Já acenou hoje ✓</span>'}
    ${abertoPara === u && livres.has(u) ? `<div class="gesto-frases" role="group" aria-label="Escolha uma frase">${FRASES.map((f, t) => `<button class="mini" data-gesto="enviar" data-p="${esc(u)}" data-t="${t}">${esc(f)}</button>`).join('')}</div>` : ''}</li>`).join('');
  const recebidosHtml = oculto ? '<p class="nota">Você escolheu não ver os gestos recebidos neste aparelho.</p>'
    : recebidos.lista.length
      ? `<ul class="lista gestos-rec">${recebidos.lista.map((g) => `<li class="gesto-rec">${pessoa(g.de)}<span class="gesto-frase">“${esc(FRASES[g.tipo])}”</span>${(g.em ?? 0) > (ctx.visto ?? 0) ? '<span class="selo-novo">novo</span>' : ''}${ver ? '' : `<button class="mini leve" data-gesto="avisar" data-id="${esc(g.id)}">Avisar o professor</button>`}</li>`).join('')}</ul>`
      : '<p class="nota">Nenhum gesto recebido hoje ou ontem.</p>';
  return `<section class="gestos"><h2>Gestos da guilda</h2>
    <p class="nota">Mensagens prontas e positivas para os colegas da guilda. Um gesto por colega por dia.</p>
    <ul class="lista">${linhas}</ul>
    <h3>Recebidos</h3>${recebidosHtml}
    <button class="mini leve" data-gesto="ocultar">${oculto ? 'Mostrar os gestos recebidos' : 'Não mostrar os gestos recebidos'}</button>
    <p class="erro" id="msg-gesto">${esc(ctx.aviso ?? '')}</p></section>`;
}

export const enviarGesto = ({ de, para, turma, grupo, tipo, dia }) => setDoc(doc(db, 'gestos', idGesto(de, para, dia)), { de, para, turma, grupo, tipo, dia, em: serverTimestamp() });

export const avisarProfessor = (g, turma) => setDoc(doc(db, 'gestosAvisos', g.id), { gesto: g.id, de: g.de, para: g.para, turma, tipo: g.tipo, em: serverTimestamp() });
