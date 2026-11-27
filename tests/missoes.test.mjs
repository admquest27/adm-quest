// Missão Pessoal: quem recebe o quê, o formato igual para todos e a moeda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarMissao, missaoMudou, statusMissao, faltaResponder, bonusDe, missoesVisiveis } from '../src/missoes.js';
import { calcularCarteira, VALORES_PADRAO } from '../src/economia.js';

const habs = { EMT1ADM102: { evid: [{ codigo: '1-2', m: 'NA' }] }, EMT1ADM103: { evid: [{ codigo: '1-3', m: null, faltou: true }] } };
const montar = (recup) => montarMissao({ linha: { c: { habs }, fech: { recup } }, fases: [], bonus: bonusDe(1) });

test('quem está marcado recebe uma tarefa por habilidade; os demais, o aprofundamento', () => {
  const r = montar({ EMT1ADM103: { vai: true }, EMT1ADM102: { vai: true, proposta: 'Refazer o plano.' } });
  assert.equal(r.tipo, 'recuperacao');
  assert.deepEqual(r.tarefas.map((t) => t.id), ['EMT1ADM102', 'EMT1ADM103']);
  assert.equal(r.tarefas[0].entregar, 'Refazer o plano.');
  assert.match(r.tarefas[0].contexto, /1-2.*não foi atendido/);
  assert.match(r.tarefas[1].contexto, /não participou da fase 1-3/);
  assert.equal(montar({ EMT1ADM102: { vai: false, dispensado: true } }).tipo, 'bonus');
  assert.equal(montar(undefined).tipo, 'bonus');
});

test('as duas missões têm os mesmos campos', () => {
  const campos = (m) => Object.keys(m.tarefas[0]).sort();
  assert.deepEqual(campos(montar({ EMT1ADM102: { vai: true } })), campos(montar({})));
});

test('o aprofundamento editado pelo professor substitui o rascunho e é percebido como mudança', () => {
  const antes = montar({});
  const depois = montarMissao({ linha: { c: { habs }, fech: {} }, fases: [], bonus: bonusDe(1, { bonus: [{ titulo: 'Novo', contexto: 'a', entregar: 'b' }] }) });
  assert.ok(missaoMudou(antes, depois));
  assert.ok(!missaoMudou(antes, montar({})));
});

test('situação da missão e o que falta para enviar', () => {
  const m = montar({});
  assert.equal(statusMissao(m, null), 'nova');
  assert.equal(statusMissao(m, { respostas: { b1: 'oi' } }), 'comecada');
  assert.equal(statusMissao(m, { enviada: true }), 'enviada');
  assert.equal(statusMissao({ ...m, recebida: true }, { enviada: true }), 'recebida');
  assert.equal(faltaResponder(m, { b1: 'oi', b2: '  ' }).length, 1);
  assert.equal(faltaResponder(m, {}, true).length, 0);
  assert.deepEqual(missoesVisiveis([{ bim: 1 }, { bim: 2, recolhida: true }, { bim: 3 }]).map((x) => x.bim), [3, 1]);
});

test('a moeda vem só da missão recebida, no mesmo valor para os dois tipos', () => {
  const saldo = (missoes) => calcularCarteira({ missoes }).saldo;
  assert.equal(saldo([{ bim: 1, tipo: 'bonus', recebida: false }]), 0);
  assert.equal(saldo([{ bim: 1, tipo: 'bonus', recebida: true }]), VALORES_PADRAO.missao);
  assert.equal(saldo([{ bim: 1, tipo: 'recuperacao', recebida: true }]), VALORES_PADRAO.missao);
});
