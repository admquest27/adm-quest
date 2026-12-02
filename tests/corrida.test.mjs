// Testes da recompensa da Corrida do Castelo e da carteira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { premioDaCorrida, diasComPremio, diasPremiaveis, msDoDia, configCorrida } from '../src/corridaRegras.js';
import { calcularCarteira } from '../src/economia.js';
import { PADROES, ETAPA_M } from '../src/corrida.js';

test('corrida: só rende se passou da distância, uma vez por dia e até o teto', () => {
  assert.equal(diasPremiaveis(null), 50);
  assert.deepEqual(premioDaCorrida({ doc: null, dia: '20270301', metros: 60 }), { ganha: false, motivo: 'curta' });
  assert.deepEqual(premioDaCorrida({ doc: null, dia: '20270301', metros: 100 }), { ganha: true, valor: 2 });
  assert.equal(premioDaCorrida({ doc: { dias: { 20270301: true } }, dia: '20270301', metros: 900 }).motivo, 'hoje');
  const cheio = { dias: Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`2027${String(10 + Math.floor(i / 28)).padStart(2, '0')}${String(1 + (i % 28)).padStart(2, '0')}`, true])) };
  assert.equal(premioDaCorrida({ doc: cheio, dia: '20271231', metros: 900 }).motivo, 'teto');
});

test('corrida: a professora ou o professor muda o prêmio, o teto e a distância', () => {
  const eco = { corrida: { premio: 5, teto: 20, metros: 200 } };
  assert.deepEqual(configCorrida(eco), { premio: 5, teto: 20, metros: 200 });
  assert.equal(diasPremiaveis(eco), 4);
  assert.deepEqual(diasComPremio({ dias: { 20270105: true, 20270101: true, 20270103: true, 20270104: true, 20270102: true } }, eco), ['20270101', '20270102', '20270103', '20270104']);
});

test('corrida: cada dia premiado vira uma linha na carteira, até o teto do mundo', () => {
  const dias = {}; for (let i = 1; i <= 8; i++) dias[`2027030${i}`] = true;
  const c = calcularCarteira({ corridas: [{ mundo: 'm1', dias }], eco: { corrida: { premio: 2, teto: 10 } } });
  const linhas = c.linhas.filter((l) => l.tipo === 'corrida');
  assert.equal(linhas.length, 5);
  assert.equal(c.saldo, 10);
  assert.match(linhas[0].descricao, /Corrida do Castelo \(01\/03\)/);
  assert.equal(msDoDia('20270301'), Date.UTC(2027, 2, 1, 15));
});

test('corrida: cada etapa traz padrões novos e os itens são os conhecidos', () => {
  assert.equal(PADROES.length, ETAPA_M.length);
  const validos = new Set(['b', 'm', 'r', 'c', 'e', 'i', 0]);
  for (const etapa of PADROES) for (const p of etapa) for (const lin of p) { assert.equal(lin.it.length, 3); lin.it.forEach((x) => assert.ok(validos.has(x))); }
  // sempre sobra uma pista livre de muro ou barra em cada linha, para o trecho nunca ser impossível
  for (const etapa of PADROES) for (const p of etapa) for (const lin of p) assert.ok(lin.it.some((x) => !['m', 'r'].includes(x)) || lin.it.every((x) => x === 'r'), JSON.stringify(lin));
});
