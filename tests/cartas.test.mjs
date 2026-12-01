// Carta do Bimestre: o que entra, quando pode ser enviada e quando mudou.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarCarta, cartaMudou, prontaParaEnviar, pendenciasDaCarta, cartasVisiveis } from '../src/cartas.js';
import { MAPA } from '../src/fechamento.js';

const linha = (revisado, texto = 'Você foi bem.') => ({
  c: { habs: Object.fromEntries(MAPA[1].habs.map((h) => [h, { final: 'A' }])), comps: Object.fromEntries(MAPA[1].comps.map((k) => [k, { final: 'D' }])), atitude: { mencao: 'PA' } },
  campos: { hab: texto, recup: '', part: 'Participou.', obs: '', proposta: '' }, fb: { revisado }, fech: {},
});

test('a carta leva o parágrafo e as menções por nome, sem códigos', () => {
  const c = montarCarta({ bim: 1, linha: linha(true), guia: 'Consultor Cinzento' });
  assert.equal(c.texto, 'Você foi bem. Participou.');
  assert.equal(c.habilidades.length, MAPA[1].habs.length);
  assert.equal(c.atitude, 'PA');
  assert.ok(!JSON.stringify(c).includes('EMT1ADM'));
});

test('só texto revisado e não vazio pode ser enviado', () => {
  assert.ok(prontaParaEnviar(linha(true)));
  assert.ok(!prontaParaEnviar(linha(false)));
  assert.ok(!prontaParaEnviar({ ...linha(true), campos: { hab: ' ' } }));
});

test('mudança de texto ou menção é percebida; pendências aparecem', () => {
  const a = montarCarta({ bim: 1, linha: linha(true) });
  assert.ok(!cartaMudou(a, montarCarta({ bim: 1, linha: linha(true) })));
  assert.ok(cartaMudou(a, montarCarta({ bim: 1, linha: linha(true, 'Outro.') })));
  const l = linha(true); l.c.comps.EMT1ADM1.final = null; l.fech = { recup: { EMT1ADM102: { vai: true } } };
  assert.equal(pendenciasDaCarta(l, montarCarta({ bim: 1, linha: l })).length, 2);
  assert.deepEqual(cartasVisiveis([{ bim: 1 }, { bim: 2, recolhida: true }]).map((x) => x.bim), [1]);
});
