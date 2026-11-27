// Missões Pessoais do lado do professor (passo 2 do fechamento): prévia, entrega, respostas e recebimento.
import { doc, setDoc, updateDoc, writeBatch, serverTimestamp, deleteField } from 'firebase/firestore';
import { db } from './firebase.js';
import { nomeDe } from './alunos.js';
import { esc } from './ui.js';
import { precisaDeRecuperacao } from './fechamento.js';
import { idMissao, bonusDe, montarMissao, missaoMudou, statusMissao } from './missoes.js';

const STATUS = { nova: ['sem resposta', 'sem-evid'], comecada: ['começada', 'm-PA'], enviada: ['enviada, para você ler', 'm-PA'], recebida: ['recebida ✓', 'm-A'] };

export function planoDasMissoes(st, bim, linhas, fases) {
  const bonus = bonusDe(bim, st.config?.[`missoes_${bim}`]);
  return linhas.map((linha) => {
    const id = idMissao(linha.aluno.uid, bim);
    const nova = montarMissao({ linha, fases, descricao: st.mundo?.habilidades, bonus });
    const guardada = st.missoes?.[id] ?? null;
    const entregue = Boolean(guardada && !guardada.recolhida);
    // alunos que o jogo aponta e sobre quem o professor ainda não decidiu
    const indecisas = precisaDeRecuperacao(linha.c, linha.fech).filter((h) => h.avaliada !== 'A' && linha.fech?.recup?.[h.cod]?.vai === undefined);
    return { linha, id, nova, guardada, entregue, entrega: st.entregas?.[id] ?? null, mudou: entregue && !guardada.recebida && missaoMudou(guardada, nova), indecisas };
  });
}

// respostas do aluno, para ler aqui e também na lista da recuperação
export function htmlResposta(missao, entrega) {
  if (!missao || !entrega) return '';
  const textos = (missao.tarefas ?? []).filter((t) => String(entrega.respostas?.[t.id] ?? '').trim())
    .map((t) => `<p><strong>${esc(t.titulo)}</strong><br>${esc(entrega.respostas[t.id]).replace(/\n/g, '<br>')}</p>`).join('');
  const maos = entrega.emMaos ? '<p class="nota">Marcou que entrega em mãos.</p>' : '';
  return textos || maos ? `<details><summary>Ver a resposta${entrega.enviada ? '' : ' (ainda não enviada)'}</summary>${textos}${maos}</details>` : '';
}

