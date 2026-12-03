// Torre da turma desenhada com o próprio castelo do mapa: as janelas acendem por etapa (0 a 4), como no jogo.
import { desenharCastelo, JANELAS_MURAL, CASTELO_W, CASTELO_H } from './mapa/castelo.js';

let base = null;
const carregar = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function castelo() {
  if (!base) base = carregar(`${import.meta.env.BASE_URL}mapa/lpc/tijolo.png`).then((t) => desenharCastelo(false, t)).catch(() => desenharCastelo(false, null));
  return base;
}

// Retângulos do desenho que mostram só a parte de cima do castelo (a torre central), para caber num cartão pequeno.
export const RECORTES = { inteiro: [0, 0, CASTELO_W, CASTELO_H], torre: [24, 0, 176, 205] };

// Canvas com o castelo e as janelas acesas conforme a etapa. As janelas apagadas ficam escuras; as acesas brilham.
export async function torreCanvas(etapa, { recorte = 'torre', escala = 1 } = {}) {
  const fonte = await castelo();
  const [rx, ry, rw, rh] = RECORTES[recorte] ?? RECORTES.torre;
  const c = document.createElement('canvas'); c.width = Math.round(rw * escala); c.height = Math.round(rh * escala);
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.scale(escala, escala); g.translate(-rx, -ry);
  g.drawImage(fonte, 0, 0);
  JANELAS_MURAL.forEach((grupo, i) => grupo.forEach(([cx, y, w, h]) => {
    const acesa = i < etapa;
    if (acesa) { const gr = g.createRadialGradient(cx, y + h * 0.6, 1, cx, y + h * 0.6, 22); gr.addColorStop(0, 'rgba(255,214,90,.55)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr; g.fillRect(cx - 24, y - 20, 48, h + 40); }
    g.fillStyle = acesa ? '#ffcf4d' : '#2a2140'; g.fillRect(cx - w / 2 + 1, y + w / 2, w - 2, h - w / 2 - 1);
    if (acesa) { g.fillStyle = '#fff3b8'; g.fillRect(cx - w / 2 + 2, y + w / 2 + 2, Math.max(1, Math.floor(w / 3)), Math.max(2, h - w / 2 - 5)); }
  }));
  return c;
}

const cache = new Map();
// Endereço de imagem (data URL) da torre numa etapa, guardado para não desenhar de novo.
export async function torreImagem(etapa, opcoes = {}) {
  const k = `${etapa}-${opcoes.recorte ?? 'torre'}`;
  if (!cache.has(k)) cache.set(k, torreCanvas(etapa, { escala: 2, ...opcoes }).then((c) => c.toDataURL('image/png')));
  return cache.get(k);
}

// Preenche as imagens <img data-torre="etapa"> que a página tiver.
export function preencherTorres(raiz) {
  raiz.querySelectorAll('img[data-torre]').forEach((img) => {
    if (img.dataset.pronta === img.dataset.torre) return;
    const etapa = Number(img.dataset.torre);
    torreImagem(etapa).then((url) => { img.src = url; img.dataset.pronta = String(etapa); }).catch(() => {});
  });
}
