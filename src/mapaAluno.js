// Mapa do mundo dentro da tela do aluno: abre por cima da lista de fases, com os estados reais da turma.
// Os segredos achados ficam no banco (segredos/{uid}); a posição, a apresentação já vista e os caminhos já
// revelados ficam só no aparelho. O Phaser só é baixado quando o aluno abre o mapa pela primeira vez.
import { doc, getDoc, setDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { db } from './firebase.js';
import { situacao } from './fases.js';
import { FALAS_PADRAO } from './pixel/rosalina.js';
import { folha } from './avatar.js';
import { htmlCarregando } from './carregandoMapa.js';
import { muralDaTurma } from './mural.js';

const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v === null ? padrao : JSON.parse(v); } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* aparelho sem armazenamento */ } };
const ABERTA = (e) => e === 'aberta' || e === 'encerrada';

// Estados da turma, fases que o aluno concluiu e nome de cada fase, no formato que o mapa usa.
export function dadosDoMapa(st) {
  const estados = st.turma?.estadoFases ?? {};
  const concluidas = st.fases
    .filter((f) => ['concluida', 'validada'].includes(situacao(f, st.progresso[f.id], st.aval[f.id], estados[f.id] ?? 'trancada')))
    .map((f) => f.id);
  const fases = Object.fromEntries(st.fases.map((f) => [f.id, { codigo: f.codigo ?? '', nome: f.nome ?? '' }]));
  // fases extras nos terrenos vazios (o mapa põe a construção no lote que o professor escolheu)
  const fasesExtras = st.fases.filter((f) => f.lote && !f.arquivada).map((f) => ({ id: f.id, lote: f.lote, modelo: f.modelo || 'casaAzul' }));
  return { estados, concluidas, fases, fasesExtras };
}

// Qual caminho revelar com animação: a primeira fase aberta desde a última visita (na primeira visita, nenhuma).
export function caminhoNovo(estados, vistas) {
  const abertas = Object.keys(estados).filter((id) => ABERTA(estados[id])).sort();
  if (vistas === null) return { revelar: null, vistas: abertas };
  const novo = abertas.find((id) => !vistas.includes(id)) ?? null;
  return { revelar: novo, vistas: [...new Set([...vistas, ...abertas])] };
}

// 'nova' quando há missão esperando o aluno, 'vista' quando só resta aguardar, null quando não há missão.
export function estadoCorreio(st) {
  const abertas = (st.missoes ?? []).filter((m) => !m.recolhida && !m.recebida);
  const cartas = (st.cartas ?? []).filter((c) => !c.recolhida);
  if (cartas.some((c) => !c.lidaEm)) return 'nova';
  if (!abertas.length) return cartas.length ? 'vista' : null;
  return abertas.some((m) => st.entregas?.[m.bim]?.enviada !== true) ? 'nova' : 'vista';
}

// Etapa da Torre da turma (0 a 4) quando o recurso das guildas está ligado; null deixa o castelo como era.
export function etapaDoMural(st) {
  if (!st.turma?.recursos?.guildas) return null;
  return muralDaTurma({ fases: st.fasesTodas ?? st.fases, estados: st.turma?.estadoFases ?? {}, perfis: st.perfis ?? {}, mundo: st.mundoId ?? 'm1' }).etapa;
}