export function htmlMissoes(st, bim, linhas, fases) {
  if (!linhas.length) return '<p class="vazio">Nenhum aluno ativo.</p>';
  const plano = planoDasMissoes(st, bim, linhas, fases);
  const faltaEntregar = plano.filter((p) => !p.entregue).length;
  const mudaram = plano.filter((p) => p.mudou).length;
  const enviadas = plano.filter((p) => p.entregue && statusMissao(p.guardada, p.entrega) === 'enviada').length;
  const nRec = plano.filter((p) => p.nova.tipo === 'recuperacao').length;
  const indecisos = plano.filter((p) => p.indecisas.length);
  const bonus = bonusDe(bim, st.config?.[`missoes_${bim}`]);
  const item = (p) => {
    const m = p.entregue ? p.guardada : p.nova;
    const s = p.entregue ? statusMissao(p.guardada, p.entrega) : null;
    return `<li class="fc-rec"><div class="fech-topo"><span class="num">${p.linha.aluno.numeroChamada ?? '—'}</span><strong>${esc(nomeDe(p.linha.aluno))}</strong>
        <span class="chip ${m.tipo === 'recuperacao' ? 'm-NA' : ''}">${m.tipo === 'recuperacao' ? 'recuperação' : 'aprofundamento'}</span>
        <span class="chip ${s ? STATUS[s][1] : 'sem-evid'}">${s ? STATUS[s][0] : 'não entregue'}</span>${p.mudou ? '<span class="chip m-PA">mudou: entregue de novo</span>' : ''}</div>
      <details><summary>O que ${p.entregue ? 'recebeu' : 'vai receber'} (${m.tarefas.length} tarefa${m.tarefas.length > 1 ? 's' : ''})</summary>${m.tarefas.map((t) => `<p><strong>${esc(t.titulo)}</strong><br><span class="nota">${esc(t.contexto)}</span><br>${esc(t.entregar)}</p>`).join('')}</details>
      ${htmlResposta(p.guardada, p.entrega)}
      ${p.entregue ? `<div class="linha-btn">${p.guardada.recebida
    ? `<button class="mini" data-acao="fc-ms-desfazer" data-id="${esc(p.id)}">Desfazer recebimento</button>`
    : `<button class="mini ok" data-acao="fc-ms-receber" data-id="${esc(p.id)}">Marcar como recebida</button>`}</div>` : ''}</li>`;
  };
  return `<p class="nota">Cada aluno recebe uma Missão Pessoal com o mesmo nome e o mesmo visual. Só quem você marcou na recuperação (passo 1) recebe a atividade de recuperação; os demais recebem o aprofundamento. Ninguém vê a missão de outra pessoa.</p>
    <p class="nota">"Marcar como recebida" dá a mesma quantidade de AdmBux para qualquer missão e encerra a edição do aluno. O resultado da recuperação continua sendo lançado no passo 1.</p>
    ${indecisos.length ? `<div class="alerta"><strong>Sem decisão sobre a recuperação</strong><p>${indecisos.map((p) => `${esc(nomeDe(p.linha.aluno))} (${p.indecisas.length})`).join(', ')}. Sem marcar no passo 1, não recebem tarefa de recuperação dessas habilidades.</p></div>` : ''}
    <details class="roteiro" data-guarda="ms-bonus"><summary>Texto da missão de aprofundamento</summary>
      ${bonus.map((t, i) => `<fieldset class="form"><legend>Tarefa ${i + 1}</legend>
        ${[['titulo', 'Título', 1], ['contexto', 'Começo (uma frase)', 2], ['entregar', 'O que entregar', 3]].map(([c, r, n]) => `<label>${r}</label><textarea class="fc-edita" rows="${n}" data-fc="ms-bonus" data-i="${i}" data-campo="${c}">${esc(t[c])}</textarea>`).join('')}</fieldset>`).join('')}</details>
    <p><strong>${plano.length}</strong> aluno(s) · <strong>${nRec}</strong> com recuperação · <strong>${plano.length - faltaEntregar}</strong> missão(ões) entregue(s) · <strong>${enviadas}</strong> esperando você</p>
    <div class="linha-btn">
      <button class="botao" data-acao="fc-ms-entregar">${faltaEntregar === plano.length ? 'Entregar as Missões Pessoais' : faltaEntregar || mudaram ? `Entregar o que falta (${faltaEntregar + mudaram})` : 'Tudo entregue ✓'}</button>
      ${enviadas ? `<button class="botao secundario" data-acao="fc-ms-receber-todas">Receber as ${enviadas} enviadas</button>` : ''}
      ${faltaEntregar < plano.length ? '<button class="mini ruim" data-acao="fc-ms-recolher">Recolher as missões</button>' : ''}</div>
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
const refMissao = (id) => doc(db, 'missoes', id);

export async function tratarMissoes(acao, b, { st, bim, linhas, fases }) {
  const plano = planoDasMissoes(st, bim, linhas, fases);
  if (acao === 'fc-ms-entregar') {
    const alvo = plano.filter((p) => !p.entregue || p.mudou);
    if (!alvo.length) return;
    const indecisos = alvo.filter((p) => p.indecisas.length).length;
    if (!confirm(`Entregar ${alvo.length} missão(ões) agora? Os alunos veem na hora.${indecisos ? ` Atenção: ${indecisos} aluno(s) ainda sem decisão sobre a recuperação.` : ''}`)) return;
    await emLotes(alvo, (lote, p) => lote.set(refMissao(p.id), {
      uid: p.linha.aluno.uid, turma: st.turma, bim, tipo: p.nova.tipo, tarefas: p.nova.tarefas, recolhida: false, recebida: false, entregueEm: serverTimestamp(),
    }));
  } else if (acao === 'fc-ms-recolher') {
    if (!confirm('Recolher as missões deste bimestre? Elas somem da tela dos alunos. As respostas ficam guardadas e voltam se você entregar de novo.')) return;
    // as já recebidas ficam: o aluno já ganhou as AdmBux por elas
    await emLotes(plano.filter((p) => p.entregue && !p.guardada.recebida), (lote, p) => lote.update(refMissao(p.id), { recolhida: true }));
  } else if (acao === 'fc-ms-receber') {
    await updateDoc(refMissao(b.dataset.id), { recebida: true, recebidaEm: serverTimestamp() });
  } else if (acao === 'fc-ms-desfazer') {
    if (!confirm('Desfazer o recebimento? As AdmBux desta missão saem do saldo.')) return;
    await updateDoc(refMissao(b.dataset.id), { recebida: false, recebidaEm: deleteField() });
  } else if (acao === 'fc-ms-receber-todas') {
    const alvo = plano.filter((p) => p.entregue && statusMissao(p.guardada, p.entrega) === 'enviada');
    if (!confirm(`Marcar ${alvo.length} missão(ões) como recebidas?`)) return;
    await emLotes(alvo, (lote, p) => lote.update(refMissao(p.id), { recebida: true, recebidaEm: serverTimestamp() }));
  }
}

export async function mudarBonus(el, st, bim) {
  const bonus = bonusDe(bim, st.config?.[`missoes_${bim}`]).map((t) => ({ ...t }));
  bonus[Number(el.dataset.i)][el.dataset.campo] = el.value.trim();
  await setDoc(doc(db, 'config', `missoes_${bim}`), { bonus });
}
