// Cartas do Bimestre do lado do professor (passo 5 do fechamento): prévia, envio, reenvio e recolhimento.
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { nomeDe } from './alunos.js';
import { esc } from './ui.js';
import { idCarta, montarCarta, cartaMudou, prontaParaEnviar, pendenciasDaCarta } from './cartas.js';
import { htmlPapel } from './cartasAluno.js';

// o guia é o do mundo do bimestre; se esse mundo ainda não existir, o do mundo aberto na tela
const guiaDe = (st, bim) => st.mundos?.[`m${bim}`]?.guia ?? st.mundo?.guia;

export function planoDasCartas(st, bim, linhas) {
  return linhas.map((linha) => {
    const id = idCarta(linha.aluno.uid, bim);
    const nova = montarCarta({ bim, linha, guia: guiaDe(st, bim) });
    const guardada = st.cartas?.[id] ?? null;
    const enviada = Boolean(guardada && !guardada.recolhida);
    const pronta = prontaParaEnviar(linha);
    return { linha, id, nova, guardada, enviada, pronta, mudou: enviada && pronta && cartaMudou(guardada, nova), pendencias: pendenciasDaCarta(linha, nova) };
  });
}

export function htmlCartas(st, bim, linhas) {
  if (!linhas.length) return '<p class="vazio">Nenhum aluno ativo.</p>';
  const plano = planoDasCartas(st, bim, linhas);
  const aEnviar = plano.filter((p) => p.pronta && (!p.enviada || p.mudou));
  const enviadas = plano.filter((p) => p.enviada);
  const semRevisao = plano.filter((p) => !p.pronta && !p.enviada).length;
  const comPendencia = aEnviar.filter((p) => p.pendencias.length);
  const item = (p) => `<li class="fc-rec"><div class="fech-topo"><span class="num">${p.linha.aluno.numeroChamada ?? '—'}</span><strong>${esc(nomeDe(p.linha.aluno))}</strong>
      <span class="chip ${p.enviada ? (p.guardada.lidaEm ? 'm-A' : 'm-PA') : 'sem-evid'}">${p.enviada ? (p.guardada.lidaEm ? 'lida ✓' : 'enviada, ainda não lida') : p.pronta ? 'pronta para enviar' : 'texto não revisado'}</span>
      ${p.mudou ? '<span class="chip m-PA">mudou: envie de novo</span>' : ''}${p.pendencias.map((x) => `<span class="chip m-NA">${x}</span>`).join('')}</div>
    ${p.pronta ? `<details><summary>${p.enviada && !p.mudou ? 'Ver a carta' : 'Prévia: o que o aluno vai ver'}</summary>${htmlPapel(p.nova, p.linha.aluno.apelido)}</details>` : ''}</li>`;
  return `<p class="nota">A carta leva o feedback revisado (os cinco campos num parágrafo, inclusive as observações) e as menções finais. Só você decide quando enviar, normalmente na abertura do mundo seguinte. Cada aluno vê apenas a própria.</p>
    ${comPendencia.length ? `<div class="alerta"><strong>Confira antes de enviar</strong><p>${comPendencia.map((p) => `${esc(nomeDe(p.linha.aluno))} (${p.pendencias.join(', ')})`).join('; ')}.</p></div>` : ''}
    <p><strong>${plano.length}</strong> aluno(s) · <strong>${enviadas.length}</strong> carta(s) enviada(s) · <strong>${enviadas.filter((p) => p.guardada.lidaEm).length}</strong> lida(s)${semRevisao ? ` · <strong>${semRevisao}</strong> sem texto revisado (passo 3)` : ''}</p>
    <div class="linha-btn">
      <button class="botao" data-acao="fc-ct-enviar" ${aEnviar.length ? '' : 'disabled'}>${aEnviar.length ? `Entregar ${aEnviar.length} carta(s)` : enviadas.length ? 'Nada novo para enviar' : 'Revise os textos para enviar'}</button>
      ${enviadas.length ? '<button class="mini ruim" data-acao="fc-ct-recolher">Recolher as cartas</button>' : ''}</div>
    <p class="erro" id="fc-msg"></p>
    <ul class="fech-lista">${plano.map(item).join('')}</ul>`;
}

async function emLotes(itens, gravar) {
  for (let i = 0; i < itens.length; i += 400) {
    const lote = writeBatch(db);
    itens.slice(i, i + 400).forEach((x) => gravar(lote, x));
    await lote.commit();
  }
}
const refCarta = (id) => doc(db, 'cartas', id);

export async function tratarCartas(acao, { st, bim, linhas }) {
  const plano = planoDasCartas(st, bim, linhas);
  if (acao === 'fc-ct-enviar') {
    const alvo = plano.filter((p) => p.pronta && (!p.enviada || p.mudou));
    if (!alvo.length) return;
    const pend = alvo.filter((p) => p.pendencias.length).length;
    if (!confirm(`Entregar ${alvo.length} carta(s) agora? Os alunos veem na hora.${pend ? ` Atenção: ${pend} com pendência.` : ''}`)) return;
    // carta reenviada volta como nova
    await emLotes(alvo, (lote, p) => lote.set(refCarta(p.id), { uid: p.linha.aluno.uid, turma: st.turma, bim, ...p.nova, recolhida: false, enviadaEm: serverTimestamp() }));
  } else if (acao === 'fc-ct-recolher') {
    if (!confirm('Recolher as cartas deste bimestre? Elas somem da tela dos alunos até você enviar de novo.')) return;
    await emLotes(plano.filter((p) => p.enviada), (lote, p) => lote.update(refCarta(p.id), { recolhida: true }));
  }
}