export function criarMapaAluno({ alvo, ver, turma, aoAbrirFase, aoCorreio, aoVoltar }) {
  const raiz = document.createElement('div');
  raiz.className = 'mapa-tela'; raiz.hidden = true;
  document.body.appendChild(raiz);
  let ultimaEtapa = null; let api = null; let carregando = false; let destruido = false; let ultimo = ''; let extrasAtuais = '[]'; let ultimoSt = null;
  // qualquer botão marcado com data-lista (barra, carregamento, aviso de girar) leva para o menu em lista
  raiz.addEventListener('click', (e) => { if (e.target.closest('[data-lista]')) aoVoltar(); });
  // bolinha no botão Menu quando há votação aberta sem voto ou convite de grupo esperando
  const marcar = (st) => {
    const voto = (st.votacoes ?? []).some((v) => v.estado === 'aberta' && !st.meusVotos?.[v.id]);
    const convite = (st.grupos ?? []).some((g) => g.convites?.includes(alvo));
    raiz.querySelector('#mapa-lista')?.classList.toggle('com-aviso', !ver && (voto || convite));
  };
  const chave = (k) => `admq-mapa-${k}-${alvo}`;

  async function iniciar(st) {
    carregando = true;
    raiz.innerHTML = htmlCarregando({ botaoLista: true });
    const [modulo, seg, folhaAvatar] = await Promise.all([
      import('./mapa/cena.js'),
      getDoc(doc(db, 'segredos', alvo)).catch(() => null),
      folha(st.avatarVestido ?? st.dados?.avatar, 'walk').catch(() => null),
    ]);
    if (destruido) return;
    // deixa a tela de carregamento aparecer antes do trabalho pesado
    await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 60)));
    if (destruido) return;
    raiz.innerHTML = '';
    const { estados, concluidas, fases, fasesExtras } = dadosDoMapa(st);
    extrasAtuais = JSON.stringify(fasesExtras);
    const m = st.mundo ?? {};
    const tx = m.mapa ?? {};
    const textos = {
      ...tx,
      rosalina: tx.rosalina ?? FALAS_PADRAO,
      placas: tx.placas ?? m.textos?.placas,
      adiada: tx.adiada ?? m.textos?.adiada,
      cancelada: tx.cancelada ?? m.textos?.cancelada,
    };
    // apresentação só na primeira vez; caminhos novos são revelados; o castelo cai quando o chefão é encerrado
    const primeiraVez = !ver && !ler(chave('intro'), false);
    if (primeiraVez) gravar(chave('intro'), true);
    const cam = caminhoNovo(estados, ver ? [] : ler(chave('vistas'), null));
    if (!ver) gravar(chave('vistas'), cam.vistas);
    const caiu = estados.m1chefao === 'encerrada';
    const viuCair = ler(chave('castelo'), false);
    if (caiu && !viuCair && !ver) gravar(chave('castelo'), true);
    api = modulo.iniciarMapa(raiz, {
      botoesBarra: '<button class="mapa-btn" id="mapa-lista" data-lista aria-label="Menu: lista de fases, carteira e avisos"><span class="mapa-riscos" aria-hidden="true"></span>Menu</button>',
      verLista: true,
      aoPronto: () => raiz.querySelector('.cg-mapa')?.remove(),
      urls: { base: `${import.meta.env.BASE_URL}mapa/na/`, lpc: `${import.meta.env.BASE_URL}mapa/lpc/` },
      folhaAvatar,
      nomeMundo: `Mundo ${m.ordem ?? 1} · ${m.nome ?? 'Vila dos Planos'}`,
      primeiraVez,
      revelar: primeiraVez ? null : cam.revelar,
      casteloCaido: caiu && (viuCair || ver),
      derrotar: caiu && !viuCair && !ver,
      estados, concluidas, fases, fasesExtras, textos,
      posicao: ler(chave('pos'), null),
      segredosAchados: seg?.exists() ? seg.data().achados ?? [] : [],
      aoMover: (p) => { if (!ver) gravar(chave('pos'), p); },
      aoAcharSegredo: (id) => {
        if (ver) return;
        setDoc(doc(db, 'segredos', alvo), { turma, achados: arrayUnion(id), atualizadoEm: serverTimestamp() }, { merge: true }).catch(() => {});
      },
      aoAbrirFase: (id) => aoAbrirFase(id),
      correio: estadoCorreio(ultimoSt ?? st),
      mural: etapaDoMural(ultimoSt ?? st),
      aoCorreio: () => aoCorreio(),
      aoCasteloCair: () => { if (textos.casteloCaiu) api?.falar({ nome: textos.nomes?.barao ?? '', rosto: 'barao', texto: textos.casteloCaiu }); },
    });
    // a tela de carregamento fica por cima até o primeiro quadro do mapa
    raiz.insertAdjacentHTML('beforeend', htmlCarregando({ botaoLista: true }));
    marcar(ultimoSt ?? st);
    carregando = false;
    if (raiz.hidden) api.pausar();
  }

  return {
    // abre (ou volta) o mapa e atualiza os estados das fases
    mostrar(st) {
      const estavaEscondido = raiz.hidden; ultimoSt = st; marcar(st);
      raiz.hidden = false;
      if (!api) { if (!carregando) iniciar(st).catch(() => { carregando = false; raiz.innerHTML = '<p class="mapa-carregando">Não consegui abrir o mapa. Confira a internet e tente de novo.</p>'; }); return; }
      if (estavaEscondido) api.retomar();
      const { estados, concluidas, fasesExtras } = dadosDoMapa(st);
      // terreno novo ou fase tirada do mapa: refaz o mapa inteiro (acontece raramente)
      if (JSON.stringify(fasesExtras) !== extrasAtuais) { api.destruir(); api = null; raiz.innerHTML = ''; iniciar(st).catch(() => { carregando = false; }); return; }
      const k = JSON.stringify([estados, concluidas]);
      if (k !== ultimo) { ultimo = k; api.atualizarEstados(estados, concluidas); }
      api.atualizarCorreio(estadoCorreio(st));
      const etapa = etapaDoMural(st); if (etapa !== ultimaEtapa) { ultimaEtapa = etapa; api.atualizarMural(etapa); }
    },
    esconder() { if (raiz.hidden) return; raiz.hidden = true; api?.pausar(); },
    destruir() { destruido = true; api?.destruir(); raiz.remove(); },
  };
}
