// Corrida do Castelo do lado do aluno: cartão em Fases, tela cheia com o avatar de costas e o registro do resultado.
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { esc } from './ui.js';
import { folha } from './avatar.js';
import { diaDe } from './gestos.js';
import { premioDaCorrida, configCorrida } from './corridaRegras.js';

// Cartão que fica na aba Fases quando o professor liga o recurso.
export function htmlCartaoCorrida(registro) {
  const sub = registro?.recorde ? `Seu recorde: ${registro.recorde} pontos` : 'Corra com o seu avatar pelo caminho do castelo';
  return `<button type="button" class="jg-missao corrida" data-corrida-abrir><span class="selo-carta" aria-hidden="true">★</span>
    <span class="txt"><strong>Corrida do Castelo</strong><small>${esc(sub)}</small></span><span class="chip sit-andamento">Jogar</span></button>`;
}

// Tira com os 9 quadros do avatar de costas (linha 0 da folha de andar), no tamanho que a corrida usa.
async function tiraDeCostas(avatar) {
  const f = await folha(avatar, 'walk');
  const c = document.createElement('canvas'); c.width = 9 * 64; c.height = 64;
  c.getContext('2d').drawImage(f, 0, 0, 9 * 64, 64, 0, 0, 9 * 64, 64);
  return c;
}

// Sprites e ladrilhos do próprio mapa (atlas LPC), para a corrida ter a cara do jogo. Se não carregarem, a corrida usa desenhos simples.
let arteCarregada = null;
function carregarArte() {
  if (arteCarregada) return arteCarregada;
  const base = `${import.meta.env.BASE_URL}mapa/lpc/`;
  const imagem = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  arteCarregada = Promise.all([fetch(`${base}atlas.json`).then((r) => r.json()), imagem(`${base}atlas.png`), imagem(`${base}tijolo.png`)])
    .then(([json, img, tijolo]) => ({ img, tijolo, fr: Object.fromEntries(Object.entries(json.frames).map(([k, v]) => [k, v.frame])) }))
    .catch(() => { arteCarregada = null; return null; });
  return arteCarregada;
}

// opcoes: { alvo, turma, mundo, avatar, registro, eco, ver, mostrarAdmBux, aoFechar }
export async function abrirCorrida(opcoes) {
  const { alvo, turma, mundo, avatar, eco, ver, mostrarAdmBux, aoFechar } = opcoes;
  let atual = opcoes.registro ?? null;
  const raiz = document.createElement('div');
  raiz.className = 'corrida-tela';
  raiz.innerHTML = `<div class="corrida-barra"><button type="button" class="mini" id="cor-sair">Sair</button><span class="corrida-info" id="cor-info"></span><button type="button" class="mini" id="cor-som" aria-pressed="true">Som</button></div>
    <div class="corrida-palco"><canvas id="cor-tela" aria-label="Corrida do Castelo. Deslize para jogar."></canvas></div>
    <p class="corrida-msg" id="cor-msg" aria-live="polite"></p>`;
  document.body.appendChild(raiz);
  const msg = (t) => { raiz.querySelector('#cor-msg').textContent = t; };
  const info = () => { raiz.querySelector('#cor-info').textContent = atual?.recorde ? `Recorde: ${atual.recorde}` : ''; };
  info();
  let jogo = null;
  const fechar = () => { jogo?.destruir(); raiz.remove(); aoFechar?.(); };
  raiz.querySelector('#cor-sair').addEventListener('click', fechar);
  let tira = null;
  const arte = await carregarArte();
  if (!raiz.isConnected) return;
  try { tira = await tiraDeCostas(avatar); } catch { msg('Não consegui montar o seu avatar, mas dá para correr assim mesmo.'); }
  if (!raiz.isConnected) return;

  const salvar = async ({ metros, pontos }) => {
    if (ver) return;
    const dia = String(diaDe());
    const premio = premioDaCorrida({ doc: atual, dia, metros, eco });
    const cfg = configCorrida(eco);
    try {
      const id = `${alvo}_${mundo}`;
      if (!atual) {
        const novo = { uid: alvo, turma, mundo, recorde: pontos, partidas: 1, dias: premio.ganha ? { [dia]: true } : {} };
        await setDoc(doc(db, 'corridas', id), { ...novo, atualizadoEm: serverTimestamp() });
        atual = novo;
      } else {
        const dados = { recorde: Math.max(atual.recorde ?? 0, pontos), partidas: (atual.partidas ?? 0) + 1, atualizadoEm: serverTimestamp() };
        if (premio.ganha) dados[`dias.${dia}`] = true;
        await updateDoc(doc(db, 'corridas', id), dados);
        atual = { ...atual, recorde: dados.recorde, partidas: dados.partidas, dias: premio.ganha ? { ...(atual.dias ?? {}), [dia]: true } : atual.dias };
      }
      info();
      if (!mostrarAdmBux) msg('');
      else if (premio.ganha) msg(`Você ganhou ${premio.valor} AdmBux pela corrida de hoje!`);
      else if (premio.motivo === 'curta') msg(`Corra mais de ${cfg.metros} m para ganhar o prêmio do dia.`);
      else if (premio.motivo === 'hoje') msg('O prêmio de hoje já foi. Continue correndo pelo recorde!');
      else msg('Você já chegou ao limite de AdmBux da corrida neste mundo. Continue pelo recorde!');
    } catch { msg('Não deu para guardar o resultado agora. Confira a internet.'); }
  };

  const { iniciarCorrida } = await import('./corrida.js');
  if (!raiz.isConnected) return;
  const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim() || undefined;
  jogo = iniciarCorrida(raiz.querySelector('#cor-tela'), tira, { arte, fonte: { titulo: css('--f-titulo'), texto: css('--f-texto') }, recorde: atual?.recorde ?? 0, aoFim: salvar, aoComecar: () => msg('') });
  raiz._jogo = jogo; // gancho para os testes visuais
  const botaoSom = raiz.querySelector('#cor-som');
  const mostraSom = () => { botaoSom.textContent = jogo.som() ? 'Som ligado' : 'Som desligado'; botaoSom.setAttribute('aria-pressed', String(jogo.som())); };
  mostraSom(); botaoSom.addEventListener('click', () => { jogo.alternarSom(); mostraSom(); });
  return { fechar };
}
