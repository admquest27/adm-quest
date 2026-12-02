// Trilha do Viajante: quem ganha sugestão, itens e moeda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fasesPerdidas, sugerirItens, andamento, novoIdLivre } from '../src/trilhas.js';
import { calcularCarteira, VALORES_PADRAO } from '../src/economia.js';

const fases = [
  { id: 'f1', ordem: 1, codigo: '1-1', nome: 'Casa', essencial: true },
  { id: 'f2', ordem: 2, codigo: '1-2', nome: 'Dunas', essencial: false },
  { id: 'f3', ordem: 3, codigo: '1-3', nome: 'Oficina', essencial: true },
  { id: 'f4', ordem: 4, codigo: '1-4', nome: 'Terra', essencial: true },
  { id: 'fc', ordem: 9, codigo: '', nome: 'Castelo', essencial: true, tipo: 'chefao' },
];
const turma = { datas: { f1: { aberta: '2027-02-01' }, f2: { aberta: '2027-02-08' }, f3: { aberta: '2027-02-22' }, f4: { aberta: '2027-03-08' }, fc: { aberta: '2027-03-15' } } };

test('só entram fases essenciais que a turma abriu antes da entrada, sem o chefão', () => {
  assert.deepEqual(fasesPerdidas({ dataEntrada: '2027-03-01' }, fases, turma).map((f) => f.id), ['f1', 'f3']);
  assert.deepEqual(fasesPerdidas({ dataEntrada: '2027-02-01' }, fases, turma), []);
  assert.deepEqual(fasesPerdidas({}, fases, turma), []);
});

test('a sugestão traz boas-vindas, as fases e o caderno, sem padrinho', () => {
  const itens = sugerirItens({ dataEntrada: '2027-03-01' }, fases, turma);
  assert.deepEqual(itens.map((i) => i.id), ['bv', 'f_f1', 'f_f3', 'cad']);
  assert.ok(!itens.some((i) => /padrinho|madrinha/i.test(i.titulo)));
});

test('andamento conta o que o aluno marcou e o que o professor confirmou', () => {
  const trilha = { itens: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], confirmados: { a: 1, b: 2 } };
  assert.deepEqual(andamento(trilha, { feitos: { c: true } }), { total: 3, feitos: 3, confirmados: 2, completa: false });
  assert.ok(andamento({ ...trilha, confirmados: { a: 1, b: 1, c: 1 } }, null).completa);
  assert.equal(novoIdLivre([{ id: 'x1' }, { id: 'x4' }, { id: 'bv' }]), 'x5');
});

test('AdmBux da trilha: só fase confirmada e não validada na turma', () => {
  const trilha = { itens: [{ id: 'f_f1', tipo: 'fase', fase: 'f1', titulo: '1-1 Casa' }, { id: 'f_f3', tipo: 'fase', fase: 'f3', titulo: '1-3' }, { id: 'cad', tipo: 'caderno' }], confirmados: { f_f1: 10, f_f3: 20, cad: 30 } };
  assert.equal(calcularCarteira({ trilha }).saldo, 2 * VALORES_PADRAO.trilha);
  const linhas = calcularCarteira({ trilha, fases: [{ id: 'f3', mundo: 'm1', ordem: 3, codigo: '1-3' }], aval: { f3: { validada: true } } }).linhas;
  assert.equal(linhas.filter((l) => l.tipo === 'trilha').length, 1);
});
