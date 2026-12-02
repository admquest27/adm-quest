// Corrida do Castelo: o avatar do aluno corre de costas por três pistas, sem fim. Um toque de dedo por ação:
// deslizar para os lados troca de pista, para cima pula, para baixo rola. Os obstáculos entram aos poucos,
// a velocidade sobe até um limite e o cenário muda a cada 300 m. Desenhado em canvas simples, sem Phaser,
// para abrir rápido em celular fraco. As estrelas só valem pontos na corrida (não são AdmBux).

const W = 360; const H = 560; const HOR = 180; const PY = 482; const ZC = 700; const LW = 104; const CX = 180;
const TX = 'Nunito, system-ui, sans-serif'; const TT = 'Fredoka, system-ui, sans-serif';

const CEN = [
  { nome: 'Vila', ceu: ['#6fb8e0', '#d6ecf2'], chao: '#6fae5a', pista: '#9a7b58', borda: '#6b543a', arvore: '#3f8a3f' },
  { nome: 'Floresta', ceu: ['#3f6f68', '#8fb5a0'], chao: '#2f6140', pista: '#6f5d44', borda: '#4a3d2c', arvore: '#1f5a34' },
  { nome: 'Ponte do rio', ceu: ['#f0a36a', '#f8d9a0'], chao: '#3f7fb8', pista: '#9b6a35', borda: '#5a3a1a', arvore: '#2f6a4a' },
  { nome: 'Castelo', ceu: ['#2c2a4a', '#6b4a6c'], chao: '#4a4560', pista: '#7d7585', borda: '#4a4560', arvore: '#2a2540' },
];

// Itens por linha, uma posição por pista: b barril (pular ou trocar), m muro (trocar), r barra alta (rolar),
// c estrela, e escudo, i ímã. Cada etapa traz obstáculos novos e trechos mais apertados.
export const PADROES = [
  [[{ z: 0, it: ['b', 0, 0] }], [{ z: 0, it: [0, 0, 'b'] }], [{ z: 0, it: [0, 'b', 0] }], [{ z: 0, it: ['b', 0, 0] }, { z: 520, it: [0, 0, 'b'] }], [{ z: 0, it: [0, 'c', 0] }, { z: 220, it: [0, 'c', 0] }, { z: 440, it: [0, 'c', 0] }, { z: 660, it: [0, 'c', 0] }]],
  [[{ z: 0, it: ['m', 0, 0] }], [{ z: 0, it: [0, 0, 'm'] }], [{ z: 0, it: ['m', 'b', 0] }], [{ z: 0, it: [0, 'b', 'm'] }], [{ z: 0, it: ['m', 0, 'c'] }, { z: 220, it: ['m', 0, 'c'] }, { z: 440, it: ['m', 0, 'c'] }]],
  [[{ z: 0, it: ['r', 'r', 'r'] }], [{ z: 0, it: ['r', 'r', 'r'] }, { z: 700, it: ['b', 0, 0] }], [{ z: 0, it: [0, 'r', 0] }], [{ z: 0, it: ['b', 'c', 'r'] }], [{ z: 0, it: [0, 0, 'i'] }, { z: 400, it: [0, 'c', 0] }, { z: 600, it: ['c', 0, 'c'] }, { z: 800, it: [0, 'c', 0] }]],
  [[{ z: 0, it: ['m', 'm', 0] }], [{ z: 0, it: [0, 'm', 'm'] }], [{ z: 0, it: ['m', 0, 'm'] }, { z: 600, it: ['r', 'r', 'r'] }], [{ z: 0, it: ['e', 0, 0] }, { z: 500, it: ['m', 'b', 0] }]],
  [[{ z: 0, it: ['b', 'm', 0] }, { z: 420, it: [0, 'm', 'b'] }, { z: 840, it: ['r', 'r', 'r'] }], [{ z: 0, it: ['m', 'b', 'b'] }, { z: 380, it: [0, 'b', 'm'] }], [{ z: 0, it: ['r', 0, 'm'] }, { z: 420, it: ['m', 0, 'r'] }]],
];
export const ETAPA_M = [0, 120, 260, 400, 560];
const DICAS = ['Deslize para cima para pular os barris', 'Muros altos: troque de pista', 'Barras no alto: deslize para baixo', 'Escudo e muros em dupla', 'Trechos combinados'];

