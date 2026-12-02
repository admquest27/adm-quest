// Roleta do Destino: prêmios reais e prêmios "quase", a roleta que hesita e o personagem que empurra o ponteiro.
// Cai sempre no prêmio real que o professor escolheu antes. Nada se liga a menção ou aprovação. Funções puras
// e a animação, que roda só na tela de projeção da sala.
import { esc } from './ui.js';

export const idRoleta = (turma, mundo) => `${turma}_${mundo}`;

// Os "quase" são possíveis e engraçados, para a roleta parar neles de verdade e a turma acreditar por um segundo.
export const PADRAO = {
  m1: {
    reais: ['Tarde de jogos de tabuleiro', 'Item de avatar exclusivo da turma', 'A turma escolhe o cenário de uma fase do Mundo 2', 'Uma sugestão da caixa entra no jogo'],
    quase: ['Uma reunião que poderia ter sido um e-mail', 'O professor dançando a música do jogo', 'Um relatório de 40 páginas sobre o relatório', 'Uma tarde inteira só de planilhas'],
  },
};
export const PADRAO_GERAL = {
  reais: ['Uma tarde de jogos', 'Um item de avatar exclusivo da turma', 'A turma escolhe o cenário de uma fase', 'Uma sugestão da caixa entra no jogo'],
  quase: ['Uma reunião que poderia ter sido um e-mail', 'O professor dançando a música do jogo', 'Um relatório de 40 páginas sobre o relatório', 'Uma tarde inteira só de planilhas'],
};

export const JEITOS = {
  consultor: { rotulo: 'O Consultor empurra o ponteiro', fala: 'Desculpem, esse prêmio depende de um formulário em três vias.' },
  veto: { rotulo: 'A coordenação veta no último segundo', fala: 'VETADO PELA COORDENAÇÃO' },
};

export function roletaPadrao(turma, mundo) {
  const p = PADRAO[mundo] ?? PADRAO_GERAL;
  const premios = [...p.reais.map((texto, i) => ({ id: `r${i + 1}`, texto, real: true })), ...p.quase.map((texto, i) => ({ id: `q${i + 1}`, texto, real: false }))];
  return { turma, mundo, premios, escolhido: 'r1', jeito: 'consultor', fala: JEITOS.consultor.fala, estado: 'pronta' };
}

// Ordem na roda: real, "quase", real, "quase"... com o escolhido em primeiro e um "quase" logo depois dele
// (é nele que a roleta hesita antes de ser empurrada para o escolhido).
export function ordemDaRoda(premios, escolhidoId) {
  const reais = premios.filter((p) => p.real && p.id !== escolhidoId);
  const quase = premios.filter((p) => !p.real);
  const escolhido = premios.find((p) => p.id === escolhidoId);
  const roda = [escolhido];
  let r = 0; let q = 0;
  while (r < reais.length || q < quase.length) {
    if (q < quase.length) roda.push(quase[q++]);
    if (r < reais.length) roda.push(reais[r++]);
  }
  return roda;
}

// A roda gira no sentido horário; o ponteiro fica no topo. O segmento i ocupa [i, i+1) * passo, contado a
// partir do topo, no referencial da roda. Com a roda girada R graus, o ponteiro aponta para o ângulo (360 - R) mod 360.
export const passo = (n) => 360 / n;
export const apontado = (rot, n) => Math.floor((((360 - (rot % 360)) % 360) + 360) % 360 / passo(n)) % n;
// rotação que deixa o ponteiro no meio do segmento i, depois de "voltas" voltas inteiras
export const rotacaoPara = (i, n, voltas = 5, deslocamento = 0) => voltas * 360 + (360 - ((i + 0.5 + deslocamento) * passo(n)) % 360) % 360;

// Hesita no segmento seguinte ao escolhido (índice 1), perto da borda de onde ele vai ser empurrado.
export function planoDeGiro(n, voltas = 5) {
  const hesita = rotacaoPara(1, n, voltas, 0.38);
  const final = rotacaoPara(0, n, voltas);
  return { hesita, final: final >= hesita ? final : final + 360 };
}

