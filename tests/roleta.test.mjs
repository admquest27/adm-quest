// Roleta: a roda sempre aponta para o prêmio escolhido e hesita num "quase".
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.document = { getElementById: () => null };
const { roletaPadrao, ordemDaRoda, planoDeGiro, apontado, rotacaoPara, metaDaTurma } = await import('../src/roleta.js');

test('o escolhido vai para o índice 0 e um "quase" logo depois', () => {
  const r = roletaPadrao('1A', 'm1');
  for (const real of r.premios.filter((p) => p.real)) {
    const roda = ordemDaRoda(r.premios, real.id);
    assert.equal(roda[0].id, real.id);
    assert.equal(roda[1].real, false);
    assert.equal(roda.length, r.premios.length);
    assert.equal(new Set(roda.map((p) => p.id)).size, roda.length);
  }
});

test('depois de girar, o ponteiro aponta o escolhido; na hesitação, o "quase"', () => {
  for (const n of [4, 5, 6, 8, 9, 12]) {
    const { hesita, final } = planoDeGiro(n);
    assert.equal(apontado(final, n), 0, 'final n=' + n);
    assert.equal(apontado(hesita, n), 1, 'hesita n=' + n);
    assert.ok(final > hesita);
    for (let i = 0; i < n; i++) assert.equal(apontado(rotacaoPara(i, n), n), i);
  }
});

test('o "quase" é possível e nenhum prêmio fala de menção ou aprovação', () => {
  const todos = roletaPadrao('1A', 'm1').premios.map((p) => p.texto).join(' ');
  assert.ok(!/menç|aprova|nota|reprova/i.test(todos));
  assert.ok(!/wi-?fi|segunda-feira deixar/i.test(todos));
});

test('a meta ignora quem faltou e só olha fases encerradas', () => {
  const m = metaDaTurma({
    fases: [{ id: 'f1', mundo: 'm1' }, { id: 'f2', mundo: 'm1' }], estados: { f1: 'encerrada', f2: 'aberta' },
    alunos: [{ uid: 'a' }, { uid: 'b' }, { uid: 'c' }], progresso: { a_f1: { concluida: true }, b_f1: { concluida: false } }, aval: { c_f1: { faltou: true } },
  });
  assert.deepEqual(m, { pct: 50, elegiveis: 2 });
  assert.equal(metaDaTurma({ fases: [], estados: {}, alunos: [], progresso: {}, aval: {} }).pct, null);
});