const dd = (z) => ZC / (ZC + z);
const yd = (d) => HOR + (PY - HOR) * d;
const xd = (lane, d) => CX + (lane - 1) * LW * d;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// tira: imagem ou canvas com os 9 quadros do avatar de costas (576 x 64). opcoes: { recorde, aoFim({ metros, estrelas, pontos }) }
export function iniciarCorrida(cv, tira, opcoes = {}) {
  cv.width = W * 2; cv.height = H * 2;
  const ctx = cv.getContext('2d'); ctx.scale(2, 2);
  let estado = 'pronto'; let fimEm = 0; let s = null; let notaFim = 0; let novoRec = false; let recorde = opcoes.recorde ?? 0;
  let vivo = true; let ini = null; let ultimo = performance.now();

  const texto = (t, x, y, tam, cor, al = 'center', fonte = 't') => { ctx.font = `${fonte === 'n' ? '800' : '600'} ${tam}px ${fonte === 'n' ? TX : TT}`; ctx.fillStyle = cor; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); };
  const poligono = (pts, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); };

  const reset = () => { s = { t: 0, dist: 0, lane: 1, laneF: 1, h: 0, vh: 0, slide: 0, itens: [], prox: 1500, estrelas: 0, escudo: 0, ima: 0, flash: 0, aviso: '', avisoT: 0, etapa: -1, trecho: -1, shake: 0 }; };
  reset();
  const metros = () => Math.floor(s.dist / 100);
  const pontos = () => metros() + s.estrelas * 5;
  const vel = () => Math.min(1400, 800 + s.t * 10);
  const avisar = (t) => { s.aviso = t; s.avisoT = 2.6; };
  const terminar = () => {
    estado = 'fim'; fimEm = performance.now(); notaFim = pontos(); novoRec = notaFim > recorde; if (novoRec) recorde = notaFim;
    opcoes.aoFim?.({ metros: metros(), estrelas: s.estrelas, pontos: notaFim });
  };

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

  function atualiza(dt) {
    s.t += dt; s.dist += vel() * dt;
    s.laneF += (s.lane - s.laneF) * Math.min(1, dt * 14);
    if (s.h > 0 || s.vh > 0) { s.vh -= 2700 * dt; s.h += s.vh * dt; if (s.h <= 0) { s.h = 0; s.vh = 0; } }
    if (s.slide > 0) s.slide -= dt;
    s.ima = Math.max(0, s.ima - dt); s.flash = Math.max(0, s.flash - dt); s.avisoT = Math.max(0, s.avisoT - dt); s.shake = Math.max(0, s.shake - dt);
    const tr = Math.floor(metros() / 300); if (tr !== s.trecho) { if (s.trecho >= 0) avisar(CEN[tr % 4].nome); s.trecho = tr; }
    gerar();
    for (let i = s.itens.length - 1; i >= 0; i--) {
      const it = s.itens[i]; const z = it.wz - s.dist;
      if (z < -ZC * 0.4) { s.itens.splice(i, 1); continue; }
      if (!it.vivo) continue;
      // com o ímã ligado, as estrelas das três pistas vêm até o personagem
      if (it.tipo === 'c' && s.ima > 0 && z < 600 && z > -80) { it.vivo = false; s.estrelas++; continue; }
      if (z > 50 || z < -80) continue;
      if (Math.abs(s.laneF - it.lane) > 0.55) continue;
      if (it.tipo === 'c') { it.vivo = false; s.estrelas++; continue; }
      if (it.tipo === 'e') { it.vivo = false; s.escudo = 1; avisar('Escudo ativo'); continue; }
      if (it.tipo === 'i') { it.vivo = false; s.ima = 6; avisar('Ímã: as estrelas vêm até você'); continue; }
      const bate = it.tipo === 'm' || (it.tipo === 'b' && s.h < 46) || (it.tipo === 'r' && s.slide <= 0);
      if (!bate) continue;
      if (s.escudo) { s.escudo = 0; it.vivo = false; s.flash = 0.4; s.shake = 0.3; } else { terminar(); return; }
    }
  }

  const pular = () => { if (s.h <= 0.5) { s.vh = 800; s.slide = 0; } };
  const rolar = () => { if (s.h > 0.5) s.vh = Math.min(s.vh, -900); s.slide = 0.55; };
  const trocar = (d) => { s.lane = Math.max(0, Math.min(2, s.lane + d)); };

  // ---------- desenho ----------
  const cenario = () => CEN[Math.max(0, s.trecho) % 4];
  function fundo() {
    const c = cenario(); const g = ctx.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, c.ceu[0]); g.addColorStop(1, c.ceu[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HOR + 1);
    ctx.fillStyle = 'rgba(30,30,60,.25)'; const off = (s.dist * 0.01) % 120;
    for (let i = -1; i < 5; i++) { const x = i * 120 - off; ctx.beginPath(); ctx.moveTo(x, HOR); ctx.lineTo(x + 60, HOR - 46 - 14 * hash(i, 3)); ctx.lineTo(x + 120, HOR); ctx.fill(); }
    ctx.fillStyle = c.chao; ctx.fillRect(0, HOR, W, H - HOR);
    if (Math.max(0, s.trecho) % 4 === 2) { ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 8; k++) { const yy = HOR + 10 + k * 40 + ((s.dist * 0.05 + k * 17) % 40); const ww = 40 + k * 12; ctx.fillRect(10 + hash(k, 1) * 80, yy, ww, 2); ctx.fillRect(W - 90 - hash(k, 2) * 60, yy + 14, ww, 2); } }
    const d0 = 0.001; const d1 = 1.5;
    poligono([[xd(-0.15, d0), yd(d0)], [xd(2.15, d0), yd(d0)], [xd(2.15, d1), yd(d1)], [xd(-0.15, d1), yd(d1)]], c.borda);
    poligono([[xd(-0.05, d0), yd(d0)], [xd(2.05, d0), yd(d0)], [xd(2.05, d1), yd(d1)], [xd(-0.05, d1), yd(d1)]], c.pista);
    const passo = 360; const base = Math.floor(s.dist / passo) * passo;
    for (let z0 = base - passo; z0 < base + 2800; z0 += passo) {
      let za = z0 - s.dist; const zb = za + 170; if (zb < -ZC * 0.4) continue; if (za < -ZC * 0.4) za = -ZC * 0.4;
      [0.5, 1.5].forEach((b) => { const da = dd(za); const db = dd(zb); const w = 2.2; poligono([[xd(b, da) - w * da, yd(da)], [xd(b, da) + w * da, yd(da)], [xd(b, db) + w * db, yd(db)], [xd(b, db) - w * db, yd(db)]], 'rgba(255,255,255,.3)'); });
    }
  }

  const arvore = (x, y, d, cor) => { const r = 34 * d; ctx.fillStyle = '#5a3a1f'; ctx.fillRect(x - 6 * d, y - 44 * d, 12 * d, 44 * d); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y - 62 * d, r, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - 62 * d - r * 0.3, r * 0.45, 0, 6.3); ctx.fill(); };
  const casa = (x, y, d) => { ctx.fillStyle = '#d9c6a0'; ctx.fillRect(x - 40 * d, y - 62 * d, 80 * d, 62 * d); poligono([[x - 50 * d, y - 62 * d], [x, y - 100 * d], [x + 50 * d, y - 62 * d]], '#a8412e'); ctx.fillStyle = '#5a3a1f'; ctx.fillRect(x - 8 * d, y - 30 * d, 16 * d, 30 * d); ctx.fillStyle = '#f4c542'; ctx.fillRect(x + 16 * d, y - 48 * d, 14 * d, 14 * d); };
  const poste = (x, y, d) => { ctx.fillStyle = '#4a3322'; ctx.fillRect(x - 5 * d, y - 52 * d, 10 * d, 52 * d); ctx.fillStyle = '#ffd35a'; ctx.beginPath(); ctx.arc(x, y - 58 * d, 8 * d, 0, 6.3); ctx.fill(); };
  const pilar = (x, y, d) => { ctx.fillStyle = '#8b8296'; ctx.fillRect(x - 15 * d, y - 110 * d, 30 * d, 110 * d); ctx.fillStyle = '#6a617a'; ctx.fillRect(x - 19 * d, y - 118 * d, 38 * d, 12 * d); ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(x, y - 128 * d, 9 * d, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(255,170,60,.25)'; ctx.beginPath(); ctx.arc(x, y - 128 * d, 24 * d, 0, 6.3); ctx.fill(); };

  function lateral() {
    const c = cenario(); const tr = Math.max(0, s.trecho) % 4; const passo = 380; const k0 = Math.floor(s.dist / passo); const lista = [];
    for (let k = k0; k < k0 + 8; k++) for (let lado = -1; lado <= 1; lado += 2) { if ((k + (lado > 0 ? 1 : 0)) % 2) continue; const z = k * passo - s.dist; if (z < -ZC * 0.35) continue; lista.push({ z, lado, k }); }
    lista.sort((a, b) => b.z - a.z);
    lista.forEach((o) => {
      const d = dd(o.z); const y = yd(d); const off = (tr === 2 ? 1.75 : 2.4 + hash(o.k, o.lado) * 0.5) * o.lado; const x = CX + off * LW * d;
      if (tr === 0) { if (hash(o.k, o.lado) > 0.6) casa(x, y, d); else arvore(x, y, d, c.arvore); } else if (tr === 1) arvore(x, y, d * 1.15, c.arvore); else if (tr === 2) poste(x, y, d); else pilar(x, y, d);
    });
  }

  function estrela(x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }

  function item(it) {
    const z = it.wz - s.dist; const d = dd(z); const x = xd(it.lane, d); const y = yd(d);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, 40 * d, 9 * d, 0, 0, 6.3); ctx.fill();
    if (it.tipo === 'b') { ctx.fillStyle = '#8a5a34'; ctx.fillRect(x - 32 * d, y - 54 * d, 64 * d, 54 * d); ctx.fillStyle = '#5a3a1f'; ctx.fillRect(x - 32 * d, y - 40 * d, 64 * d, 5 * d); ctx.fillRect(x - 32 * d, y - 16 * d, 64 * d, 5 * d); ctx.strokeStyle = '#2f1d10'; ctx.lineWidth = 3 * d; ctx.strokeRect(x - 32 * d, y - 54 * d, 64 * d, 54 * d); } else if (it.tipo === 'm') { ctx.fillStyle = '#9d95a8'; ctx.fillRect(x - 44 * d, y - 140 * d, 88 * d, 140 * d); ctx.strokeStyle = '#3c3548'; ctx.lineWidth = 3 * d; ctx.strokeRect(x - 44 * d, y - 140 * d, 88 * d, 140 * d); ctx.fillStyle = '#7d758a'; for (let r = 0; r < 4; r++) ctx.fillRect(x - 44 * d, y - (35 + r * 35) * d, 88 * d, 3 * d); ctx.fillStyle = '#e24a3a'; ctx.fillRect(x - 10 * d, y - 140 * d, 20 * d, 28 * d); } else if (it.tipo === 'r') { ctx.fillStyle = '#5a3a1f'; ctx.fillRect(x - 46 * d, y - 128 * d, 9 * d, 128 * d); ctx.fillRect(x + 37 * d, y - 128 * d, 9 * d, 128 * d); ctx.fillStyle = '#d9a05b'; ctx.fillRect(x - 48 * d, y - 128 * d, 96 * d, 26 * d); ctx.fillStyle = '#e24a3a'; for (let q = 0; q < 4; q++) ctx.fillRect(x - 48 * d + q * 24 * d, y - 128 * d, 12 * d, 26 * d); ctx.strokeStyle = '#2f1d10'; ctx.lineWidth = 2 * d; ctx.strokeRect(x - 48 * d, y - 128 * d, 96 * d, 26 * d); } else if (it.tipo === 'c') {
      const b = Math.sin(s.t * 6 + it.wz) * 4; ctx.fillStyle = '#f4c542'; estrela(x, y - (36 + b) * d, 18 * d); ctx.strokeStyle = '#a07a10'; ctx.lineWidth = 2 * d; ctx.stroke(); if (s.ima > 0) { ctx.fillStyle = 'rgba(255,230,120,.25)'; ctx.beginPath(); ctx.arc(x, y - (36 + b) * d, 26 * d, 0, 6.3); ctx.fill(); }
    } else if (it.tipo === 'e') {
      const b2 = Math.sin(s.t * 5) * 4; ctx.fillStyle = 'rgba(90,170,255,.35)'; ctx.beginPath(); ctx.arc(x, y - (40 + b2) * d, 28 * d, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#7cc0ff'; ctx.lineWidth = 4 * d; ctx.stroke(); ctx.fillStyle = '#7cc0ff'; ctx.beginPath(); ctx.moveTo(x, y - (60 + b2) * d); ctx.lineTo(x + 14 * d, y - (48 + b2) * d); ctx.lineTo(x + 8 * d, y - (26 + b2) * d); ctx.lineTo(x, y - (20 + b2) * d); ctx.lineTo(x - 8 * d, y - (26 + b2) * d); ctx.lineTo(x - 14 * d, y - (48 + b2) * d); ctx.fill();
    } else if (it.tipo === 'i') {
      const b3 = Math.sin(s.t * 5) * 4; ctx.strokeStyle = '#e24a3a'; ctx.lineWidth = 9 * d; ctx.beginPath(); ctx.arc(x, y - (46 + b3) * d, 18 * d, Math.PI, 0, true); ctx.moveTo(x - 18 * d, y - (46 + b3) * d); ctx.lineTo(x - 18 * d, y - (30 + b3) * d); ctx.moveTo(x + 18 * d, y - (46 + b3) * d); ctx.lineTo(x + 18 * d, y - (30 + b3) * d); ctx.stroke(); ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x - 23 * d, y - (30 + b3) * d, 10 * d, 9 * d); ctx.fillRect(x + 13 * d, y - (30 + b3) * d, 10 * d, 9 * d);
    }
  }

  function jogador() {
    const x = CX + (s.laneF - 1) * LW; const y = PY - s.h;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, PY, 34 - s.h * 0.1, 9, 0, 0, 6.3); ctx.fill();
    const fr = s.h > 2 ? 3 : Math.floor(s.t * 14) % 9; const tam = 64 * 2.1; const rola = s.slide > 0;
    ctx.save(); ctx.translate(x, y + 6); ctx.imageSmoothingEnabled = false; if (rola) ctx.scale(1.15, 0.58);
    if (s.flash > 0 && Math.floor(s.flash * 30) % 2) ctx.globalAlpha = 0.45;
    if (tira) ctx.drawImage(tira, fr * 64, 0, 64, 64, -tam / 2, -tam, tam, tam);
    ctx.restore();
    if (s.escudo) { ctx.strokeStyle = 'rgba(124,192,255,.9)'; ctx.fillStyle = 'rgba(124,192,255,.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 52, 48, 0, 6.3); ctx.fill(); ctx.stroke(); }
    if (s.ima > 0) { ctx.strokeStyle = 'rgba(255,230,120,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, y - 52, 60 + Math.sin(s.t * 8) * 3, 0, 6.3); ctx.stroke(); ctx.setLineDash([]); }
  }

  function hud() {
    texto(`${metros()} m`, 16, 30, 30, '#fff', 'left');
    ctx.fillStyle = '#f4c542'; estrela(W - 100, 30, 11); texto(String(s.estrelas), W - 16, 30, 22, '#f4c542', 'right', 'n');
    let y = 54; if (s.escudo) { texto('escudo', W - 16, y, 15, '#7cc0ff', 'right', 'n'); y += 20; } if (s.ima > 0) texto(`ímã ${Math.ceil(s.ima)}s`, W - 16, y, 15, '#ff8a7a', 'right', 'n');
    if (s.avisoT > 0) { ctx.globalAlpha = Math.min(1, s.avisoT * 2); ctx.fillStyle = 'rgba(15,12,30,.6)'; ctx.fillRect(0, 84, W, 38); texto(s.aviso, W / 2, 103, 20, '#f4c542'); ctx.globalAlpha = 1; }
  }

  function cobertura(titulo, sub, extra) {
    ctx.fillStyle = 'rgba(15,12,30,.72)'; ctx.fillRect(0, 0, W, H);
    texto(titulo, W / 2, 190, 34, '#f4c542'); if (sub) texto(sub, W / 2, 240, 20, '#f3ecd8', 'center', 'n'); if (extra) texto(extra, W / 2, 280, 16, '#b9b2d3', 'center', 'n');
    texto(`Toque para ${estado === 'fim' ? 'correr de novo' : 'começar'}`, W / 2, 350, 20, '#8fb86b');
  }

  function desenha() {
    ctx.save(); if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    fundo(); lateral();
    const itens = s.itens.filter((it) => it.vivo && it.wz - s.dist > -ZC * 0.4).sort((a, b) => b.wz - a.wz);
    itens.forEach((it) => { if (it.wz - s.dist > 0) item(it); });
    jogador();
    itens.forEach((it) => { if (it.wz - s.dist <= 0) item(it); });
    hud(); ctx.restore();
  }

  // ---------- controles ----------
  const aoBaixo = (e) => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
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
    const k = e.code; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(k)) return; e.preventDefault();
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
    ctx.clearRect(0, 0, W, H); desenha();
    if (estado === 'pronto') cobertura('Corrida do Castelo', 'Deslize para os lados, para cima e para baixo', `Recorde: ${recorde}`);
    if (estado === 'fim') cobertura('Fim da corrida', `${notaFim} pontos`, `${novoRec ? 'Novo recorde! ' : `Recorde: ${recorde}. `}${metros()} m, ${s.estrelas} estrelas`);
  }
  requestAnimationFrame(laco);

  return {
    destruir() { vivo = false; window.removeEventListener('keydown', aoTecla); cv.removeEventListener('pointerdown', aoBaixo); cv.removeEventListener('pointermove', aoMover); cv.removeEventListener('pointerup', aoSoltar); },
    estado: () => estado,
    // usado pelos testes visuais
    _s: () => s, _ir: (m) => { s.dist = m * 100; s.t = m / 8; }, _acoes: { pular, rolar, trocar },
  };
}
