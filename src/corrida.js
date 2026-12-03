// Corrida do Castelo: o avatar do aluno corre de costas por três pistas, sem fim. Um gesto por ação:
// deslizar para os lados troca de pista, para cima pula, para baixo rola. Os obstáculos entram aos poucos,
// a velocidade sobe até um limite e o cenário muda a cada 300 m. Desenhado em canvas simples, sem Phaser, para
// abrir rápido em celular fraco, com os mesmos sprites e ladrilhos do mapa (atlas LPC) quando eles carregam.
// As estrelas só valem pontos na corrida (não são AdmBux).

const W = 360; const H = 560; const HOR = 180; const PY = 482; const ZC = 700; const LW = 104; const CX = 180;
const MUNDO_W = 1024; const MUNDO_H = 512; const ROLAR_T = 0.55;
const FONTE_PADRAO = { titulo: 'Fredoka, system-ui, sans-serif', texto: 'Nunito, system-ui, sans-serif' };

// Cenários: céu, cor de fundo do chão (onde o ladrilho não alcança) e como desenhar as laterais.
const CEN = [
  { nome: 'Vila', ceu: ['#7cc3ea', '#e2f1f0'], fundo: '#3b8a37', neblina: '#e2f1f0', montanha: 'rgba(60,80,120,.28)' },
  { nome: 'Floresta', ceu: ['#4c7f78', '#a3c4ad'], fundo: '#245a2c', neblina: '#a3c4ad', montanha: 'rgba(20,50,50,.35)' },
  { nome: 'Ponte do rio', ceu: ['#f2a56c', '#fbe0a8'], fundo: '#1a6a99', neblina: '#fbe0a8', montanha: 'rgba(120,70,60,.3)' },
  { nome: 'Castelo', ceu: ['#2c2a4a', '#7a5278'], fundo: '#3a3452', neblina: '#7a5278', montanha: 'rgba(15,10,40,.45)' },
];

// Elementos do cenário que ficam nas laterais, por cenário (nomes do atlas do mapa) e a escala de cada um.
const LATERAL = [
  { sprites: [['casa-creme', 1.05], ['casa-azul', 1.05], ['casa-amarela', 1.05], ['casa-verde', 1.05], ['casa-tijolo', 1.05], ['copa-1', 1.3], ['copa-2', 1.3], ['copa-3', 1.3], ['cerejeira-a', 1.2], ['banca-vermelha', 1.05], ['coreto', 1.0], ['arbusto-1', 1.2]], poste: 'poste-luz' },
  { sprites: [['pinho-1', 1.4], ['pinho-2', 1.4], ['pinho-alto', 1.3], ['pinho-3', 1.4], ['pinho-fino', 1.4], ['copa-outono', 1.3], ['tronco-3', 1.2], ['arbusto-3', 1.2]], poste: null },
  { sprites: [['cerejeira-a', 1.15], ['palmeira-1', 1.1], ['arbusto-2', 1.3], ['copa-1', 1.1]], poste: 'poste-luz' },
  { sprites: [['torre-grande', 0.95], ['castelo', 1.0], ['torre-relogio', 1.1], ['portao-ferro', 1.1], ['pinho-alto', 1.2]], poste: 'lampiao' },
];
// Obstáculo baixo de cada cenário (a gente pula ou troca de pista)
const BAIXO = [['fardo', 72], ['lenha-2', 72], ['caixas-mercado', 78], ['pallet-mercado', 78]];

// Itens por linha, uma posição por pista: b obstáculo baixo (pular ou trocar), m muro (trocar), r barra alta (rolar),
// c estrela, e escudo, i ímã. Cada etapa traz obstáculos novos e trechos mais apertados.
export const PADROES = [
  [[{ z: 0, it: ['b', 0, 0] }], [{ z: 0, it: [0, 0, 'b'] }], [{ z: 0, it: [0, 'b', 0] }], [{ z: 0, it: ['b', 0, 0] }, { z: 520, it: [0, 0, 'b'] }], [{ z: 0, it: [0, 'c', 0] }, { z: 220, it: [0, 'c', 0] }, { z: 440, it: [0, 'c', 0] }, { z: 660, it: [0, 'c', 0] }]],
  [[{ z: 0, it: ['m', 0, 0] }], [{ z: 0, it: [0, 0, 'm'] }], [{ z: 0, it: ['m', 'b', 0] }], [{ z: 0, it: [0, 'b', 'm'] }], [{ z: 0, it: ['m', 0, 'c'] }, { z: 220, it: ['m', 0, 'c'] }, { z: 440, it: ['m', 0, 'c'] }]],
  [[{ z: 0, it: ['r', 'r', 'r'] }], [{ z: 0, it: ['r', 'r', 'r'] }, { z: 700, it: ['b', 0, 0] }], [{ z: 0, it: [0, 'r', 0] }], [{ z: 0, it: ['b', 'c', 'r'] }], [{ z: 0, it: [0, 0, 'i'] }, { z: 400, it: [0, 'c', 0] }, { z: 600, it: ['c', 0, 'c'] }, { z: 800, it: [0, 'c', 0] }]],
  [[{ z: 0, it: ['m', 'm', 0] }], [{ z: 0, it: [0, 'm', 'm'] }], [{ z: 0, it: ['m', 0, 'm'] }, { z: 600, it: ['r', 'r', 'r'] }], [{ z: 0, it: ['e', 0, 0] }, { z: 500, it: ['m', 'b', 0] }]],
  [[{ z: 0, it: ['b', 'm', 0] }, { z: 420, it: [0, 'm', 'b'] }, { z: 840, it: ['r', 'r', 'r'] }], [{ z: 0, it: ['m', 'b', 'b'] }, { z: 380, it: [0, 'b', 'm'] }], [{ z: 0, it: ['r', 0, 'm'] }, { z: 420, it: ['m', 0, 'r'] }]],
];
export const ETAPA_M = [0, 120, 260, 400, 560];
const DICAS = ['Deslize para cima para pular', 'Muros altos: troque de pista', 'Barras no alto: deslize para baixo', 'Escudo e muros em dupla', 'Trechos combinados'];

