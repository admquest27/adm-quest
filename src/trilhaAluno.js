// Trilha do Viajante na tela do aluno: o cartão na lista de fases e a trilha aberta. Só HTML.
import { esc } from './ui.js';
import { htmlTela } from './jogo.js';
import { andamento, aluno_marca, GUIA } from './trilhas.js';

export function htmlCartaoTrilha(trilha, marcas) {
  const a = andamento(trilha, marcas);
  return `<button type="button" class="jg-missao trilha ${a.completa ? 'feita' : ''}" data-trilha-abrir><span class="selo-carta" aria-hidden="true">⛰</span>
    <span class="txt"><strong>Trilha do Viajante</strong><small>${a.completa ? 'Trilha completa' : `${a.confirmados} de ${a.total} confirmados pelo professor`}</small></span>
    <span class="chip ${a.completa ? 'sit-validada' : 'sit-andamento'}">${a.feitos}/${a.total}</span></button>`;
}

function htmlItem(item, trilha, marcas, fases, ver) {
  const confirmado = Boolean(trilha.confirmados?.[item.id]);
  const feito = marcas?.feitos?.[item.id] === true;
  const f = item.tipo === 'fase' ? fases.find((x) => x.id === item.fase) : null;
  const corpo = f
    ? `${f.cartaoResumo ? `<p>${esc(f.cartaoResumo)}</p>` : '<p class="nota">Peça o resumo desta fase ao professor.</p>'}${f.tarefaTrilha ? `<p><strong>Tarefa:</strong> ${esc(f.tarefaTrilha)}</p>` : ''}`
    : item.texto ? `<p>${esc(item.texto)}</p>` : '';
  const marca = !aluno_marca(item)
    ? `<p class="nota">${confirmado ? 'Combinado com o professor.' : 'O professor marca depois da conversa.'}</p>`
    : `<label class="check"><input type="checkbox" data-trilha-item="${esc(item.id)}" ${feito || confirmado ? 'checked' : ''} ${ver || confirmado ? 'disabled' : ''}> <span>${confirmado ? 'Confirmado pelo professor' : feito ? 'Feito, esperando o professor' : 'Marcar como feito'}</span></label>`;
  return `<li class="ms-tarefa ${confirmado ? 'ok' : ''}"><h2>${esc(item.titulo)}${confirmado ? ' <span class="chip sit-validada">Confirmado</span>' : ''}</h2>${corpo}${marca}</li>`;
}

export function htmlTrilha({ trilha, marcas, fases, rec, ver }) {
  const a = andamento(trilha, marcas);
  return htmlTela({
    aba: 'fases', rec, selo: 'CAMINHO DE QUEM CHEGOU DEPOIS', titulo: 'Trilha do Viajante', voltar: 'voltar', textoVoltar: 'Voltar',
    corpo: `<p class="ms-intro">${esc(GUIA)}: "Você chegou depois da turma, e eu também. Vamos no seu ritmo: faça um item de cada vez, e o professor confirma conforme você avança."</p>
      <div class="cam-resumo"><strong>${a.confirmados} de ${a.total}</strong> itens confirmados</div>
      <ul class="lista ms-lista">${trilha.itens.map((i) => htmlItem(i, trilha, marcas, fases, ver)).join('')}</ul>
      <p class="erro" id="msg"></p>`,
  });
}