// Meta da turma: quem concluiu entre os que estiveram presentes nas fases encerradas. Só informa; nunca tranca nada.
export function metaDaTurma({ fases, estados, alunos, progresso, aval }) {
  let elegiveis = 0; let feitas = 0;
  for (const f of fases.filter((x) => estados[x.id] === 'encerrada' && !['chefao', 'excel'].includes(x.tipo))) {
    for (const a of alunos) {
      if (aval[`${a.uid}_${f.id}`]?.faltou) continue;
      elegiveis += 1;
      if (progresso[`${a.uid}_${f.id}`]?.concluida) feitas += 1;
    }
  }
  return { pct: elegiveis ? Math.round((100 * feitas) / elegiveis) : null, elegiveis };
}

const CORES = ['#f4c542', '#e2753a', '#f2e3b3', '#6fb3a8', '#c2543e', '#8fb86b', '#d9a05b', '#7a9ccf'];

export function htmlRoda(roda) {
  const n = roda.length; const p = passo(n);
  const fundo = `conic-gradient(${roda.map((_, i) => `${CORES[i % CORES.length]} ${i * p}deg ${(i + 1) * p}deg`).join(',')})`;
  const rotulos = roda.map((x, i) => `<div class="rl-rotulo" style="transform: rotate(${(i + 0.5) * p}deg)"><span>${esc(x.texto)}</span></div>`).join('');
  const linhas = roda.map((_, i) => `<i class="rl-linha" style="transform: rotate(${i * p}deg)"></i>`).join('');
  return `<div class="rl-roda-caixa"><div class="rl-ponteiro" aria-hidden="true"></div><div class="rl-roda" id="rl-roda" style="background:${fundo}">${linhas}${rotulos}<div class="rl-centro">ADM<br>QUEST</div></div></div>`;
}

export function htmlProjecaoRoleta(r, meta) {
  const roda = ordemDaRoda(r.premios, r.escolhido);
  return `<div class="projecao rl-proj" id="roleta-proj">
    <div class="rl-barra"><button class="mini" data-acao="rl-sair">Sair da projeção</button>${meta?.pct != null ? `<span class="nota">Meta da turma: ${meta.pct}% das fases concluídas (objetivo: 80%)</span>` : ''}</div>
    <h1>Roleta do Destino</h1>
    <div class="rl-palco">${htmlRoda(roda)}
      <div class="rl-consultor" id="rl-consultor" hidden><div class="rl-retrato" aria-hidden="true">🧐</div><div class="rl-balao" id="rl-balao"></div></div></div>
    <p class="rl-resultado" id="rl-resultado" hidden></p>
    <div class="linha-btn rl-acoes"><button class="botao grande" id="rl-girar" data-acao="rl-girar" ${r.estado === 'girou' ? 'disabled' : ''}>${r.estado === 'girou' ? 'Já girou' : 'Girar a roleta'}</button></div></div>`;
}

const facil = (t) => 1 - (1 - t) ** 3;
const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2);
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

function animar(el, de, ate, ms, curva) {
  return new Promise((ok) => {
    const ini = performance.now();
    const quadro = (agora) => {
      const t = Math.min(1, (agora - ini) / ms);
      el.style.transform = `rotate(${de + (ate - de) * curva(t)}deg)`;
      if (t < 1) requestAnimationFrame(quadro); else ok();
    };
    requestAnimationFrame(quadro);
  });
}

// Gira: dá voltas, quase para no "quase", o personagem (ou o veto) entra em cena e a roda segue até o escolhido.
export async function girar(r, aoTerminar) {
  const roda = ordemDaRoda(r.premios, r.escolhido); const n = roda.length;
  const el = document.getElementById('rl-roda'); const consultor = document.getElementById('rl-consultor'); const balao = document.getElementById('rl-balao');
  if (!el) return;
  const { hesita, final } = planoDeGiro(n);
  await animar(el, 0, hesita, 6500, facil);
  await espera(1400);
  consultor.hidden = false;
  balao.textContent = '';
  if (r.jeito === 'veto') { balao.classList.add('veto'); balao.textContent = r.fala || JEITOS.veto.fala; } else {
    const fala = r.fala || JEITOS.consultor.fala;
    for (let i = 1; i <= fala.length; i++) { balao.textContent = fala.slice(0, i); await espera(34); }
  }
  await espera(1500);
  consultor.classList.add('empurra');
  await animar(el, hesita, final, 1600, suave);
  await espera(500);
  const premio = roda[apontado(final, n)];
  const res = document.getElementById('rl-resultado');
  res.textContent = `A roleta caiu em: ${premio.texto}`; res.hidden = false;
  await aoTerminar?.(premio);
}