const dd = (z) => ZC / (ZC + z);
const yd = (d) => HOR + (PY - HOR) * d;
const xd = (lane, d) => CX + (lane - 1) * LW * d;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const suave = (t) => t * t * (3 - 2 * t);

// tira: imagem ou canvas com os 9 quadros do avatar de costas (576 x 64).
// opcoes: { recorde, arte, fonte, aoFim({ metros, estrelas, pontos }), aoComecar }
// arte: { img (atlas), fr (quadros do atlas por nome), tijolo (imagem 32x32) }, opcional.
export function iniciarCorrida(cv, tira, opcoes = {}) {
  cv.width = W * 2; cv.height = H * 2;
  const ctx = cv.getContext('2d'); ctx.scale(2, 2);
  const A = opcoes.arte ?? null;
  const F = { ...FONTE_PADRAO, ...(opcoes.fonte ?? {}) };
  let estado = 'pronto'; let fimEm = 0; let s = null; let notaFim = 0; let novoRec = false; let recorde = opcoes.recorde ?? 0;
  let vivo = true; let ini = null; let ultimo = performance.now();
  let somLigado = (() => { try { return localStorage.getItem('admq-corrida-som') !== '0'; } catch { return true; } })();

  // ---------- som (pequenos efeitos gerados no aparelho; só começa depois do primeiro toque) ----------
  let audio = null;
  const abrirAudio = () => { if (audio || typeof AudioContext === 'undefined') return; try { audio = new AudioContext(); } catch { audio = null; } };
  const tom = (f0, f1, dur, tipo = 'square', vol = 0.06, atraso = 0) => {
    if (!audio || !somLigado) return;
    const t0 = audio.currentTime + atraso; const o = audio.createOscillator(); const g = audio.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  };
  const ruido = (dur, vol = 0.05) => {
    if (!audio || !somLigado) return;
    const n = Math.floor(audio.sampleRate * dur); const b = audio.createBuffer(1, n, audio.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = audio.createBufferSource(); const g = audio.createGain(); g.gain.value = vol; src.buffer = b; src.connect(g); g.connect(audio.destination); src.start();
  };
  const SOM = {
    estrela: () => { tom(880, 1250, 0.09, 'triangle', 0.07); tom(1320, 1760, 0.12, 'triangle', 0.06, 0.07); },
    pulo: () => tom(260, 620, 0.14, 'square', 0.035),
    rolar: () => ruido(0.22, 0.05),
    bater: () => { tom(180, 50, 0.3, 'sawtooth', 0.09); ruido(0.18, 0.08); },
    poder: () => { tom(520, 520, 0.08, 'triangle', 0.06); tom(660, 660, 0.08, 'triangle', 0.06, 0.08); tom(880, 880, 0.14, 'triangle', 0.06, 0.16); },
    escudo: () => { tom(700, 200, 0.25, 'triangle', 0.08); ruido(0.12, 0.04); },
    fim: () => { tom(440, 330, 0.18, 'triangle', 0.07); tom(330, 220, 0.3, 'triangle', 0.07, 0.17); },
    etapa: () => { tom(392, 392, 0.1, 'triangle', 0.05); tom(523, 523, 0.18, 'triangle', 0.05, 0.1); },
  };

  // ---------- recursos gráficos ----------
  const texto = (t, x, y, tam, cor, al = 'center', fonte = 't', contorno = null) => {
    ctx.font = `${fonte === 'n' ? '800' : '600'} ${tam}px ${fonte === 'n' ? F.texto : F.titulo}`; ctx.textAlign = al; ctx.textBaseline = 'middle';
    if (contorno) { ctx.lineWidth = 4; ctx.strokeStyle = contorno; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); }
    ctx.fillStyle = cor; ctx.fillText(t, x, y);
  };
  const arredonda = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const sprite = (nome, x, yBase, esc, alfa = 1) => {
    const f = A?.fr?.[nome]; if (!f) return false; const w = f.w * esc; const h = f.h * esc; if (w < 1.5) return true;
    if (alfa !== 1) ctx.globalAlpha = alfa;
    ctx.drawImage(A.img, f.x, f.y, f.w, f.h, x - w / 2, yBase - h, w, h);
    if (alfa !== 1) ctx.globalAlpha = 1; return true;
  };
  const ladrilho = (nome, cx, cy) => { const f = A?.fr?.[nome]; if (!f) return null; const c = document.createElement('canvas'); c.width = c.height = 32; c.getContext('2d').drawImage(A.img, f.x + cx * 32, f.y + cy * 32, 32, 32, 0, 0, 32, 32); return c; };
  const pequeno = (lw, lh, desenha) => { const c = document.createElement('canvas'); c.width = lw; c.height = lh; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; desenha(g); return c; };

  // estrela, escudo e ímã em pixel art (canvas pequenos ampliados sem suavizar, no estilo do jogo)
  const ESTRELA = pequeno(22, 22, (g) => {
    const caminho = (r, cx = 11, cy = 11) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.46 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); };
    caminho(10.5); g.fillStyle = '#7a4a00'; g.fill(); caminho(8.3); g.fillStyle = '#ffd23f'; g.fill(); caminho(4.6); g.fillStyle = '#fff1a0'; g.fill(); g.fillStyle = '#fff'; g.fillRect(9, 6, 2, 2);
  });
  const ESCUDO = pequeno(22, 24, (g) => {
    g.fillStyle = '#1d3a6a'; g.beginPath(); g.moveTo(3, 3); g.lineTo(19, 3); g.lineTo(19, 13); g.lineTo(11, 22); g.lineTo(3, 13); g.closePath(); g.fill();
    g.fillStyle = '#5aa8ff'; g.beginPath(); g.moveTo(5, 5); g.lineTo(17, 5); g.lineTo(17, 12.5); g.lineTo(11, 19.5); g.lineTo(5, 12.5); g.closePath(); g.fill();
    g.fillStyle = '#bfe0ff'; g.fillRect(7, 7, 3, 6); g.fillStyle = '#fff'; g.fillRect(7, 7, 3, 2);
  });
  const IMA = pequeno(22, 22, (g) => {
    g.strokeStyle = '#5a1010'; g.lineWidth = 8; g.beginPath(); g.arc(11, 11, 6, Math.PI, 0); g.stroke(); g.fillStyle = '#5a1010'; g.fillRect(1, 11, 8, 9); g.fillRect(13, 11, 8, 9);
    g.strokeStyle = '#e24a3a'; g.lineWidth = 5; g.beginPath(); g.arc(11, 11, 6, Math.PI, 0); g.stroke(); g.fillStyle = '#e24a3a'; g.fillRect(2, 11, 6, 7);
    g.fillRect(14, 11, 6, 7); g.fillStyle = '#eee8f6'; g.fillRect(2, 16, 6, 4); g.fillRect(14, 16, 6, 4);
  });
  // muro de pedra com o mesmo tijolo do castelo
  const MURO = pequeno(92, 140, (g) => {
    if (A?.tijolo) { for (let yy = 0; yy < 140; yy += 32) for (let xx = 0; xx < 92; xx += 32) g.drawImage(A.tijolo, xx, yy); } else { g.fillStyle = '#9d95a8'; g.fillRect(0, 0, 92, 140); }
    g.fillStyle = 'rgba(30,20,50,.22)'; g.fillRect(0, 0, 92, 140); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, 92, 8);
    g.fillStyle = '#2b2236'; g.fillRect(0, 0, 92, 4); g.fillRect(0, 0, 4, 140); g.fillRect(88, 0, 4, 140); g.fillRect(0, 136, 92, 4);
    g.fillStyle = '#c23a2e'; g.fillRect(34, 14, 24, 34); g.fillStyle = '#f2c230'; g.fillRect(43, 22, 6, 18); g.fillRect(38, 29, 16, 5);
  });
  // barra alta de madeira com faixa de aviso
  const BARRA = pequeno(104, 136, (g) => {
    g.fillStyle = '#3a2412'; g.fillRect(4, 18, 10, 118); g.fillRect(90, 18, 10, 118); g.fillStyle = '#6b4424'; g.fillRect(6, 18, 6, 118); g.fillRect(92, 18, 6, 118);
    g.fillStyle = '#2b1a0c'; g.fillRect(0, 12, 104, 30); g.fillStyle = '#e8c06a'; g.fillRect(2, 14, 100, 26);
    g.fillStyle = '#c23a2e'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(2 + i * 18, 14); g.lineTo(12 + i * 18, 14); g.lineTo(2 + i * 18 + 6, 40); g.lineTo(-8 + i * 18 + 6, 40); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(2, 34, 100, 6);
  });

  // ---------- chão visto de cima, em um canvas que é espremido linha a linha para dar a perspectiva ----------
  const chaos = [];
  function construirChao(i) {
    const cv2 = document.createElement('canvas'); cv2.width = MUNDO_W; cv2.height = MUNDO_H; const g = cv2.getContext('2d'); g.imageSmoothingEnabled = false;
    const grama = ladrilho('t-grama', 1, 5); const mato = ladrilho('t-grama', 0, 5); const terra = ladrilho('t-terra', 1, 3); const pedras = ladrilho('t-terra', 1, 5); const agua = ladrilho('t-agua', 1, 5);
    const cor = CEN[i].fundo; const xe = MUNDO_W / 2 - 174; const xd2 = MUNDO_W / 2 + 174;
    const ladrilhar = (t, x0, x1, esc = 2, sorteia = null) => { for (let ty = 0; ty < MUNDO_H; ty += 32 * esc) for (let tx = x0; tx < x1; tx += 32 * esc) { const u = sorteia && hash(tx, ty + i) < 0.18 ? sorteia : t; if (u) g.drawImage(u, tx, ty, 32 * esc, 32 * esc); else { g.fillStyle = cor; g.fillRect(tx, ty, 32 * esc, 32 * esc); } } };
    // laterais
    if (i === 0 || i === 1) { ladrilhar(grama, 0, MUNDO_W, 2, mato); if (i === 1) { g.fillStyle = 'rgba(8,30,20,.38)'; g.fillRect(0, 0, MUNDO_W, MUNDO_H); } }
    else if (i === 2) ladrilhar(agua, 0, MUNDO_W, 2);
    else { if (A?.tijolo) ladrilhar(A.tijolo, 0, MUNDO_W, 2); else ladrilhar(null, 0, MUNDO_W); g.fillStyle = 'rgba(20,10,45,.5)'; g.fillRect(0, 0, MUNDO_W, MUNDO_H); }
    if (i === 0) { for (let k = 0; k < 90; k++) { const x = hash(k, 1) * MUNDO_W; if (x > xe - 20 && x < xd2 + 20) continue; const nm = ['flor-amarela', 'flor-vermelha', 'flor-branca', 'flor-azul'][k % 4]; const f = A?.fr?.[nm]; if (f) g.drawImage(A.img, f.x, f.y, f.w, f.h, x, hash(k, 2) * MUNDO_H, f.w * 1.2, f.h * 1.2); } }
    // a pista
    if (i === 2) {
      for (let v = 0; v < MUNDO_H; v += 24) { const l = 30 + hash(v, 7) * 8; g.fillStyle = `hsl(28,42%,${l}%)`; g.fillRect(xe, v, xd2 - xe, 22); g.fillStyle = 'rgba(30,15,5,.55)'; g.fillRect(xe, v + 22, xd2 - xe, 2); g.fillStyle = 'rgba(30,15,5,.6)'; g.fillRect(xe + 10, v + 8, 3, 3); g.fillRect(xd2 - 14, v + 8, 3, 3); }
      g.fillStyle = '#3a2412'; g.fillRect(xe - 12, 0, 12, MUNDO_H); g.fillRect(xd2, 0, 12, MUNDO_H); g.fillStyle = '#7a5230'; for (let v = 0; v < MUNDO_H; v += 64) { g.fillRect(xe - 16, v, 20, 12); g.fillRect(xd2 - 4, v, 20, 12); }
    } else if (i === 3) {
      for (let ty = 0; ty < MUNDO_H; ty += 64) for (let tx = xe; tx < xd2; tx += 64) { if (A?.tijolo) g.drawImage(A.tijolo, tx, ty, 64, 64); else { g.fillStyle = '#8d8599'; g.fillRect(tx, ty, 64, 64); } }
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(xe, 0, xd2 - xe, MUNDO_H); g.fillStyle = '#241d33'; g.fillRect(xe - 8, 0, 8, MUNDO_H); g.fillRect(xd2, 0, 8, MUNDO_H);
    } else {
      for (let ty = 0; ty < MUNDO_H; ty += 64) for (let tx = xe; tx < xd2; tx += 64) { const u = hash(tx, ty) < 0.35 ? pedras : terra; if (u) g.drawImage(u, tx, ty, 64, 64); else { g.fillStyle = '#b9854e'; g.fillRect(tx, ty, 64, 64); } }
      if (i === 1) { g.fillStyle = 'rgba(30,20,5,.22)'; g.fillRect(xe, 0, xd2 - xe, MUNDO_H); }
      const borda = (x0, dir) => { const gr = g.createLinearGradient(x0, 0, x0 + dir * 16, 0); gr.addColorStop(0, 'rgba(40,25,8,.6)'); gr.addColorStop(1, 'rgba(40,25,8,0)'); g.fillStyle = gr; g.fillRect(dir > 0 ? x0 : x0 - 16, 0, 16, MUNDO_H); };
      borda(xe, 1); borda(xd2, -1);
    }
    // divisórias das pistas, que correm junto com o chão
    g.fillStyle = i === 3 ? 'rgba(255,215,120,.45)' : 'rgba(255,240,205,.3)';
    for (let v = 0; v < MUNDO_H; v += 128) { g.fillRect(MUNDO_W / 2 - LW / 2 - 3, v, 6, 56); g.fillRect(MUNDO_W / 2 + LW / 2 - 3, v, 6, 56); }
    return cv2;
  }
  const chaoDe = (i) => { if (!chaos[i]) chaos[i] = construirChao(i); return chaos[i]; };

  // ---------- estado da partida ----------
  const reset = () => {
    s = { t: 0, dist: 0, lane: 1, laneF: 1, h: 0, vh: 0, slide: 0, pouso: 0, itens: [], prox: 1500, estrelas: 0, escudo: 0, ima: 0, flash: 0, vermelho: 0, aviso: '', avisoT: 0, etapa: -1, trecho: -1, shake: 0, pop: 0, branco: 0, particulas: [], voos: [], flutua: [], poeira: 0, nuvens: Array.from({ length: 5 }, (_, k) => ({ x: hash(k, 9) * W, y: 20 + hash(k, 5) * 90, v: 4 + hash(k, 2) * 6, w: 40 + hash(k, 3) * 50 })) };
  };
  reset();
  const metros = () => Math.floor(s.dist / 100);
  const pontos = () => metros() + s.estrelas * 5;
  const vel = () => Math.min(1400, 800 + s.t * 10);
  const avisar = (t) => { s.aviso = t; s.avisoT = 2.6; };
  const faiscas = (x, y, n, cores, forca = 120, vida = 0.5) => { for (let k = 0; k < n; k++) { const a = Math.random() * 6.3; const v = forca * (0.4 + Math.random() * 0.8); s.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, vida, v0: vida, cor: cores[k % cores.length], tam: 2 + Math.random() * 3 }); } };
  const poeira = (x, y, n) => { for (let k = 0; k < n; k++) s.particulas.push({ x: x + (Math.random() - 0.5) * 24, y, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, vida: 0.4, v0: 0.4, cor: 'rgba(235,215,175,.8)', tam: 3 + Math.random() * 4, g: 0 }); };
  const terminar = () => {
    estado = 'fim'; fimEm = performance.now(); notaFim = pontos(); novoRec = notaFim > recorde; if (novoRec) recorde = notaFim;
    SOM.fim(); opcoes.aoFim?.({ metros: metros(), estrelas: s.estrelas, pontos: notaFim });
  };
  const xJogador = () => CX + (s.laneF - 1) * LW;

  function gerar() {
    const m = metros(); let tier = 0; for (let i = 0; i < ETAPA_M.length; i++) if (m >= ETAPA_M[i]) tier = i;
    if (tier !== s.etapa) { if (s.etapa >= 0 || tier > 0) avisar(DICAS[tier]); s.etapa = tier; }
    while (s.prox < s.dist + 2600) {
      const disp = []; for (let k = 0; k <= tier; k++) PADROES[k].forEach((p) => disp.push(p));
      const novos = PADROES[tier];
      const p = Math.random() < 0.5 ? novos[Math.floor(Math.random() * novos.length)] : disp[Math.floor(Math.random() * disp.length)];
      const espelho = Math.random() < 0.5; let len = 0;
      p.forEach((lin) => {
        const arr = espelho ? lin.it.slice().reverse() : lin.it;
        for (let l = 0; l < 3; l++) if (arr[l]) s.itens.push({ tipo: arr[l], lane: l, wz: s.prox + lin.z, vivo: true });
        len = Math.max(len, lin.z);
      });
      s.prox += len + Math.max(650, (1.2 - tier * 0.1) * vel());
    }
  }

  function coletar(it) {
    it.vivo = false;
    const x = CX + (it.lane - 1) * LW; const y = PY - 40 - s.h;
    if (it.tipo === 'c') { s.estrelas++; s.voos.push({ x, y, t: 0, dur: 0.38 }); faiscas(x, y, 7, ['#ffd23f', '#fff1a0', '#fff'], 110, 0.45); s.flutua.push({ t: '+5', x, y: y - 30, vida: 0.7 }); SOM.estrela(); }
  }

  function atualiza(dt) {
    s.t += dt; s.dist += vel() * dt;
    s.laneF += (s.lane - s.laneF) * Math.min(1, dt * 14);
    const noAr = s.h > 0 || s.vh > 0;
    if (noAr) { s.vh -= 2700 * dt; s.h += s.vh * dt; if (s.h <= 0) { s.h = 0; s.vh = 0; s.pouso = 0.14; poeira(xJogador(), PY, 6); } }
    if (s.slide > 0) { s.slide -= dt; s.poeira -= dt; if (s.poeira <= 0) { s.poeira = 0.05; poeira(xJogador(), PY, 2); } }
    s.pouso = Math.max(0, s.pouso - dt); s.ima = Math.max(0, s.ima - dt); s.flash = Math.max(0, s.flash - dt); s.vermelho = Math.max(0, s.vermelho - dt * 2.2);
    s.avisoT = Math.max(0, s.avisoT - dt); s.shake = Math.max(0, s.shake - dt); s.pop = Math.max(0, s.pop - dt); s.branco = Math.max(0, s.branco - dt * 2.5);
    if (!noAr && s.slide <= 0 && Math.random() < dt * 6) poeira(xJogador(), PY, 1);
    s.nuvens.forEach((n) => { n.x += n.v * dt; if (n.x - n.w > W) n.x = -n.w; });
    const tr = Math.floor(metros() / 300); if (tr !== s.trecho) { if (s.trecho >= 0) { avisar(CEN[tr % 4].nome); s.branco = 1; SOM.etapa(); } s.trecho = tr; }
    s.particulas.forEach((p) => { p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 260) * dt; }); s.particulas = s.particulas.filter((p) => p.vida > 0);
    s.flutua.forEach((f) => { f.vida -= dt; f.y -= 40 * dt; }); s.flutua = s.flutua.filter((f) => f.vida > 0);
    s.voos.forEach((v) => { v.t += dt / v.dur; if (v.t >= 1) s.pop = 0.25; }); s.voos = s.voos.filter((v) => v.t < 1);
    gerar();
    for (let i = s.itens.length - 1; i >= 0; i--) {
      const it = s.itens[i]; const z = it.wz - s.dist;
      if (z < -ZC * 0.4) { s.itens.splice(i, 1); continue; }
      if (!it.vivo) continue;
      // com o ímã ligado, as estrelas das três pistas vêm até o personagem
      if (it.tipo === 'c' && s.ima > 0 && z < 600 && z > -80) { coletar(it); continue; }
      if (z > 50 || z < -80) continue;
      if (Math.abs(s.laneF - it.lane) > 0.55) continue;
      if (it.tipo === 'c') { coletar(it); continue; }
      if (it.tipo === 'e') { it.vivo = false; s.escudo = 1; avisar('Escudo ativo'); faiscas(xJogador(), PY - 50, 10, ['#7cc0ff', '#bfe0ff', '#fff'], 130, 0.5); SOM.poder(); continue; }
      if (it.tipo === 'i') { it.vivo = false; s.ima = 6; avisar('Ímã: as estrelas vêm até você'); faiscas(xJogador(), PY - 50, 10, ['#ff8a7a', '#ffd1c8', '#fff'], 130, 0.5); SOM.poder(); continue; }
      const bate = it.tipo === 'm' || (it.tipo === 'b' && s.h < 46) || (it.tipo === 'r' && s.slide <= 0);
      if (!bate) continue;
      if (s.escudo) { s.escudo = 0; it.vivo = false; s.flash = 0.5; s.shake = 0.3; faiscas(xJogador(), PY - 50, 16, ['#7cc0ff', '#bfe0ff', '#fff'], 190, 0.6); SOM.escudo(); } else {
        s.shake = 0.4; s.vermelho = 1; faiscas(xJogador(), PY - 40, 14, ['#c9a06a', '#7a4a20', '#e24a3a'], 170, 0.6); SOM.bater(); terminar(); return;
      }
    }
  }

  const pular = () => { if (s.h <= 0.5) { s.vh = 800; s.slide = 0; SOM.pulo(); } };
  const rolar = () => { if (s.h > 0.5) s.vh = Math.min(s.vh, -900); s.slide = ROLAR_T; SOM.rolar(); };
  const trocar = (d) => { const n = Math.max(0, Math.min(2, s.lane + d)); if (n !== s.lane) { s.lane = n; tom(330, 420, 0.06, 'triangle', 0.025); } };

  // ---------- desenho ----------
  const cenario = () => CEN[Math.max(0, s.trecho) % 4];
  const idxCen = () => Math.max(0, s.trecho) % 4;

  function ceu() {
    const c = cenario(); const g = ctx.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, c.ceu[0]); g.addColorStop(1, c.ceu[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HOR + 1);
    if (idxCen() === 3) { ctx.fillStyle = '#fff'; for (let k = 0; k < 24; k++) { ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(s.t * 2 + k)); ctx.fillRect(hash(k, 4) * W, hash(k, 6) * 110, 2, 2); } ctx.globalAlpha = 1; } else {
      ctx.fillStyle = 'rgba(255,255,255,.85)'; s.nuvens.forEach((n) => { arredonda(n.x - n.w / 2, n.y, n.w, 12, 6); ctx.fill(); arredonda(n.x - n.w / 4, n.y - 7, n.w / 2, 12, 6); ctx.fill(); });
    }
    ctx.fillStyle = c.montanha; const off = (s.dist * 0.01) % 140;
    for (let i = -1; i < 4; i++) { const x = i * 140 - off; ctx.beginPath(); ctx.moveTo(x, HOR); ctx.lineTo(x + 70, HOR - 54 - 20 * hash(i + Math.floor(s.dist / 14000), 3)); ctx.lineTo(x + 140, HOR); ctx.fill(); }
  }

  function chao() {
    const i = idxCen(); const c = CEN[i]; ctx.fillStyle = c.fundo; ctx.fillRect(0, HOR, W, H - HOR);
    const mundo = chaoDe(i); ctx.imageSmoothingEnabled = true;
    for (let y = HOR; y < H; y += 2) {
      const d = Math.max(0.025, (y + 1 - HOR) / (PY - HOR)); const z = ZC * (1 / d - 1);
      const v = Math.floor(((z + s.dist) / 2.3) % MUNDO_H + MUNDO_H) % MUNDO_H;
      const esq = MUNDO_W / 2 - CX / d; const dir = MUNDO_W / 2 + (W - CX) / d;
      const sx0 = Math.max(0, esq); const sx1 = Math.min(MUNDO_W, dir); if (sx1 - sx0 < 2) continue;
      ctx.drawImage(mundo, sx0, v, sx1 - sx0, 1, CX + (sx0 - MUNDO_W / 2) * d, y, (sx1 - sx0) * d, 2.2);
    }
    ctx.imageSmoothingEnabled = false;
    const g = ctx.createLinearGradient(0, HOR, 0, HOR + 90); g.addColorStop(0, c.neblina); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = 0.75; ctx.fillStyle = g; ctx.fillRect(0, HOR, W, 90); ctx.globalAlpha = 1;
  }

  function lateral() {
    const i = idxCen(); const L = LATERAL[i]; const passo = 300; const k0 = Math.floor(s.dist / passo); const lista = [];
    for (let k = k0; k < k0 + 10; k++) for (let lado = -1; lado <= 1; lado += 2) {
      const z = k * passo - s.dist; if (z < -ZC * 0.35) continue;
      const h1 = hash(k, lado * 7 + i); const h2 = hash(k + 31, lado * 3);
      if (L.poste && (k + (lado > 0 ? 1 : 0)) % 2 === 0) lista.push({ z, lado, k, nome: L.poste, esc: 1.0, off: 1.95 });
      else if (h1 < 0.78) { const [nome, esc] = L.sprites[Math.floor(h2 * L.sprites.length) % L.sprites.length]; lista.push({ z, lado, k, nome, esc, off: 2.45 + hash(k, lado) * 0.55 }); }
    }
    lista.sort((a, b) => b.z - a.z);
    lista.forEach((o) => {
      const d = dd(o.z); const y = yd(d); const x = CX + o.off * o.lado * LW * d;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y, 34 * d * o.esc, 8 * d, 0, 0, 6.3); ctx.fill();
      if (!sprite(o.nome, x, y, d * o.esc)) { ctx.fillStyle = '#2f6a3a'; ctx.beginPath(); ctx.arc(x, y - 50 * d, 34 * d, 0, 6.3); ctx.fill(); }
    });
  }

  function item(it) {
    const z = it.wz - s.dist; const d = dd(z); const x = xd(it.lane, d); const y = yd(d); const i = idxCen();
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, 42 * d, 9 * d, 0, 0, 6.3); ctx.fill();
    if (it.tipo === 'b') { const [nome, larg] = BAIXO[i]; const f = A?.fr?.[nome]; if (f) sprite(nome, x, y + 4 * d, (larg / f.w) * d * 1.05); else { ctx.fillStyle = '#8a5a34'; ctx.fillRect(x - 32 * d, y - 54 * d, 64 * d, 54 * d); } }
    else if (it.tipo === 'm') ctx.drawImage(MURO, x - 46 * d, y - 140 * d, 92 * d, 140 * d);
    else if (it.tipo === 'r') ctx.drawImage(BARRA, x - 52 * d, y - 136 * d, 104 * d, 136 * d);
    else if (it.tipo === 'c') { const b = Math.sin(s.t * 6 + it.wz) * 4; const m = 2.2 * d; const gira = Math.abs(Math.cos(s.t * 3 + it.wz * 0.01)) * 0.5 + 0.5; if (s.ima > 0) { ctx.fillStyle = 'rgba(255,230,120,.28)'; ctx.beginPath(); ctx.arc(x, y - (38 + b) * d, 30 * d, 0, 6.3); ctx.fill(); } ctx.drawImage(ESTRELA, x - 11 * m * gira, y - (38 + b) * d - 11 * m, 22 * m * gira, 22 * m); }
    else if (it.tipo === 'e') { const b = Math.sin(s.t * 5) * 4; const m = 2.4 * d; ctx.fillStyle = 'rgba(90,170,255,.3)'; ctx.beginPath(); ctx.arc(x, y - (44 + b) * d, 34 * d, 0, 6.3); ctx.fill(); ctx.drawImage(ESCUDO, x - 11 * m, y - (44 + b) * d - 12 * m, 22 * m, 24 * m); }
    else if (it.tipo === 'i') { const b = Math.sin(s.t * 5) * 4; const m = 2.4 * d; ctx.fillStyle = 'rgba(255,120,100,.28)'; ctx.beginPath(); ctx.arc(x, y - (44 + b) * d, 34 * d, 0, 6.3); ctx.fill(); ctx.drawImage(IMA, x - 11 * m, y - (44 + b) * d - 11 * m, 22 * m, 22 * m); }
  }

  function jogador() {
    const x = xJogador(); const y = PY - s.h; const sombra = Math.max(0.35, 1 - s.h / 220);
    ctx.fillStyle = `rgba(0,0,0,${0.32 * sombra})`; ctx.beginPath(); ctx.ellipse(x, PY, 34 * sombra, 9 * sombra, 0, 0, 6.3); ctx.fill();
    const noAr = s.h > 2; const fr = noAr ? 3 : Math.floor(s.t * 14) % 9; const tam = 64 * 2.1; const rolando = s.slide > 0;
    const prog = rolando ? 1 - s.slide / ROLAR_T : 0;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    const balanco = noAr || rolando ? 0 : Math.abs(Math.sin(s.t * 14)) * -3;
    ctx.translate(x, y + 8 + balanco);
    let ex = 1; let ey = 1;
    if (noAr) { ey = 1 + Math.min(0.12, Math.abs(s.vh) / 6000); ex = 1 - (ey - 1) * 0.6; } else if (s.pouso > 0) { ey = 1 - 0.16 * (s.pouso / 0.14); ex = 1 + 0.12 * (s.pouso / 0.14); }
    if (rolando) { ctx.translate(0, -tam * 0.34); ctx.rotate(suave(Math.min(1, prog * 1.15)) * Math.PI * 2); ctx.scale(0.8, 0.8); ctx.translate(0, tam * 0.34); } else ctx.rotate((s.lane - s.laneF) * 0.2);
    ctx.scale(ex, ey);
    if (s.flash > 0 && Math.floor(s.flash * 30) % 2) ctx.globalAlpha = 0.45;
    if (tira) ctx.drawImage(tira, fr * 64, 0, 64, 64, -tam / 2, -tam, tam, tam);
    ctx.restore();
    if (s.escudo) { const r = 50 + Math.sin(s.t * 6) * 2; ctx.strokeStyle = 'rgba(160,210,255,.95)'; ctx.fillStyle = 'rgba(124,192,255,.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 52, r, 0, 6.3); ctx.fill(); ctx.stroke(); }
    if (s.ima > 0) { ctx.strokeStyle = 'rgba(255,230,120,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, y - 52, 62 + Math.sin(s.t * 8) * 3, 0, 6.3); ctx.stroke(); ctx.setLineDash([]); }
  }

  function efeitos() {
    s.particulas.forEach((p) => { ctx.globalAlpha = Math.max(0, p.vida / p.v0); ctx.fillStyle = p.cor; ctx.fillRect(p.x - p.tam / 2, p.y - p.tam / 2, p.tam, p.tam); }); ctx.globalAlpha = 1;
    s.voos.forEach((v) => { const e = suave(v.t); const x = v.x + (W - 98 - v.x) * e; const y = v.y + (30 - v.y) * e - Math.sin(v.t * Math.PI) * 50; const m = 1.6 * (1 - v.t * 0.35); ctx.drawImage(ESTRELA, x - 11 * m, y - 11 * m, 22 * m, 22 * m); });
    s.flutua.forEach((f) => { ctx.globalAlpha = Math.min(1, f.vida * 2); texto(f.t, f.x, f.y, 22, '#ffe27a', 'center', 't', '#6a4300'); }); ctx.globalAlpha = 1;
    if (vel() > 1000) { ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.28, (vel() - 1000) / 1500)})`; ctx.lineWidth = 1.5; for (let k = 0; k < 14; k++) { const a = hash(k, Math.floor(s.t * 20)) * 6.3; const r0 = 130 + hash(k, 3) * 80; ctx.beginPath(); ctx.moveTo(CX + Math.cos(a) * r0, 300 + Math.sin(a) * r0 * 0.9); ctx.lineTo(CX + Math.cos(a) * (r0 + 40), 300 + Math.sin(a) * (r0 + 40) * 0.9); ctx.stroke(); } }
    if (s.vermelho > 0) { const g = ctx.createRadialGradient(CX, 280, 120, CX, 280, 380); g.addColorStop(0, 'rgba(200,30,30,0)'); g.addColorStop(1, `rgba(200,30,30,${0.55 * s.vermelho})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (s.branco > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * s.branco})`; ctx.fillRect(0, 0, W, H); }
  }

  const placa = (x, y, w, h) => { arredonda(x, y, w, h, 8); ctx.fillStyle = '#f6ecd2'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2b1d12'; ctx.stroke(); arredonda(x + 3, y + 3, w - 6, h - 6, 6); ctx.lineWidth = 1.5; ctx.strokeStyle = '#d6a84a'; ctx.stroke(); };
  function hud() {
    placa(10, 10, 104, 36); texto(`${metros()} m`, 62, 29, 22, '#2b1d12');
    const pop = s.pop > 0 ? 1 + 0.25 * Math.sin((s.pop / 0.25) * Math.PI) : 1;
    ctx.save(); ctx.translate(W - 98, 28); ctx.scale(pop, pop); placa(-86 + 0, -18, 172, 36); ctx.restore();
    ctx.save(); ctx.translate(W - 98, 28); ctx.scale(pop, pop); ctx.drawImage(ESTRELA, -78, -14, 28, 28); texto(String(s.estrelas), 64, 1, 22, '#2b1d12', 'right'); ctx.restore();
    let y = 62;
    if (s.escudo) { placa(W - 60, y, 50, 30); ctx.drawImage(ESCUDO, W - 56, y + 3, 22, 24); y += 36; }
    if (s.ima > 0) { placa(W - 96, y, 86, 30); ctx.drawImage(IMA, W - 92, y + 4, 22, 22); ctx.fillStyle = '#d8c79a'; ctx.fillRect(W - 66, y + 12, 50, 6); ctx.fillStyle = '#e24a3a'; ctx.fillRect(W - 66, y + 12, 50 * (s.ima / 6), 6); }
    if (s.avisoT > 0) { ctx.globalAlpha = Math.min(1, s.avisoT * 2); const w = 300; placa((W - w) / 2, 96, w, 38); texto(s.aviso, W / 2, 115, 17, '#8f2f24'); ctx.globalAlpha = 1; }
  }

  function cobertura(titulo, sub, extra) {
    ctx.fillStyle = 'rgba(15,12,30,.55)'; ctx.fillRect(0, 0, W, H);
    placa(30, 150, 300, 230);
    texto(titulo, W / 2, 190, 26, '#8f2f24'); texto(sub, W / 2, 238, 17, '#2b1d12', 'center', 'n'); if (extra) texto(extra, W / 2, 274, 15, '#5a4630', 'center', 'n');
    ctx.fillStyle = '#2d6a3a'; arredonda(70, 310, 220, 44, 8); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#173b1f'; ctx.stroke();
    texto(`Toque para ${estado === 'fim' ? 'correr de novo' : 'começar'}`, W / 2, 333, 17, '#f6ecd2', 'center', 'n');
  }

  function desenha() {
    ctx.save(); if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 9 * (s.shake / 0.4 + 0.3), (Math.random() - 0.5) * 9 * (s.shake / 0.4 + 0.3));
    ceu(); chao(); lateral();
    const itens = s.itens.filter((it) => it.vivo && it.wz - s.dist > -ZC * 0.4).sort((a, b) => b.wz - a.wz);
    itens.forEach((it) => { if (it.wz - s.dist > 0) item(it); });
    jogador();
    itens.forEach((it) => { if (it.wz - s.dist <= 0) item(it); });
    efeitos(); hud(); ctx.restore();
  }

  // ---------- controles ----------
  const aoBaixo = (e) => {
    e.preventDefault(); abrirAudio(); try { cv.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
    if (estado === 'pronto') { reset(); estado = 'jogando'; ini = null; opcoes.aoComecar?.(); return; }
    if (estado === 'fim') { if (performance.now() - fimEm > 450) { reset(); estado = 'jogando'; opcoes.aoComecar?.(); } ini = null; return; }
    ini = { x: e.clientX, y: e.clientY, feito: false };
  };
  const aoMover = (e) => {
    if (!ini || ini.feito || estado !== 'jogando') return;
    const dx = e.clientX - ini.x; const dy = e.clientY - ini.y;
    if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
    ini.feito = true;
    if (Math.abs(dx) > Math.abs(dy)) trocar(dx > 0 ? 1 : -1); else if (dy < 0) pular(); else rolar();
  };
  const aoSoltar = () => { if (ini && !ini.feito && estado === 'jogando') pular(); ini = null; };
  const aoTecla = (e) => {
    const k = e.code; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(k)) return; e.preventDefault(); abrirAudio();
    if (estado !== 'jogando') { if (estado === 'pronto' || performance.now() - fimEm > 450) { reset(); estado = 'jogando'; opcoes.aoComecar?.(); } return; }
    if (k === 'ArrowLeft' || k === 'KeyA') trocar(-1); else if (k === 'ArrowRight' || k === 'KeyD') trocar(1); else if (k === 'ArrowDown' || k === 'KeyS') rolar(); else pular();
  };
  cv.addEventListener('pointerdown', aoBaixo); cv.addEventListener('pointermove', aoMover); cv.addEventListener('pointerup', aoSoltar); cv.addEventListener('pointercancel', () => { ini = null; });
  window.addEventListener('keydown', aoTecla);

  function laco(agora) {
    if (!vivo) return;
    requestAnimationFrame(laco);
    const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
    if (estado === 'jogando') atualiza(dt);
    else { s.t += dt; s.nuvens.forEach((n) => { n.x += n.v * dt; if (n.x - n.w > W) n.x = -n.w; }); s.particulas.forEach((p) => { p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 260) * dt; }); s.particulas = s.particulas.filter((p) => p.vida > 0); s.vermelho = Math.max(0, s.vermelho - dt * 1.2); s.shake = Math.max(0, s.shake - dt); }
    ctx.clearRect(0, 0, W, H); desenha();
    if (estado === 'pronto') cobertura('Corrida do Castelo', 'Deslize: lados, cima e baixo', `Recorde: ${recorde}`);
    if (estado === 'fim') cobertura('Fim da corrida', `${notaFim} pontos`, `${novoRec ? 'Novo recorde! ' : `Recorde: ${recorde}. `}${metros()} m, ${s.estrelas} estrelas`);
  }
  chaoDe(0);
  requestAnimationFrame(laco);
  setTimeout(() => { for (let i = 1; i < 4; i++) { if (vivo) chaoDe(i); } }, 1200);

  return {
    destruir() { vivo = false; try { audio?.close(); } catch { /* sem áudio */ } window.removeEventListener('keydown', aoTecla); cv.removeEventListener('pointerdown', aoBaixo); cv.removeEventListener('pointermove', aoMover); cv.removeEventListener('pointerup', aoSoltar); },
    estado: () => estado,
    som: () => somLigado,
    alternarSom() { somLigado = !somLigado; try { localStorage.setItem('admq-corrida-som', somLigado ? '1' : '0'); } catch { /* sem armazenamento */ } return somLigado; },
    // usado pelos testes visuais
    _s: () => s, _ir: (m) => { s.dist = m * 100; s.t = m / 8; s.trecho = -1; }, _acoes: { pular, rolar, trocar },
  };
}
