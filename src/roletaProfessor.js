// Roleta do lado do professor (Planejar, Roleta): prêmios, escolha do que vai cair, jeito de travar e projeção.
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { idRoleta, roletaPadrao, JEITOS, metaDaTurma, ordemDaRoda } from './roleta.js';

const turmaDe = (st) => st.turmas.find((t) => t.id === st.turma);
export const roletaAtual = (st) => (st.roletas ?? []).find((r) => r.id === idRoleta(st.turma, st.mundoId ?? 'm1')) ?? null;

export function metaAtual(st, ativos) {
  return metaDaTurma({ fases: (st.fasesTodas?.length ? st.fasesTodas : st.fases).filter((f) => f.mundo === (st.mundoId ?? 'm1')), estados: turmaDe(st)?.estadoFases ?? {}, alunos: ativos, progresso: st.progresso ?? {}, aval: st.aval ?? {} });
}

export function htmlRoleta(st, ativos) {
  const r = roletaAtual(st);
  const meta = metaAtual(st, ativos);
  const metaTxt = meta.pct == null ? 'Ainda não há fases encerradas para medir a meta.' : `Meta da turma: ${meta.pct}% das fases encerradas foram concluídas (objetivo: 80%). É só uma informação: a roleta nunca fica trancada.`;
  if (!r) {
    return `<section class="fc-bloco"><h3>Roleta do Destino</h3>
      <p class="nota">Uma roleta para a sala, no fim do mundo. Ela gira, quase para num prêmio engraçado e possível e, no último instante, cai no prêmio real que você escolheu antes. Nada se liga a menção ou aprovação.</p>
      <p class="nota">${metaTxt}</p>
      <div class="linha-btn"><button class="botao" data-acao="rl-criar">Montar a roleta com os prêmios sugeridos</button></div></section>`;
  }
  const reais = r.premios.filter((p) => p.real); const quase = r.premios.filter((p) => !p.real);
  const linha = (p) => `<li class="rl-premio"><input data-rl="texto" data-id="${esc(p.id)}" value="${esc(p.texto)}" maxlength="60" aria-label="Prêmio">
      ${p.real ? `<label class="check"><input type="radio" name="rl-esc" data-rl="escolhido" data-id="${esc(p.id)}" ${r.escolhido === p.id ? 'checked' : ''}> Vai cair neste</label>` : ''}
      <button class="mini ruim" data-acao="rl-tirar" data-id="${esc(p.id)}" ${(p.real ? reais.length : quase.length) <= 1 ? 'disabled' : ''}>Tirar</button></li>`;
  const pronta = reais.length >= 1 && quase.length >= 1 && reais.some((p) => p.id === r.escolhido) && r.premios.length >= 4;
  return `<section class="fc-bloco"><h3>Roleta do Destino · ${r.estado === 'girou' ? 'já girou' : 'pronta'}</h3>
    <p class="nota">${metaTxt}</p>
    <p class="nota">Os prêmios "quase" também precisam ser possíveis, senão ninguém acredita que a roleta pode parar neles. A roleta nunca cai num deles.</p>
    <h4>Prêmios reais (você escolhe o que vai cair)</h4><ul class="rl-lista">${reais.map(linha).join('')}</ul>
    <div class="linha-btn"><button class="mini" data-acao="rl-add" data-real="1">Acrescentar um prêmio real</button></div>
    <h4>Prêmios "quase" (a roleta hesita neles)</h4><ul class="rl-lista">${quase.map(linha).join('')}</ul>
    <div class="linha-btn"><button class="mini" data-acao="rl-add" data-real="0">Acrescentar um "quase"</button></div>
    <h4>Jeito de travar</h4>
    <select data-rl="jeito">${Object.entries(JEITOS).map(([k, j]) => `<option value="${k}" ${r.jeito === k ? 'selected' : ''}>${esc(j.rotulo)}</option>`).join('')}</select>
    <label for="rl-fala">${r.jeito === 'veto' ? 'Texto do carimbo' : 'O que o Consultor diz'}</label>
    <input id="rl-fala" data-rl="fala" value="${esc(r.fala ?? '')}" maxlength="90">
    ${r.estado === 'girou' ? `<p class="alerta">A roleta caiu em: <strong>${esc(r.resultado ?? '')}</strong>. Os alunos já veem o resultado no celular.</p>` : ''}
    <div class="linha-btn"><button class="botao" data-acao="rl-projetar" ${pronta ? '' : 'disabled'}>Projetar na tela da sala</button>
      ${r.estado === 'girou' ? '<button class="mini" data-acao="rl-refazer">Preparar de novo</button>' : ''}</div></section>`;
}

const ref = (st) => doc(db, 'roletas', idRoleta(st.turma, st.mundoId ?? 'm1'));

export async function tratarRoleta(acao, b, st) {
  const r = roletaAtual(st);
  if (acao === 'rl-criar') await setDoc(ref(st), { ...roletaPadrao(st.turma, st.mundoId ?? 'm1'), criadaEm: serverTimestamp() });
  else if (acao === 'rl-add') {
    const real = b.dataset.real === '1';
    const n = r.premios.filter((p) => p.real === real).length + 1;
    let id = `${real ? 'r' : 'q'}${n}`; while (r.premios.some((p) => p.id === id)) id += 'x';
    await updateDoc(ref(st), { premios: [...r.premios, { id, texto: real ? 'Novo prêmio real' : 'Novo prêmio "quase"', real }] });
  } else if (acao === 'rl-tirar') {
    const premios = r.premios.filter((p) => p.id !== b.dataset.id);
    await updateDoc(ref(st), { premios, escolhido: premios.some((p) => p.id === r.escolhido) ? r.escolhido : premios.find((p) => p.real)?.id ?? '' });
  } else if (acao === 'rl-projetar') { st.projRoleta = true; return 'desenhar'; }
  else if (acao === 'rl-sair') { st.projRoleta = false; return 'desenhar'; }
  else if (acao === 'rl-refazer') {
    if (confirm('Preparar a roleta de novo? O resultado some da tela dos alunos até ela girar outra vez.')) await updateDoc(ref(st), { estado: 'pronta', resultado: '' });
  }
  return null;
}

export async function mudarRoleta(el, st) {
  const k = el?.dataset?.rl; if (!k) return false;
  const r = roletaAtual(st); if (!r) return true;
  if (k === 'texto') await updateDoc(ref(st), { premios: r.premios.map((p) => (p.id === el.dataset.id ? { ...p, texto: el.value.trim().slice(0, 60) || p.texto } : p)) });
  else if (k === 'escolhido') await updateDoc(ref(st), { escolhido: el.dataset.id });
  else if (k === 'jeito') await updateDoc(ref(st), { jeito: el.value, fala: JEITOS[el.value].fala });
  else if (k === 'fala') await updateDoc(ref(st), { fala: el.value.trim().slice(0, 90) });
  return true;
}

// Grava o resultado quando a roleta termina de girar (os alunos veem o cartão no celular).
export const registrarResultado = (st, premio) => updateDoc(ref(st), { estado: 'girou', resultado: premio.texto, giradaEm: serverTimestamp() });
export { ordemDaRoda };
