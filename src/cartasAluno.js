// Carta do Bimestre na tela do aluno: o cartão na lista e a carta aberta. Só HTML.
import { esc } from './ui.js';
import { htmlTela } from './jogo.js';
import { NOME_HAB, NOME_COMP } from './cartas.js';

export function htmlCartaoCarta(c) {
  return `<button type="button" class="jg-missao carta ${c.lidaEm ? 'feita' : ''}" data-carta-abrir="${c.bim}"><span class="selo-carta" aria-hidden="true">✦</span>
    <span class="txt"><strong>Carta do Bimestre</strong><small>${c.bim}º bimestre · só você vê</small></span><span class="chip ${c.lidaEm ? 'sit-validada' : 'sit-inicio'}">${c.lidaEm ? 'Lida' : 'Nova'}</span></button>`;
}

const linha = (nome, m, nomes) => `<li><span>${esc(nome)}</span><span class="chip ${m ? `m-${esc(m)}` : ''}">${esc(nomes[m] ?? 'Sem avaliação')}</span></li>`;

// a mesma carta aparece na prévia do professor
export function htmlPapel(c, apelido) {
  return `<article class="carta-papel">
    <p class="carta-ola">Olá, ${esc(apelido)}!</p>
    <p>${esc(c.texto)}</p>
    <p class="carta-assina">Até a próxima jornada,<br><strong>${esc(c.guia)}</strong></p>
    <h2>Suas habilidades</h2><ul class="carta-mencoes">${(c.habilidades ?? []).map((h) => linha(h.nome, h.mencao, NOME_HAB)).join('')}${linha('Atitudes e valores', c.atitude, NOME_HAB)}</ul>
    <h2>Suas competências</h2><ul class="carta-mencoes">${(c.competencias ?? []).map((k) => linha(k.nome, k.mencao, NOME_COMP)).join('')}</ul>
  </article>`;
}

export function htmlCarta({ c, apelido, rec }) {
  return htmlTela({ aba: 'fases', rec, selo: `${c.bim}º BIMESTRE`, titulo: 'Carta do Bimestre', voltar: 'voltar', textoVoltar: 'Voltar', corpo: htmlPapel(c, apelido) });
}
