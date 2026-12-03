import { signOut } from 'firebase/auth';
import { collection, doc, getDoc, setDoc, updateDoc, writeBatch, onSnapshot, query, where, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { auth, db } from './firebase.js';
import { app, tela, esc } from './ui.js';
import { normalizar, paraSalvar, sortear, PADRAO } from './avatar.js';
import { htmlCriador, animarPrevia } from './criarAvatar.js';
import { htmlCartao } from './cartao.js';
import { htmlTela } from './jogo.js';
import { criarMapaAluno } from './mapaAluno.js';
import { htmlCarregando } from './carregandoMapa.js';
import { nomeValido } from './alunos.js';
import { calcularCarteira, CONQUISTAS, podeComprar } from './economia.js';
import { htmlCarteira, visual, avatarComMoldura, conquistasNovas } from './carteira.js';
import { htmlVotacaoAluno, votar } from './votacoes.js';
import { htmlCasteloAluno, abrirBau } from './castelo.js';
import { htmlTutorial, htmlNovidade, jaViu, marcarVisto, TUTORIAL } from './tutorial.js';
import { atividadeGuilda, ehGuilda, configDaFase, configGuilda, atividadeDaFase, grupoDe, convitesPara, svgEscudo, nomeGuilda } from './grupos.js';
import {
  htmlFormacao, htmlGuilda, criarGrupo, aceitarConvite, recusarConvite, convidarMais, sairDoGrupo, desfazerGrupo, proporNome, confirmarProposta,
} from './gruposAluno.js';
import {
  SITUACAO_ROTULO, progId, contarTarefas, situacao, podeEditar, textoPlaca, etapasDe, etapaLiberada,
} from './fases.js';
import { missoesVisiveis, idMissao, faltaResponder } from './missoes.js';
import { htmlCartaoMissao, htmlMissao, gravarEntrega } from './missoesAluno.js';
import { cartasVisiveis, idCarta } from './cartas.js';
import { htmlCaminho } from './meuCaminho.js';
import { htmlCartaoEnquete, htmlEnquete, gravarEnquete, htmlSugestoes, gravarSugestao } from './vozAluno.js';
import { enqueteCompleta, idEnquete } from './voz.js';
import { vestir, pecasDoPerfil, perfilVestido } from './vestuario.js';
import { espacoDe } from './carteira.js';
import { htmlCartaoTrilha, htmlTrilha } from './trilhaAluno.js';
import { htmlCartaoCarta, htmlCarta } from './cartasAluno.js';
import { mundosLiberados, mundoAtual, numeroDoMundo, temMapa, fasesDoMundo } from './mundos.js';
import { muralDaTurma, marcosDoAluno } from './mural.js';
import { diaDe, diasRecentes, recebidos as gestosRecebidos } from './gestos.js';
import { htmlMural, htmlGestos, enviarGesto, avisarProfessor } from './gestosAluno.js';
import { htmlCartaoCorrida, abrirCorrida } from './corridaAluno.js';
import { preencherTorres } from './torreMural.js';

// o que precisa ter chegado do banco antes de abrir o mapa
const ESSENCIAIS = ['turma', 'mundo', 'fases', 'progresso', 'aval'];

// opcoes.uid + opcoes.aoSair: o professor vê o jogo como um aluno (somente leitura).
// opcoes.teste + opcoes.aoSair: o professor joga de verdade com o personagem dele na turma de teste.
export function iniciarAluno(user, opcoes = {}) {
  const alvo = opcoes.uid ?? user.uid;
  const ver = Boolean(opcoes.uid);
  const ref = doc(db, 'alunos', alvo);
  const st = {
    dados: null, editandoAvatar: false, acesso: false, escolha: { ...PADRAO }, abaAv: 'corpo', prevAv: { escolha: { ...PADRAO }, giro: 0, pulo: 0 }, pedidoAv: 0,
    turma: null, fases: [], mundo: null, mundoSel: null, mundoId: 'm1', mundos: {}, porMundo: {}, fasesTodas: [], progresso: {}, aval: {}, recados: [], faseAberta: null, aviso: '',
    eco: null, carteira: null, compras: null, naCarteira: false,
    missoes: [], entregas: {}, missaoAberta: null, cartas: [], cartaAberta: null, lendo: new Set(), aba: 'fases', trilha: null, trilhaMarcas: null, trilhaAberta: false, roleta: null, sugestoes: [], roletas: [], enquetes: [], minhaEnquete: {}, sugestaoAberta: false, enqueteAberta: false, escolhaEnq: null,
    grupos: [], perfis: {}, naGuilda: false, montando: null, rascunho: null, perfilEnviado: '', tutorial: null,
    corridas: {}, gestosRec: [], gestosEnv: [], gestoAberto: null, avisoGesto: '', vistoGestos: 0, vistoPendente: 0,
    votacoes: [], meusVotos: {}, acertos: [], abasMochila: 'loja', tipoLoja: 'titulo', etapas: {}, noMapa: false, voltarMapa: false, chegou: new Set(),
  };
  try { st.vistoGestos = Number(localStorage.getItem(`admq-gestos-visto-${alvo}`)) || 0; } catch { /* sem armazenamento */ }
  const gestoDe = (d) => { const x = d.data(); return { id: d.id, ...x, em: x.em?.toMillis?.() ?? Date.now() }; };
  const gestosOculto = () => { try { return localStorage.getItem(`admq-gestos-oculto-${alvo}`) === '1'; } catch { return false; } };
  // gestos recebidos que valem para mostrar (recurso ligado e sem o "não mostrar" deste aparelho)
  function gestosDaGuilda() {
    const rec = st.turma?.recursos ?? {};
    if (!rec.guildas || !rec.gestos || gestosOculto()) return { lista: [], novos: 0 };
    return gestosRecebidos(st.gestosRec, diasRecentes(), st.vistoGestos);
  }
  let paradasAtivo = [];
  let paradasMundo = {};
  let mapa = null;

  const faixa = () => (ver ? `<div class="ver-faixa">Vendo como <strong>${esc(st.dados?.apelido ?? 'aluno')}</strong> (somente leitura) <button id="sair-ver" class="mini">Voltar ao painel</button></div>`
    : opcoes.teste ? '<div class="ver-faixa">Jogando como teste <button id="sair-ver" class="mini">Voltar ao painel</button></div>' : '');
  // as telas do jogo (com o menu) usam a classe "jogo"; as de entrada continuam como cartões
  const mostrar = (html, classe) => {
    tela(faixa() + html, html.startsWith('<div class="jg">') ? 'jogo' : classe);
    // bolinha no botão Guilda quando há convite para a guilda esperando resposta
    const atvG = atividadeGuilda(st.mundoId);
    if (!ver && !grupoDe(st.grupos, atvG, alvo) && convitesPara(st.grupos, atvG, alvo).length) app.querySelector('.jg-menu [data-nav="guilda"]')?.classList.add('com-aviso');
    preencherTorres(app);
    // gestos novos na guilda também acendem o botão; ao sair da página da guilda, os que apareceram contam como vistos
    if (!st.naGuilda && st.vistoPendente > st.vistoGestos) { st.vistoGestos = st.vistoPendente; try { localStorage.setItem(`admq-gestos-visto-${alvo}`, String(st.vistoGestos)); } catch { /* sem armazenamento */ } }
    if (!ver && !st.naGuilda && gestosDaGuilda().novos > 0) app.querySelector('.jg-menu [data-nav="guilda"]')?.classList.add('com-aviso');
  };

  mostrar(htmlCarregando());

  // undefined = ainda não sei; false = falta preencher
  const pararNome = ver || opcoes.teste ? () => {} : onSnapshot(doc(db, 'nomes', alvo), (s) => {
    const tinha = st.temNome;
    st.temNome = s.exists();
    if (st.dados && tinha !== st.temNome) desenhar();
  }, () => {});

  const parar = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) { st.dados = null; pararDados(); telaPrimeiroAcesso(); return; }
      st.dados = snap.data();
      desenhar();
    },
    () => telaErro('Não consegui ler o cadastro. Tente de novo em instantes.')
  );

  // ---------- dados do jogo (só para aluno ativo) ----------
  function ligarDados() {
    if (paradasAtivo.length) return;
    // não redesenha enquanto o aluno digita o nome da guilda (perderia o foco)
    const redesenha = () => { const f = document.activeElement; if (st.dados?.status === 'ativo' && f?.id !== 'gd-nome' && !f?.dataset?.codigo && !(f?.dataset?.missao && !f.disabled) && f?.id !== 'sg-texto' && !f?.dataset?.enq) desenhar(); };
    const turma = st.dados.turma;
    paradasAtivo = [
      onSnapshot(doc(db, 'turmas', turma), (s) => { st.chegou.add('turma'); st.turma = s.exists() ? s.data() : null; ligarMundos(redesenha); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'progresso'), where('uid', '==', alvo)), (s) => {
        st.chegou.add('progresso');
        st.progresso = {};
        s.docs.forEach((d) => { st.progresso[d.data().fase] = d.data(); });
        redesenha();
      }, () => {}),
      onSnapshot(query(collection(db, 'avaliacoes'), where('uid', '==', alvo)), (s) => {
        st.chegou.add('aval');
        st.aval = {};
        s.docs.forEach((d) => { st.aval[d.data().fase] = d.data(); });
        redesenha();
      }, () => {}),
      onSnapshot(query(collection(db, 'comentarios'), where('uid', '==', alvo), where('visivel', '==', true)), (s) => {
        st.recados = s.docs.map((d) => d.data()).sort((a, b) => (b.criadoEm?.toMillis?.() ?? 0) - (a.criadoEm?.toMillis?.() ?? 0));
        redesenha();
      }, () => {}),
      onSnapshot(query(collection(db, 'missoes'), where('uid', '==', alvo)), (s) => { st.missoes = s.docs.map((d) => d.data()); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'entregas'), where('uid', '==', alvo)), (s) => {
        // enquanto o aluno escreve, a resposta salva sozinha não redesenha a tela (o botão sumiria debaixo do dedo)
        const marca = () => JSON.stringify(Object.values(st.entregas).map((e) => [e.bim, e.enviada, e.emMaos]));
        const antes = marca();
        st.entregas = Object.fromEntries(s.docs.map((d) => [d.data().bim, d.data()]));
        if (!st.missaoAberta || marca() !== antes) redesenha();
      }, () => {}),
      onSnapshot(query(collection(db, 'cartas'), where('uid', '==', alvo), where('recolhida', '==', false)), (s) => { st.cartas = s.docs.map((d) => d.data()); redesenha(); }, () => {}),
      onSnapshot(doc(db, 'trilhas', alvo), (s) => { st.trilha = s.exists() ? s.data() : null; redesenha(); }, () => {}),
      onSnapshot(doc(db, 'trilhasMarcas', alvo), (s) => { st.trilhaMarcas = s.exists() ? s.data() : null; redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'sugestoes'), where('uid', '==', alvo)), (s) => { st.sugestoes = s.docs.map((d) => d.data()); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'enquetes'), where('turma', '==', turma)), (s) => { st.enquetes = s.docs.map((d) => ({ id: d.id, ...d.data() })); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'enqueteRespostas'), where('uid', '==', alvo)), (s) => { st.minhaEnquete = Object.fromEntries(s.docs.map((d) => [d.data().enquete, d.data()])); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'roletas'), where('turma', '==', turma), where('estado', '==', 'girou')), (s) => { st.roletas = s.docs.map((d) => d.data()); redesenha(); }, () => {}),
      onSnapshot(doc(db, 'economia', 'geral'), (s) => { st.eco = s.exists() ? s.data() : null; redesenha(); }, () => {}),
      onSnapshot(doc(db, 'carteiras', alvo), (s) => { st.carteira = s.exists() ? s.data() : null; redesenha(); }, () => {}),
      onSnapshot(doc(db, 'compras', alvo), (s) => { st.compras = s.exists() ? s.data() : null; redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'grupos'), where('turma', '==', turma)), (s) => {
        st.grupos = s.docs.map((d) => ({ id: d.id, ...d.data() }));
        redesenha();
      }, () => {}),
      onSnapshot(query(collection(db, 'votacoes'), where('turma', '==', turma)), (s) => { st.votacoes = s.docs.map((d) => ({ id: d.id, ...d.data() })); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'votos'), where('uid', '==', alvo)), (s) => { st.meusVotos = Object.fromEntries(s.docs.map((d) => [d.data().votacao, d.data()])); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'acertos'), where('turma', '==', turma)), (s) => { st.acertos = s.docs.map((d) => ({ id: d.id, ...d.data() })); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'perfis'), where('turma', '==', turma)), (s) => {
        st.perfis = Object.fromEntries(s.docs.map((d) => [d.id, d.data()]));
        redesenha();
      }, () => {}),
      onSnapshot(query(collection(db, 'corridas'), where('uid', '==', alvo)), (s) => { st.corridas = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); redesenha(); }, () => {}),
      // gestos da guilda: os recebidos hoje e ontem e os que este aluno já enviou hoje
      onSnapshot(query(collection(db, 'gestos'), where('para', '==', alvo), where('dia', 'in', diasRecentes())), (s) => { st.gestosRec = s.docs.map(gestoDe); redesenha(); }, () => {}),
      onSnapshot(query(collection(db, 'gestos'), where('de', '==', alvo), where('dia', '==', diaDe())), (s) => { st.gestosEnv = s.docs.map(gestoDe); redesenha(); }, () => {}),
    ];
  }

  // Ouve só os mundos liberados para a turma (as regras do banco não deixam ler os outros).
  function ligarMundos(redesenha) {
    const liberados = mundosLiberados(st.turma);
    for (const id of Object.keys(paradasMundo)) {
      if (liberados.includes(id)) continue;
      paradasMundo[id].forEach((p) => p()); delete paradasMundo[id]; delete st.mundos[id]; delete st.porMundo[id];
    }
    for (const id of liberados) {
      if (paradasMundo[id]) continue;
      const chegou = (k) => { if (id === mundoAtual(st.turma)) st.chegou.add(k); aplicarMundo(); redesenha(); };
      paradasMundo[id] = [
        onSnapshot(doc(db, 'mundos', id), (s) => { st.mundos[id] = s.exists() ? s.data() : null; chegou('mundo'); }, () => {}),
        onSnapshot(query(collection(db, 'fases'), where('mundo', '==', id)), (s) => {
          st.porMundo[id] = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((f) => !f.arquivada);
          chegou('fases');
        }, () => {}),
      ];
    }
    aplicarMundo();
  }

  // O aluno vê o mundo mais recente, a não ser que tenha escolhido um anterior.
  function aplicarMundo() {
    const liberados = mundosLiberados(st.turma);
    st.mundoId = liberados.includes(st.mundoSel) ? st.mundoSel : liberados.at(-1);
    st.mundo = st.mundos[st.mundoId] ?? null;
    st.fasesTodas = Object.values(st.porMundo).flat();
    st.fases = fasesDoMundo(st.fasesTodas, st.mundoId);
  }

  // recursos da turma, sem o botão do mapa nos mundos que ainda não têm mapa
  const recursos = () => ({ ...(st.turma?.recursos ?? {}), semMapa: !temMapa(st.mundoId) });

  function pararDados() {
    paradasAtivo.forEach((p) => p());
    paradasAtivo = [];
    Object.values(paradasMundo).flat().forEach((p) => p());
    paradasMundo = {};
  }

  // ---------- telas ----------
  function telaErro(texto) {
    mostrar(`<section class="cartao"><h1>Ops</h1><p>${esc(texto)}</p><button id="sair" class="botao secundario">Sair</button></section>`, 'centro');
  }

  function telaPrimeiroAcesso(mensagem = '') {
    if (ver) { mostrar('<section class="cartao"><h1>Sem cadastro</h1><p>Este aluno ainda não tem cadastro.</p></section>', 'centro'); return; }
    mostrar(
      `<section class="cartao">
        <h1>Bem-vindo!</h1>
        <p class="sub">Digite o código da turma, o seu nome completo e o nome de usuário do jogo.</p>
        <form id="form-entrada" autocomplete="off">
          <label for="codigo">Código da turma</label>
          <input id="codigo" name="codigo" maxlength="10" autocapitalize="characters" required>
          <label for="nome-completo">Nome completo (só o professor vê)</label>
          <input id="nome-completo" maxlength="80" autocapitalize="words" autocomplete="name" required>
          <label for="apelido">Nome de usuário (2 a 16 letras, é o que os colegas veem)</label>
          <input id="apelido" name="apelido" minlength="2" maxlength="16" required>
          <button class="botao" type="submit">Entrar na turma</button>
        </form>
        <p class="erro" id="msg">${esc(mensagem)}</p>
        <p class="nota">O jogo guarda o seu nome completo, o nome de usuário, o seu progresso e o e-mail da conta. Os colegas veem só o nome de usuário e o avatar.</p>
        <button id="sair" class="botao secundario">Sair</button>
      </section>`,
      'centro'
    );
  }

  function telaNome() {
    if (document.getElementById('form-nome')) return;
    mostrar(`<section class="cartao"><h1>Falta o seu nome</h1><p class="sub">Escreva o nome completo, como está na chamada. Só o professor vê.</p>
      <form id="form-nome" autocomplete="off"><label for="nome-completo">Nome completo</label><input id="nome-completo" maxlength="80" autocapitalize="words" autocomplete="name" required>
      <button class="botao" type="submit">Salvar</button></form><p class="erro" id="msg"></p><button id="sair" class="botao secundario">Sair</button></section>`, 'centro');
  }

  function desenhar() {
    const d = st.dados;
    if (!d) return;
    if (d.status !== 'ativo') pararDados();
    if (st.temNome === false && ['ativo', 'pendente'].includes(d.status)) return telaNome();
    switch (d.status) {
      case 'ativo': return telaAtivo();
      case 'saiu':
        return mostrar('<section class="cartao"><h1>Até a próxima!</h1><p>Obrigado pela jornada. Foi bom ter você por aqui.</p><button id="sair" class="botao secundario">Sair</button></section>', 'centro');
      case 'bloqueado':
        return mostrar('<section class="cartao"><h1>Acesso pausado</h1><p>Converse com o professor para voltar ao jogo.</p><button id="sair" class="botao secundario">Sair</button></section>', 'centro');
      default:
        return mostrar(
          `<section class="cartao">
            <h1>Quase lá</h1>
            <p>Cadastro recebido, <strong>${esc(d.apelido)}</strong>! O professor precisa aprovar a sua entrada. Esta tela muda sozinha quando isso acontecer.</p>
            <button id="sair" class="botao secundario">Sair</button>
          </section>`,
          'centro'
        );
    }
  }

  function telaAtivo() {
    if (!st.acesso && !ver) {
      st.acesso = true;
      updateDoc(ref, { ultimoAcesso: serverTimestamp() }).catch(() => {});
    }
    ligarDados();
    if ((!st.dados.avatar || st.editandoAvatar) && !ver) return telaAvatar();
    sincronizarPerfil();
    if (!ver && st.tutorial === null && !jaViu(`admq-tut-${alvo}`)) st.tutorial = 0;
    if (st.tutorial !== null) return mostrar(`<section class="cartao largo">${htmlTutorial(st.tutorial)}</section>`, 'centro alto');
    const rec = st.turma?.recursos ?? {};
    // o aluno sempre entra direto no mapa; a lista fica no botão Menu
    if (!st.vistaDecidida) {
      if (ver) st.vistaDecidida = true;
      else {
        // espera turma, mundo, fases e progresso chegarem, para a lista não piscar e o mapa já abrir certo
        const chegou = ESSENCIAIS.every((k) => st.chegou.has(k));
        if (!chegou && !st.desistiuDeEsperar) {
          st.espera ??= setTimeout(() => { st.desistiuDeEsperar = true; if (!st.vistaDecidida) desenhar(); }, 20000);
          return mostrar(htmlCarregando());
        }
        clearTimeout(st.espera);
        st.vistaDecidida = true;
        if (temMapa(st.mundoId) && st.mundo && st.fases.length) st.noMapa = true;
      }
    }
    if (st.naCarteira) return telaCarteira();
    if (st.naGuilda && rec.guildas) return telaGuilda();
    if (st.faseAberta) return telaCartao();
    if (st.missaoAberta) return telaMissao();
    if (st.cartaAberta) return telaCarta();
    if (st.trilhaAberta) return telaTrilha();
    if (st.sugestaoAberta) return telaSugestoes();
    if (st.enqueteAberta) return telaEnquete();
    if (st.noMapa && !temMapa(st.mundoId)) st.noMapa = false;
    if (st.noMapa) return telaMapa();
    mapa?.esconder();
    return telaLista();
  }

  // Mapa por cima da lista; a lista continua sendo o caminho simples (e o de quem tem celular mais fraco).
  function telaMapa() {
    // se o aluno trocou de peça, o personagem do mapa é refeito
    const veste = JSON.stringify(avatarEmUso());
    if (mapa && st.vesteDoMapa && st.vesteDoMapa !== veste) { mapa.destruir(); mapa = null; }
    st.vesteDoMapa = veste; st.avatarVestido = avatarEmUso();
    if (!mapa) {
      mapa = criarMapaAluno({
        alvo, ver, turma: st.dados.turma,
        aoAbrirFase: (id) => { st.faseAberta = id; st.voltarMapa = true; st.noMapa = false; mapa.esconder(); st.aviso = ''; desenhar(); window.scrollTo(0, 0); },
        aoVoltar: () => { st.noMapa = false; mapa.esconder(); desenhar(); },
        aoCorreio: () => {
          // uma coisa só no correio abre direto; havendo mais de uma, a lista mostra todas
          const missoes = missoesVisiveis(st.missoes).filter((m) => !m.recebida);
          const cartas = cartasVisiveis(st.cartas).filter((c) => !c.lidaEm);
          st.noMapa = false; mapa.esconder(); st.aviso = '';
          if (missoes.length + cartas.length === 1) { st.missaoAberta = missoes[0]?.bim ?? null; st.cartaAberta = cartas[0]?.bim ?? null; st.voltarMapa = true; }
          desenhar(); window.scrollTo(0, 0);
        },
      });
    }
    mostrar(''); // nada fica por baixo do mapa (a tela de carregamento taparia ele)
    mapa.mostrar(st);
  }

  const dataCurta = (ts) => (ts?.toMillis ? new Date(ts.toMillis()).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '');

  function telaLista() {
    const estados = st.turma?.estadoFases ?? {};
    const textos = st.mundo?.textos ?? {};
    const linha = (f) => {
      const est = estados[f.id] ?? 'trancada';
      const cod = `<span class="cod">${esc(f.codigo)}</span><span class="nm">${esc(f.nome)}</span>`;
      if (est === 'aberta' || est === 'encerrada') {
        const p = st.progresso[f.id];
        const sit = situacao(f, p, st.aval[f.id], est);
        const { total, feitas } = contarTarefas(f, p);
        const cont = ['andamento', 'afazer', 'naoconcluida'].includes(sit) && total ? ` ${feitas}/${total}` : '';
        return `<li><button class="fase ${sit === 'afazer' ? 'afazer' : ''}" data-fase="${esc(f.id)}">${cod}<span class="chip sit-${sit}">${SITUACAO_ROTULO[sit]}${cont}</span></button></li>`;
      }
      const placa = est === 'adiada' ? textos.adiada : est === 'cancelada' ? textos.cancelada : textoPlaca(textos, f);
      return `<li><div class="fase obra e-${est}">${cod}<span class="placa">${esc(placa ?? 'Em obra.')}</span></div></li>`;
    };
    const abertas = st.fases.filter((f) => ['aberta', 'encerrada'].includes(estados[f.id] ?? 'trancada'));
    // "Continue daqui": a última fase aberta que o aluno ainda não terminou
    const seguir = [...abertas].reverse().find((f) => estados[f.id] === 'aberta' && ['inicio', 'andamento', 'afazer'].includes(situacao(f, st.progresso[f.id], st.aval[f.id], estados[f.id])));
    const contagem = seguir ? contarTarefas(seguir, st.progresso[seguir.id]) : null;
    const destaque = seguir ? `<button type="button" class="jg-continuar" data-fase="${esc(seguir.id)}"><span>CONTINUE DAQUI</span><strong>${seguir.tipo === 'chefao' ? '' : `${esc(seguir.codigo)} `}${esc(seguir.nome)}</strong>${contagem.total ? `<small>${contagem.feitas} de ${contagem.total} etapas feitas</small>` : ''}</button>` : '';
    const itens = st.fases.filter((f) => f.tipo !== 'excel').map(linha).join('');
    const excelAbertos = st.fases.filter((f) => f.tipo === 'excel' && ['aberta', 'encerrada'].includes(estados[f.id] ?? 'trancada')).map(linha).join('');
    const gerais = st.recados.filter((r) => !r.fase);
    const c = carteira();
    const vis = visual(st.eco, st.compras);
    const conq = { ...CONQUISTAS, ...(st.eco?.conquistas ?? {}) };
    const rec = recursos();
    const liberados = mundosLiberados(st.turma);
    const seletor = liberados.length > 1 ? `<div class="jg-filtros jg-mundos">${liberados.map((m) => `<button type="button" data-mundo="${esc(m)}" aria-pressed="${m === st.mundoId}">Mundo ${numeroDoMundo(m)}</button>`).join('')}</div>` : '';
    const novas = ver || !rec.admbux ? [] : conquistasNovas(alvo, c.conquistas).novas;
    const pendentes = st.grupos.filter((g) => g.convites?.includes(alvo) && !grupoDe(st.grupos, g.atividade, alvo));
    const novidades = ver ? '' : ['admbux', 'guildas'].filter((id) => rec[id] && !jaViu(`admq-nov-${alvo}-${id}`)).map((id) => htmlNovidade(id, { saldo: c.saldo })).join('');
    // votações abertas e resultados de fases que ainda vão abrir
    const votos = st.votacoes.filter((v) => v.estado === 'aberta' || (v.vencedora && (estados[v.fase] ?? 'trancada') === 'trancada')).map((v) => htmlVotacaoAluno(v, st.meusVotos[v.id], ver)).join('');
    const avisoConvite = pendentes.length ? `<p class="banner">Você tem ${pendentes.length === 1 ? 'um convite' : `${pendentes.length} convites`} para entrar num grupo. ${pendentes.map((g) => (ehGuilda(g.atividade) ? (rec.guildas ? 'Veja em Guilda.' : '') : `Veja na fase ${esc(st.fases.find((f) => f.id === g.atividade)?.codigo ?? '')}.`)).join(' ')}</p>` : '';
    const avisoConq = novas.length ? `<div class="conquista-nova" role="status"><span class="trofeu" aria-hidden="true">🏆</span><div><strong>Conquista desbloqueada!</strong>${novas.map((id) => `<p>${esc(conq[id]?.nome ?? id)}: ${esc(conq[id]?.texto ?? '')} (+${c.V.conquista} AdmBux)</p>`).join('')}</div><button id="ok-conquista" class="mini">Legal!</button></div>` : '';
    const recados = gerais.length ? `<h2>Recados do professor</h2><ul class="lista">${gerais.map((r) => `<li class="reg ${r.tipoAtitude === 'atencao' ? 'atencao' : ''}"><span class="nota">${dataCurta(r.criadoEm)} · ${esc(r.marca)}</span><p>${esc(r.texto)}</p></li>`).join('')}</ul>` : '';
    const enqueteAberta = st.enquetes.find((e) => e.mundo === st.mundoId && e.estado === 'aberta') ?? null;
    const roleta = st.roletas.find((r) => r.mundo === st.mundoId) ?? null;
    const abas = `<div class="jg-filtros jg-abas-fases">${[['fases', 'Fases'], ['caminho', 'Meu caminho']].map(([id, r]) => `<button type="button" data-aba-fases="${id}" aria-pressed="${st.aba === id}">${r}</button>`).join('')}</div>`;
    const caminho = st.aba === 'caminho' ? htmlCaminho({ bim: numeroDoMundo(st.mundoId), fases: st.fases, estados, progresso: st.progresso, aval: st.aval, recados: st.recados, missoes: missoesVisiveis(st.missoes), cartas: cartasVisiveis(st.cartas), entregas: st.entregas, trilha: st.trilha }) : null;
    mostrar(htmlTela({
      aba: 'fases', rec, selo: `MUNDO ${numeroDoMundo(st.mundoId)}`, titulo: st.mundo?.nome ?? 'Carregando...',
      direita: rec.admbux ? `<button type="button" id="abrir-carteira" class="jg-saldo" aria-label="Minhas AdmBux: ${c.saldo}">${c.saldo} AdmBux</button>` : '',
      corpo: `<div class="cab-aluno ${vis.fundo ? `tem-fundo fundo-${esc(vis.fundo)}` : ''}">
          ${avatarComMoldura(avatarEmUso(), vis.moldura)}
          <div><strong>${esc(st.dados.apelido)}</strong>${vis.titulo ? `<br><span class="titulo-aluno">${esc(vis.titulo)}</span>` : ''}<br><span class="nota">${esc(st.turma?.nome ?? '')}</span></div>
        </div>
        ${seletor}${abas}${caminho ?? `${roleta ? `<div class="jg-missao roleta"><span class="selo-carta" aria-hidden="true">★</span><span class="txt"><strong>Roleta do Destino</strong><small>A turma ganhou: ${esc(roleta.resultado)}</small></span></div>` : ''}${enqueteAberta ? htmlCartaoEnquete(enqueteAberta, st.minhaEnquete[enqueteAberta.id]) : ''}${st.trilha ? htmlCartaoTrilha(st.trilha, st.trilhaMarcas) : ''}${rec.corrida ? htmlCartaoCorrida(st.corridas[`${alvo}_${st.mundoId}`]) : ''}${cartasVisiveis(st.cartas).map(htmlCartaoCarta).join('')}${missoesVisiveis(st.missoes).map((m) => htmlCartaoMissao(m, st.entregas[m.bim])).join('')}${destaque}${avisoConq}${avisoConvite}${votos}${novidades}
        <ul class="lista jg-fases">${itens || '<li class="vazio">As fases ainda estão sendo preparadas.</li>'}</ul>
        ${excelAbertos ? `<h2>Trilha de Excel</h2><ul class="lista jg-fases">${excelAbertos}</ul>` : ''}
        ${recados}`}
        ${ver ? '' : '<div class="jg-rodape"><button type="button" id="abrir-sugestoes" class="link-btn">Caixa de sugestões</button><button type="button" id="ver-tutorial" class="link-btn">Como funciona o jogo</button><button type="button" id="sair" class="link-btn">Sair</button></div>'}`,
    }));
  }

  function telaCartao() {
    const f = st.fases.find((x) => x.id === st.faseAberta);
    const est = st.turma?.estadoFases?.[st.faseAberta];
    if (!f || !(est === 'aberta' || est === 'encerrada')) { st.faseAberta = null; return telaLista(); }
    const a = st.aval[f.id];
    mostrar(htmlCartao({
      f, p: st.progresso[f.id], a, est, turma: { ...st.turma, recursos: recursos() }, mundo: st.mundo, recados: st.recados, ver,
      editavel: !ver && podeEditar(est, a), aviso: st.aviso, abertas: st.etapas, grupoHtml: blocoExtra(f, est) + blocoGrupo(f),
    }), 'centro alto');
  }

  function telaMissao() {
    const m = missoesVisiveis(st.missoes).find((x) => x.bim === st.missaoAberta);
    if (!m) { st.missaoAberta = null; return telaLista(); }
    mostrar(htmlMissao({ m, entrega: st.entregas[m.bim], rec: recursos(), ver, aviso: st.aviso }), 'centro alto');
  }

  function telaSugestoes() {
    mostrar(htmlSugestoes({ lista: st.sugestoes, mundo: st.mundoId, rec: recursos(), ver, aviso: st.aviso }), 'centro alto');
  }

  function telaEnquete() {
    const enq = st.enquetes.find((e) => e.mundo === st.mundoId && e.estado === 'aberta');
    if (!enq) { st.enqueteAberta = false; return telaLista(); }
    const resposta = st.minhaEnquete[enq.id];
    st.escolhaEnq ??= { ...(resposta?.respostas ?? {}) };
    mostrar(htmlEnquete({ enq, resposta: { respostas: st.escolhaEnq, existe: Boolean(resposta) }, rec: recursos(), ver, aviso: st.aviso }), 'centro alto');
  }

  function telaTrilha() {
    if (!st.trilha) { st.trilhaAberta = false; return telaLista(); }
    mostrar(htmlTrilha({ trilha: st.trilha, marcas: st.trilhaMarcas, fases: st.fasesTodas, rec: recursos(), ver }), 'centro alto');
  }

  function telaCarta() {
    const c = cartasVisiveis(st.cartas).find((x) => x.bim === st.cartaAberta);
    if (!c) { st.cartaAberta = null; return telaLista(); }
    mostrar(htmlCarta({ c, apelido: st.dados.apelido, rec: recursos() }), 'centro alto');
    // o professor vê se a carta já foi aberta
    if (c.lidaEm) st.lendo.delete(c.bim); // uma carta reenviada volta como nova
    if (!ver && !c.lidaEm && !st.lendo.has(c.bim)) {
      st.lendo.add(c.bim);
      updateDoc(doc(db, 'cartas', idCarta(alvo, c.bim)), { lidaEm: serverTimestamp() }).catch(() => st.lendo.delete(c.bim));
    }
  }

  // O que está escrito na tela agora (pode ainda não ter chegado ao banco).
  const respostasNaTela = () => Object.fromEntries([...app.querySelectorAll('textarea[data-missao]')].map((t) => [t.dataset.missao, t.value.trim()]));
  const salvarMissao = (mudanca) => gravarEntrega({ uid: alvo, turma: st.dados.turma, bim: st.missaoAberta, entrega: st.entregas[st.missaoAberta], mudanca });

  async function enviarMissao() {
    const m = st.missoes.find((x) => idMissao(x.uid, x.bim) === idMissao(alvo, st.missaoAberta));
    const respostas = respostasNaTela();
    const emMaos = app.querySelector('[data-missao-maos]')?.checked === true;
    const faltam = faltaResponder(m, respostas, emMaos);
    if (faltam.length) { aviso(`Responda ${faltam.length === 1 ? 'a tarefa que falta' : 'as tarefas que faltam'} ou marque que vai entregar em mãos.`); return; }
    if (!confirm('Enviar a missão para o professor?')) return;
    st.aviso = '';
    document.activeElement?.blur();
    await salvarMissao({ respostas, emMaos, enviada: true });
  }

  // Resultado da votação do cenário e, no chefão, o castelo com os baús.
  function blocoExtra(f, est) {
    let html = '';
    const v = st.votacoes.find((x) => x.fase === f.id);
    if (v) html += htmlVotacaoAluno(v, st.meusVotos[v.id], ver);
    if (f.tipo === 'chefao') html += htmlCasteloAluno({ f, mundo: st.mundo, fases: st.fases, estados: st.turma?.estadoFases, grupos: st.grupos, acertos: st.acertos, eu: alvo, ver, est });
    return html;
  }

  // Bloco "Seu grupo" no cartão da fase.
  function blocoGrupo(f) {
    const cfg = configDaFase(st.turma, f);
    if (!cfg) return '';
    const atv = atividadeDaFase(cfg, f);
    if (cfg.tipo === 'guilda') {
      const g = grupoDe(st.grupos, atv, alvo);
      const rec = st.turma?.recursos ?? {};
      const corpo = g
        ? `<div class="guilda-cab">${g.escudo ? svgEscudo(g.escudo, 40) : ''}<div><strong>${esc(nomeGuilda(g))}</strong><p class="nota">${g.membros.map((u) => esc(st.perfis[u]?.apelido ?? 'Colega')).join(', ')}</p></div></div>`
        : `<p class="nota">Você ainda não está numa guilda. ${rec.guildas ? 'Toque em Guilda, no menu.' : 'O professor vai organizar as guildas.'}</p>`;
      return `<div class="bloco-grupo"><h2>Sua guilda nesta fase</h2>${corpo}</div>`;
    }
    const ctx = { atv, cfg: configDaFase(st.turma, f), grupos: st.grupos, perfis: perfisVestidos(), eu: alvo, ver, montando: st.montando?.atv === atv ? st.montando : null };
    const tam = grupoDe(st.grupos, atv, alvo)?.limite ?? cfg.tamanho;
    return `<div class="bloco-grupo"><h2>${tam === 2 ? 'Sua dupla' : tam === 3 ? 'Seu trio' : 'Seu grupo'} nesta fase</h2>${htmlFormacao(ctx)}</div>`;
  }

  // Torre da turma (meta coletiva do mundo), a partir dos perfis que a turma já lê
  const muralAtual = () => muralDaTurma({ fases: st.fasesTodas, estados: st.turma?.estadoFases ?? {}, perfis: st.perfis, mundo: st.mundoId });

  function ctxGuilda() {
    const perfis = perfisVestidos();
    const guilda = grupoDe(st.grupos, atividadeGuilda(st.mundoId), alvo);
    const rec = st.turma?.recursos ?? {};
    const recebidos = gestosDaGuilda();
    st.vistoPendente = Math.max(st.vistoPendente, ...recebidos.lista.map((g) => g.em ?? 0));
    const gestos = rec.gestos && guilda ? htmlGestos({ guilda, perfis, eu: alvo, ver, dia: diaDe(), enviados: st.gestosEnv, recebidos, visto: st.vistoGestos, abertoPara: st.gestoAberto, oculto: gestosOculto(), aviso: st.avisoGesto }) : '';
    return { atv: atividadeGuilda(st.mundoId), cfg: configGuilda(st.turma, st.mundoId), grupos: st.grupos, perfis, eu: alvo, ver, montando: st.montando?.atv === atividadeGuilda(st.mundoId) ? st.montando : null, rascunho: st.rascunho, aviso: st.aviso, rec: recursos(), htmlMural: htmlMural(muralAtual()), htmlGestos: gestos };
  }

  function telaGuilda() {
    mostrar(htmlGuilda(ctxGuilda()), 'centro alto');
  }

  // Perfil que os colegas da turma veem (apelido, avatar e enfeites em uso), sempre igual ao cadastro.
  function sincronizarPerfil() {
    if (ver || !st.dados?.avatar) return;
    const u = st.compras?.usando ?? {};
    const perfil = { turma: st.dados.turma, apelido: st.dados.apelido, avatar: st.dados.avatar, visual: { titulo: u.titulo ?? '', moldura: u.moldura ?? '', fundo: u.fundo ?? '', pecas: pecasDoPerfil(u, st.eco?.loja ?? {}) } };
    // quantas fases da meta do mundo o aluno concluiu: a turma soma isso para acender a torre (só o total aparece)
    if (ESSENCIAIS.every((k) => st.chegou.has(k))) perfil.marcos = { ...(st.perfis[alvo]?.marcos ?? {}), [st.mundoId]: marcosDoAluno(st.fasesTodas, st.turma?.estadoFases ?? {}, st.progresso, alvo, st.mundoId) };
    else if (st.perfis[alvo]?.marcos) perfil.marcos = st.perfis[alvo].marcos;
    const chave = JSON.stringify(perfil);
    if (chave === st.perfilEnviado) return;
    st.perfilEnviado = chave;
    setDoc(doc(db, 'perfis', alvo), { ...perfil, atualizadoEm: serverTimestamp() }).catch(() => { st.perfilEnviado = ''; });
  }

  async function acaoGrupo(b) {
    const g = st.grupos.find((x) => x.id === b.dataset.g);
    const acao = b.dataset.grupo;
    // atividade em que o aluno está agindo: a da fase aberta ou a guilda
    const f = st.faseAberta ? st.fases.find((x) => x.id === st.faseAberta) : null;
    const atv = st.naGuilda ? atividadeGuilda(st.mundoId) : f ? atividadeDaFase(configDaFase(st.turma, f), f) : null;
    if (acao === 'montar') { st.montando = { atv, g: 'novo', sel: [] }; desenhar(); return; }
    if (acao === 'convidar') { st.montando = { atv, g: g.id, sel: [] }; desenhar(); return; }
    if (acao === 'cancelar') { st.montando = null; desenhar(); return; }
    if (acao === 'enviar') {
      const m = st.montando;
      if (m.g === 'novo') await criarGrupo({ atv: m.atv, turma: st.dados.turma, eu: alvo, convites: m.sel });
      else await convidarMais(st.grupos.find((x) => x.id === m.g), m.sel);
      st.montando = null; aviso(''); return;
    }
    if (acao === 'aceitar') { await aceitarConvite(g, alvo, convitesPara(st.grupos, g.atividade, alvo).filter((x) => x.id !== g.id)); return; }
    if (acao === 'recusar') { await recusarConvite(g, alvo); return; }
    if (acao === 'sair') { if (confirm('Sair deste grupo?')) await sairDoGrupo(g, alvo); return; }
    if (acao === 'desfazer') { if (confirm('Desfazer este grupo?')) await desfazerGrupo(g, alvo); return; }
    if (acao === 'propor') {
      const r = { nome: '', forma: 'classico', cor1: '#3b5bdb', cor2: '#e0a800', simbolo: '⭐', ...(st.rascunho ?? {}) };
      r.nome = (document.getElementById('gd-nome')?.value ?? r.nome).trim();
      if (r.nome.length < 2) { aviso('Escreva um nome com pelo menos 2 letras.'); return; }
      await proporNome(g, alvo, r); st.rascunho = null; aviso(''); return;
    }
    if (acao === 'confirmar') { await confirmarProposta(g, alvo); }
  }

  // Gestos da guilda: abrir as frases, enviar, avisar o professor ou esconder os recebidos neste aparelho.
  async function acaoGesto(b) {
    const acao = b.dataset.gesto;
    const guilda = grupoDe(st.grupos, atividadeGuilda(st.mundoId), alvo);
    const aviso = (t) => { st.avisoGesto = t; desenhar(); };
    if (acao === 'abrir') { st.gestoAberto = st.gestoAberto === b.dataset.p ? null : b.dataset.p; st.avisoGesto = ''; desenhar(); return; }
    if (acao === 'ocultar') { try { localStorage.setItem(`admq-gestos-oculto-${alvo}`, gestosOculto() ? '0' : '1'); } catch { /* sem armazenamento */ } desenhar(); return; }
    if (acao === 'enviar') {
      if (!guilda?.membros.includes(b.dataset.p)) return;
      try { await enviarGesto({ de: alvo, para: b.dataset.p, turma: st.dados.turma, grupo: guilda.id, tipo: Number(b.dataset.t), dia: diaDe() }); st.gestoAberto = null; aviso('Gesto enviado.'); }
      catch { st.gestoAberto = null; aviso('Não deu para enviar. Você já acenou para esse colega hoje ou o recurso foi desligado.'); }
      return;
    }
    if (acao === 'avisar') {
      const g = st.gestosRec.find((x) => x.id === b.dataset.id); if (!g) return;
      if (!confirm('Avisar o professor sobre este gesto? Só ele vai ver o aviso.')) return;
      try { await avisarProfessor(g, st.dados.turma); aviso('O professor foi avisado.'); } catch { aviso('Não deu para avisar agora. Tente de novo.'); }
    }
  }

  // O avatar com as peças da loja que o aluno veste agora, e o dos colegas com as peças deles.
  const avatarEmUso = () => vestir(st.dados?.avatar ?? {}, st.compras?.usando ?? {}, st.eco?.loja ?? {});
  const perfisVestidos = () => Object.fromEntries(Object.entries(st.perfis).map(([u, p]) => [u, perfilVestido(p, st.eco?.loja ?? {})]));

  function carteira() {
    return calcularCarteira({ fases: st.fasesTodas, progresso: st.progresso, aval: st.aval, recados: st.recados, carteira: st.carteira, compras: st.compras, missoes: st.missoes, trilha: st.trilha, corridas: Object.values(st.corridas), eco: st.eco });
  }

  function telaCarteira() {
    mostrar(htmlCarteira({ c: carteira(), eco: st.eco, compras: st.compras, avatar: avatarEmUso(), avatarBase: st.dados.avatar, mundoAtual: mundoAtual(st.turma), ver, aviso: st.aviso, rec: recursos(), aba: st.abasMochila, tipo: st.tipoLoja }), 'centro alto');
  }

  async function comprar(id) {
    const item = { id, ...(st.eco?.loja?.[id] ?? {}) };
    const c = carteira();
    const pode = podeComprar(item, c.saldo, st.compras);
    if (!item.nome || !pode.ok) { aviso(pode.motivo ?? 'Item indisponível.'); return; }
    if (!confirm(`Comprar ${item.nome} por ${item.preco} AdmBux? O seu saldo fica em ${c.saldo - item.preco}.`)) return;
    const novo = { id, preco: item.preco, em: Date.now() };
    const ref2 = doc(db, 'compras', alvo);
    const espaco = espacoDe(item);
    if (!st.compras) await setDoc(ref2, { uid: alvo, turma: st.dados.turma, itens: [novo], ids: [id], usando: { [espaco]: id }, atualizadoEm: serverTimestamp() });
    else await updateDoc(ref2, { itens: arrayUnion(novo), ids: [...(st.compras.itens ?? []).map((x) => x.id), id], [`usando.${espaco}`]: id, atualizadoEm: serverTimestamp() });
    aviso('');
  }

  async function usar(id, tipo) {
    const emUso = st.compras?.usando?.[tipo] === id;
    // compras antigas ainda não têm a lista de ids (ela é o que as regras conferem ao vestir uma peça)
    await updateDoc(doc(db, 'compras', alvo), { ids: (st.compras?.itens ?? []).map((x) => x.id), [`usando.${tipo}`]: emUso ? '' : id, atualizadoEm: serverTimestamp() });
  }

  function telaAvatar() {
    st.prevAv.escolha = st.escolha;
    st.prevAv.vestir = (av) => vestir(av, st.compras?.usando ?? {}, st.eco?.loja ?? {});
    const pedido = ++st.pedidoAv;
    const rolagem = window.scrollY; const painel = document.querySelector('.av-painel')?.scrollTop ?? 0; const mesmaTela = Boolean(document.querySelector('.criador'));
    htmlCriador({ escolha: st.escolha, aba: st.abaAv, primeiraVez: !st.dados.avatar, erro: st.aviso })
      .then((html) => {
        if (pedido !== st.pedidoAv) return;
        mostrar(html, 'centro alto');
        if (mesmaTela) { window.scrollTo(0, rolagem); const p = document.querySelector('.av-painel'); if (p) p.scrollTop = painel; }
        animarPrevia(st.prevAv);
      })
      .catch(() => mostrar('<section class="cartao"><h1>Não consegui abrir a criação do avatar</h1><p>Confira a conexão e tente de novo.</p><button id="av-tentar" class="botao">Tentar de novo</button></section>', 'centro'));
  }

  // ---------- ações (um único ouvinte para a tela inteira) ----------
  function aviso(texto) {
    st.aviso = texto;
    const el = document.getElementById('msg');
    if (el) el.textContent = texto;
  }

  const refProg = (faseId) => doc(db, 'progresso', progId(alvo, faseId));
  const baseNova = (faseId) => ({ uid: alvo, turma: st.dados.turma, fase: faseId });

  async function marcarTarefa(faseId, etapaId, valor) {
    const p = st.progresso[faseId];
    const dados = { tarefas: { [etapaId]: valor }, atualizadoEm: serverTimestamp() };
    if (!p) Object.assign(dados, baseNova(faseId), { concluida: false });
    await setDoc(refProg(faseId), dados, { merge: true });
  }

  async function marcarResposta(faseId, etapaId, campoId, valor) {
    const p = st.progresso[faseId];
    const dados = { respostas: { [etapaId]: { [campoId]: valor } }, atualizadoEm: serverTimestamp() };
    if (!p) Object.assign(dados, baseNova(faseId), { tarefas: {}, concluida: false });
    await setDoc(refProg(faseId), dados, { merge: true });
  }

  async function alternarConcluida(faseId) {
    const f = st.fases.find((x) => x.id === faseId);
    const p = st.progresso[faseId];
    const nova = !p?.concluida;
    if (nova && f) {
      const todas = etapasDe(f);
      const pend = todas.filter((e) => e.semMarcar !== true && p?.tarefas?.[e.id] !== true);
      if (pend.length) {
        const visiveis = todas.map((e, i) => ({ e, n: i + 1 })).filter((x) => pend.includes(x.e) && etapaLiberada(st.turma, f.id, x.e));
        const travadas = pend.length - visiveis.length;
        aviso(`Ainda falta concluir ${pend.length} etapa(s)${visiveis.length ? ` (etapa ${visiveis.map((x) => x.n).join(', ')})` : ''}${travadas ? `. Há ${travadas} etapa(s) que o professor ainda vai liberar` : ''}.`);
        const lis = document.querySelectorAll('.etapa:not(.feita):not(.trava)');
        lis.forEach((li) => { li.classList.add('destaque', 'aberta'); const c = li.querySelector('.etapa-corpo'); if (c) c.hidden = false; });
        (lis[0] ?? document.getElementById('msg'))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => lis.forEach((li) => li.classList.remove('destaque')), 3500);
        return;
      }
    }
    const dados = { concluida: nova, concluidaEm: nova ? serverTimestamp() : null, atualizadoEm: serverTimestamp() };
    if (!p) Object.assign(dados, baseNova(faseId), { tarefas: {} });
    await setDoc(refProg(faseId), dados, { merge: true });
  }

  app.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    try {
      if (b.id === 'sair') { mapa?.destruir(); mapa = null; signOut(auth); return; }
      if (b.id === 'sair-ver') { mapa?.destruir(); mapa = null; opcoes.aoSair?.(); return; }
      if (b.dataset.nav) {
        const destino = b.dataset.nav;
        st.faseAberta = null; st.missaoAberta = null; st.cartaAberta = null; st.trilhaAberta = false; st.sugestaoAberta = false; st.enqueteAberta = false; st.escolhaEnq = null; st.voltarMapa = false; st.montando = null; st.aviso = '';
        st.noMapa = destino === 'mapa'; st.naGuilda = destino === 'guilda'; st.naCarteira = destino === 'mochila';
        desenhar(); window.scrollTo(0, 0); return;
      }
      if (b.dataset.abaFases) { st.aba = b.dataset.abaFases; desenhar(); window.scrollTo(0, 0); return; }
      if (b.dataset.mundo) { st.mundoSel = b.dataset.mundo; aplicarMundo(); st.faseAberta = null; st.aviso = ''; desenhar(); return; }
      if (b.dataset.mochila) { st.abasMochila = b.dataset.mochila; st.aviso = ''; desenhar(); return; }
      if (b.dataset.loja) { st.tipoLoja = b.dataset.loja; st.aviso = ''; desenhar(); return; }
      if (b.dataset.etapa) {
        // abre e fecha sem redesenhar, para não perder a posição nem o que está sendo digitado
        const li = b.closest('.etapa'); const abrir = !li.classList.contains('aberta');
        st.etapas[b.dataset.etapa] = abrir; li.classList.toggle('aberta', abrir);
        b.setAttribute('aria-expanded', abrir); li.querySelector('.etapa-corpo').hidden = !abrir; return;
      }
      if (b.dataset.fase) { st.faseAberta = b.dataset.fase; st.etapas = {}; st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.dataset.missaoAbrir) { st.missaoAberta = Number(b.dataset.missaoAbrir); st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.id === 'abrir-sugestoes') { st.sugestaoAberta = true; st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.hasAttribute('data-enquete-abrir')) { st.enqueteAberta = true; st.escolhaEnq = null; st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.dataset.enqOp) { st.escolhaEnq = { ...(st.escolhaEnq ?? {}), [b.dataset.enqOp]: b.dataset.v }; desenhar(); return; }
      if (b.hasAttribute('data-corrida-abrir')) { await abrirCorrida({ alvo, turma: st.dados.turma, mundo: st.mundoId, avatar: avatarEmUso(), registro: st.corridas[`${alvo}_${st.mundoId}`], eco: st.eco, ver, mostrarAdmBux: Boolean(st.turma?.recursos?.admbux) }); return; }
      if (b.hasAttribute('data-trilha-abrir')) { st.trilhaAberta = true; st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.dataset.cartaAbrir) { st.cartaAberta = Number(b.dataset.cartaAbrir); st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.id === 'voltar') { st.faseAberta = null; st.missaoAberta = null; st.cartaAberta = null; st.trilhaAberta = false; st.sugestaoAberta = false; st.enqueteAberta = false; st.escolhaEnq = null; st.aviso = ''; if (st.voltarMapa) { st.voltarMapa = false; st.noMapa = true; } desenhar(); return; }
      if (b.id === 'abrir-carteira') { st.naCarteira = true; st.abasMochila = 'loja'; st.aviso = ''; desenhar(); window.scrollTo(0, 0); return; }
      if (b.id === 'tut-prox') { if (st.tutorial >= TUTORIAL.length - 1) { st.tutorial = null; marcarVisto(`admq-tut-${alvo}`); } else st.tutorial += 1; desenhar(); return; }
      if (b.id === 'tut-pular') { st.tutorial = null; marcarVisto(`admq-tut-${alvo}`); desenhar(); return; }
      if (b.id === 'ver-tutorial') { st.tutorial = 0; desenhar(); window.scrollTo(0, 0); return; }
      if (b.dataset.novidade) { marcarVisto(`admq-nov-${alvo}-${b.dataset.novidade}`); desenhar(); return; }
      if (ver) return;
      if (b.dataset.grupo) { await acaoGrupo(b); return; }
      if (b.dataset.gesto) { await acaoGesto(b); return; }
      if (b.dataset.votar) { const v = st.votacoes.find((x) => x.id === b.dataset.votar); if (v) await votar(v, b.dataset.op, alvo, st.dados.turma); return; }
      if (b.dataset.abrirBau) {
        const f = st.fases.find((x) => x.id === st.faseAberta);
        const codigo = document.querySelector(`[data-codigo="${b.dataset.abrirBau}"]`)?.value;
        b.disabled = true;
        const erro = await abrirBau({ f, bau: b.dataset.abrirBau, codigo, grupo: b.dataset.g, uid: alvo, turma: st.dados.turma });
        b.disabled = false;
        const m = document.getElementById('msg-bau'); if (m) m.textContent = erro;
        return;
      }
      if (b.dataset.escudo) {
        st.rascunho = { nome: '', forma: 'classico', cor1: '#3b5bdb', cor2: '#e0a800', simbolo: '⭐', ...(st.rascunho ?? {}) };
        st.rascunho.nome = document.getElementById('gd-nome')?.value ?? st.rascunho.nome;
        st.rascunho[b.dataset.escudo] = b.dataset.v;
        desenhar(); return;
      }
      if (ver) return;
      if (b.hasAttribute('data-sugestao-enviar')) {
        const texto = document.getElementById('sg-texto')?.value.trim() ?? '';
        if (texto.length < 5) { aviso('Escreva a sua ideia com pelo menos 5 letras.'); return; }
        document.activeElement?.blur();
        await gravarSugestao({ uid: alvo, turma: st.dados.turma, mundo: st.mundoId, lista: st.sugestoes, tipo: document.getElementById('sg-tipo').value, texto });
        aviso(''); return;
      }
      if (b.hasAttribute('data-enquete-enviar')) {
        const enq = st.enquetes.find((e) => e.mundo === st.mundoId && e.estado === 'aberta');
        const respostas = { ...(st.escolhaEnq ?? {}) };
        const livre = app.querySelector('textarea[data-enq]'); if (livre) respostas[livre.dataset.enq] = livre.value.trim();
        if (!enqueteCompleta(enq, respostas)) { aviso('Escolha uma opção nas duas primeiras perguntas.'); return; }
        document.activeElement?.blur();
        await gravarEnquete({ enq, uid: alvo, turma: st.dados.turma, respostas });
        st.enqueteAberta = false; st.escolhaEnq = null; aviso(''); return;
      }
      if (b.id === 'concluir') { await alternarConcluida(st.faseAberta); return; }
      if (b.hasAttribute('data-missao-enviar')) { await enviarMissao(); return; }
      if (b.hasAttribute('data-missao-reabrir')) { await salvarMissao({ enviada: false }); return; }
      if (b.id === 'ok-conquista') { conquistasNovas(alvo, carteira().conquistas).marcar(); desenhar(); return; }
      if (b.dataset.comprar) { await comprar(b.dataset.comprar); return; }
      if (b.dataset.usar) { await usar(b.dataset.usar, b.dataset.tipo); return; }
      if (b.id === 'trocar') { st.escolha = normalizar(st.dados.avatar); st.abaAv = 'corpo'; st.editandoAvatar = true; desenhar(); return; }
      if (b.dataset.avC) { st.escolha = { ...st.escolha, [b.dataset.avC]: b.dataset.avV }; telaAvatar(); return; }
      if (b.dataset.avAba) { st.abaAv = b.dataset.avAba; telaAvatar(); return; }
      if (b.dataset.avGiro) { st.prevAv.giro += Number(b.dataset.avGiro); return; }
      if (b.dataset.avPulo) { st.prevAv.pulo = 24; return; }
      if (b.id === 'av-surpresa') { st.escolha = await sortear(Math.random, true); telaAvatar(); return; }
      if (b.id === 'av-tentar') { telaAvatar(); return; }
      if (b.id === 'cancelar') { st.editandoAvatar = false; desenhar(); return; }
      if (b.id === 'salvar') {
        const eraEdicao = st.editandoAvatar;
        st.editandoAvatar = false;
        try {
          await updateDoc(ref, { avatar: paraSalvar(st.escolha) });
        } catch {
          st.editandoAvatar = eraEdicao;
          aviso('Não consegui salvar agora. Tente de novo.');
        }
      }
    } catch {
      aviso('Não consegui salvar agora. Confira a conexão e tente de novo.');
    }
  };

  app.onchange = async (e) => {
    if (ver) return;
    const esc2 = e.target.closest('input[data-escolha]');
    if (esc2 && st.montando) {
      const u = esc2.dataset.escolha;
      st.montando.sel = esc2.checked ? [...st.montando.sel, u] : st.montando.sel.filter((x) => x !== u);
      desenhar();
      return;
    }
    const marcaTrilha = e.target.closest('input[data-trilha-item]');
    if (marcaTrilha) {
      try {
        await setDoc(doc(db, 'trilhasMarcas', alvo), { uid: alvo, turma: st.dados.turma, feitos: { [marcaTrilha.dataset.trilhaItem]: marcaTrilha.checked }, atualizadoEm: serverTimestamp() }, { merge: true });
      } catch { marcaTrilha.checked = !marcaTrilha.checked; aviso('Não consegui salvar. Tente de novo.'); }
      return;
    }
    const resposta = e.target.closest('textarea[data-missao]');
    const maos = e.target.closest('input[data-missao-maos]');
    if (resposta || maos) {
      try {
        await salvarMissao(resposta ? { respostas: { [resposta.dataset.missao]: resposta.value.trim() } } : { emMaos: maos.checked });
        aviso('');
      } catch { aviso('Não consegui salvar a resposta. Tente de novo.'); }
      return;
    }
    const r = e.target.closest('textarea[data-resp]');
    if (r) {
      try { await marcarResposta(st.faseAberta, r.dataset.resp, r.dataset.campo, r.value.trim()); aviso(''); }
      catch { aviso('Não consegui salvar a resposta. Tente de novo.'); }
      return;
    }
    const c = e.target.closest('input[data-tarefa]');
    if (!c) return;
    try { await marcarTarefa(st.faseAberta, c.dataset.tarefa, c.checked); }
    catch { c.checked = !c.checked; aviso('Não consegui salvar. Tente de novo.'); }
  };

  app.oninput = (e) => {
    if (e.target.id === 'gd-nome') { st.rascunho = { forma: 'classico', cor1: '#3b5bdb', cor2: '#e0a800', simbolo: '⭐', ...(st.rascunho ?? {}), nome: e.target.value }; return; }
    if (e.target.id === 'codigo') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  };

  app.onsubmit = async (e) => {
    if (e.target.id === 'form-nome') {
      e.preventDefault();
      const nome = nomeValido(document.getElementById('nome-completo').value);
      if (!nome) { document.getElementById('msg').textContent = 'Escreva o nome e o sobrenome.'; return; }
      try { await setDoc(doc(db, 'nomes', alvo), { nome, turma: st.dados.turma, atualizadoEm: serverTimestamp() }); }
      catch { document.getElementById('msg').textContent = 'Não consegui salvar agora. Tente de novo.'; }
      return;
    }
    if (e.target.id !== 'form-entrada') return;
    e.preventDefault();
    const msg = document.getElementById('msg');
    const nome = nomeValido(document.getElementById('nome-completo').value);
    const cod = document.getElementById('codigo').value.trim().toUpperCase();
    const apelido = document.getElementById('apelido').value.trim();
    if (!/^[A-Z0-9]{4,10}$/.test(cod)) { msg.textContent = 'O código tem de 4 a 10 letras ou números.'; return; }
    if (!nome) { msg.textContent = 'Escreva o nome completo, com sobrenome.'; return; }
    if (apelido.length < 2 || apelido.length > 16) { msg.textContent = 'O nome de usuário precisa ter de 2 a 16 letras.'; return; }
    msg.textContent = 'Conferindo o código...';
    try {
      const c = await getDoc(doc(db, 'codigos', cod));
      if (!c.exists()) { msg.textContent = 'Não encontrei esse código. Confira com o professor.'; return; }
      if (c.data().aberta !== true) { msg.textContent = 'Esta turma não está recebendo cadastros agora.'; return; }
      const lote = writeBatch(db);
      lote.set(ref, { turma: c.data().turma, codigo: cod, apelido, status: 'pendente', criadoEm: serverTimestamp() });
      lote.set(doc(db, 'nomes', alvo), { nome, turma: c.data().turma, atualizadoEm: serverTimestamp() });
      await lote.commit();
    } catch {
      msg.textContent = 'Não deu certo. Confira o código e tente de novo.';
    }
  };

  return () => {
    parar();
    pararNome();
    pararDados();
    mapa?.destruir(); mapa = null;
    app.onclick = null; app.onchange = null; app.oninput = null; app.onsubmit = null;
  };
}