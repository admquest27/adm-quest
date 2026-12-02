// Meu caminho: menção atual por habilidade, só a partir de fases validadas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// a tela usa ui.js, que procura o #app da página: aqui basta um documento de mentira
globalThis.document = { getElementById: () => null };
const { habilidadesDoMundo, htmlCaminho } = await import('../src/meuCaminho.js');

const fases = [
  { id: 'f2', ordem: 2, codigo: '1-2', nome: 'Dunas', habilidades: ['EMT1ADM102'] },
  { id: 'f5', ordem: 5, codigo: '1-5', nome: 'Noite', habilidades: ['EMT1ADM105', 'EMT1ADM102'] },
];

test('vale a fase validada mais recente; sem validação, sem menção', () => {
  const aval = { f2: { validada: true, mencoes: { EMT1ADM102: 'PA' } }, f5: { validada: false, mencoes: { EMT1ADM102: 'A', EMT1ADM105: 'A' } } };
  const h = Object.fromEntries(habilidadesDoMundo(1, fases, aval).map((x) => [x.cod, x]));
  assert.equal(h.EMT1ADM102.mencao, 'PA');
  assert.equal(h.EMT1ADM105.mencao, null);
  assert.equal(h.EMT1ADM702.semFase, true);
  aval.f5.validada = true;
  assert.equal(habilidadesDoMundo(1, fases, aval).find((x) => x.cod === 'EMT1ADM102').mencao, 'A');
});

test('a tela mostra palavras, a falta como pendência e nada de frequência ou códigos', () => {
  const html = htmlCaminho({
    bim: 1, fases, estados: { f2: 'encerrada', f5: 'aberta' }, progresso: {},
    aval: { f2: { faltou: true } }, recados: [{ marca: 'Atitude colaborativa', texto: 'Ajudou a turma.', fase: 'f2' }],
  });
  assert.match(html, /Você faltou na dinâmica/);
  assert.match(html, /Ajudou a turma/);
  assert.ok(!/EMT1ADM|frequência/i.test(html));
});
