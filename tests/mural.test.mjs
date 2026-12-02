// Testes do mural da turma e dos gestos entre integrantes da guilda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fasesDaMeta, marcosDoAluno, muralDaTurma, textoEtapa, svgTorre, ETAPAS } from '../src/mural.js';
import { FRASES, diaDe, diasRecentes, idGesto, colegasDaGuilda, podeAcenar, recebidos } from '../src/gestos.js';

const fases = [
  { id: 'f1', mundo: 'm1', tipo: 'fase' }, { id: 'f2', mundo: 'm1', tipo: 'fase' }, { id: 'f3', mundo: 'm1', tipo: 'fase' },
  { id: 'f4', mundo: 'm1', tipo: 'fase' }, { id: 'ch', mundo: 'm1', tipo: 'chefao' }, { id: 'ex', mundo: 'm1', tipo: 'excel' }, { id: 'o', mundo: 'm2', tipo: 'fase' },
];
const todas = { f1: 'encerrada', f2: 'encerrada', f3: 'encerrada', f4: 'encerrada', ch: 'encerrada', ex: 'encerrada', o: 'encerrada' };

test('mural: só contam fases encerradas do mundo, sem chefão nem Excel', () => {
  assert.deepEqual(fasesDaMeta(fases, todas, 'm1').map((f) => f.id), ['f1', 'f2', 'f3', 'f4']);
  assert.equal(fasesDaMeta(fases, { f1: 'aberta' }, 'm1').length, 0);
});

test('mural: marcos do aluno são as fases da meta que ele concluiu', () => {
  const prog = { a_f1: { concluida: true }, a_f2: { concluida: false }, a_ch: { concluida: true } };
  assert.equal(marcosDoAluno(fases, todas, prog, 'a', 'm1'), 1);
});

test('mural: a meta soma os marcos e acende uma janela por etapa', () => {
  const perfis = { a: { marcos: { m1: 4 } }, b: { marcos: { m1: 0 } }, c: { marcos: { m1: 2 } }, d: {} };
  const m = muralDaTurma({ fases, estados: todas, perfis, mundo: 'm1' });
  assert.equal(m.pct, 38); // 6 de 16
  assert.equal(m.etapa, 1);
  assert.equal(m.proxima, 50);
  assert.match(textoEtapa(m), /Uma janela acesa/);
});

test('mural: sem fases encerradas ou sem perfis, a torre fica apagada e sem porcentagem', () => {
  assert.equal(muralDaTurma({ fases, estados: {}, perfis: { a: {} }, mundo: 'm1' }).pct, null);
  assert.equal(muralDaTurma({ fases, estados: todas, perfis: {}, mundo: 'm1' }).etapa, 0);
});

test('mural: número exagerado no perfil não passa de uma fase a mais por aluno', () => {
  const m = muralDaTurma({ fases, estados: todas, perfis: { a: { marcos: { m1: 999 } }, b: { marcos: { m1: 'x' } } }, mundo: 'm1' });
  assert.equal(m.pct, 50);
  assert.equal(m.etapa, 2);
  const cheia = muralDaTurma({ fases, estados: todas, perfis: { a: { marcos: { m1: 4 } } }, mundo: 'm1' });
  assert.equal(cheia.etapa, ETAPAS.length);
  assert.match(textoEtapa(cheia), /toda acesa/);
});

test('torre: acende tantas janelas quanto a etapa', () => {
  assert.equal((svgTorre(0).match(/#ffd35a/g) ?? []).length, 0);
  assert.equal((svgTorre(3).match(/fill="#ffd35a" stroke/g) ?? []).length, 3);
});

test('gestos: seis frases, dia de Brasília e ids estáveis', () => {
  assert.equal(FRASES.length, 6);
  assert.equal(diaDe(Date.UTC(2027, 2, 8, 2, 30)), 20270307); // 23h30 de domingo em Brasília
  assert.equal(diaDe(Date.UTC(2027, 2, 8, 3, 0)), 20270308);
  assert.deepEqual(diasRecentes(Date.UTC(2027, 2, 1, 12)), [20270301, 20270228]);
  assert.equal(idGesto('a', 'b', 20270301), 'a_b_20270301');
});

test('gestos: só os colegas da guilda e só quem ainda não recebeu hoje', () => {
  const guilda = { membros: ['a', 'b', 'c', 'd'] };
  const colegas = colegasDaGuilda(guilda, 'a');
  assert.deepEqual(colegas, ['b', 'c', 'd']);
  assert.deepEqual(podeAcenar(colegas, [{ para: 'b', dia: 20270301 }, { para: 'c', dia: 20270228 }], 20270301), ['c', 'd']);
  assert.deepEqual(colegasDaGuilda(null, 'a'), []);
});

test('gestos: recebidos de hoje e ontem, com a contagem dos novos', () => {
  const lista = [{ de: 'b', tipo: 0, dia: 20270301, em: 300 }, { de: 'c', tipo: 4, dia: 20270228, em: 100 }, { de: 'd', tipo: 2, dia: 20270101, em: 50 }, { de: 'e', tipo: 99, dia: 20270301, em: 400 }];
  const r = recebidos(lista, [20270301, 20270228], 200);
  assert.deepEqual(r.lista.map((g) => g.de), ['b', 'c']);
  assert.equal(r.novos, 1);
});
