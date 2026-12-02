// Voz da turma: vagas de sugestão, banco de referências e contagem da enquete.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proximaVaga, referencias, perguntasPadrao, contarEnquete, enqueteCompleta } from '../src/voz.js';

test('cada aluno tem três vagas por mundo', () => {
  assert.equal(proximaVaga([], 'm1'), 1);
  assert.equal(proximaVaga([{ mundo: 'm1', n: 1 }, { mundo: 'm1', n: 3 }], 'm1'), 2);
  assert.equal(proximaVaga([{ mundo: 'm1', n: 1 }, { mundo: 'm1', n: 2 }, { mundo: 'm1', n: 3 }], 'm1'), null);
  assert.equal(proximaVaga([{ mundo: 'm1', n: 1 }], 'm2'), 1);
});

test('as referências somam repetidas, ignoram acento e maiúscula e contam uma vez por aluno', () => {
  const fases = [{ id: 'f1', etapas: [{ id: 'e2', texto: 'x', campos: [{ id: 'jogos', rotulo: 'J' }, { id: 'series', rotulo: 'S' }] }] }];
  const alunos = [{ uid: 'a' }, { uid: 'b' }];
  const progresso = { a_f1: { respostas: { e2: { jogos: 'Minecraft, Free Fire; minecraft', series: 'Stranger Things\nDark' } } }, b_f1: { respostas: { e2: { jogos: 'minecraft, Roblox' } } } };
  const r = referencias({ alunos, progresso, fases });
  assert.deepEqual(r.jogos.itens.map((i) => [i.nome, i.qtd]), [['Minecraft', 2], ['Free Fire', 1], ['Roblox', 1]]);
  assert.equal(r.series.itens.length, 2);
  assert.equal(r.musicas.itens.length, 0);
});

test('a enquete conta as escolhas e separa os textos; só a escolha é obrigatória', () => {
  const enq = { perguntas: perguntasPadrao([{ id: 'f1', codigo: '1-1', nome: 'Casa' }, { id: 'fc', tipo: 'chefao', codigo: '', nome: 'Castelo' }]) };
  assert.equal(enq.perguntas[0].opcoes.length, 1);
  const c = contarEnquete(enq, [{ respostas: { q1: 'f1', q2: 'jogo', q3: 'Mais tempo' } }, { respostas: { q1: 'f1', q2: 'caderno', q3: ' ' } }]);
  assert.equal(c[0].contagem.f1, 2);
  assert.equal(c[1].contagem.jogo, 1);
  assert.deepEqual(c[2].textos, ['Mais tempo']);
  assert.ok(enqueteCompleta(enq, { q1: 'f1', q2: 'jogo' }));
  assert.ok(!enqueteCompleta(enq, { q1: 'f1' }));
});
