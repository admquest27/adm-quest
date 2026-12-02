// Peças soltas: o que vira peça da loja, como se veste e o que vai para o perfil dos colegas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { PECAS_LOJA, pecasFaltando, vestir, pecasDoPerfil, perfilVestido, opcoesIniciais, INICIAIS, FANTASIAS } from '../src/vestuario.js';
import catalogo from '../public/lpc/av/catalogo.json' with { type: 'json' };

test('toda peça da loja existe no catálogo e o preço fica nas faixas combinadas', () => {
  for (const [id, i] of Object.entries(PECAS_LOJA)) {
    assert.match(id, /^[a-z0-9-]{2,30}$/, id);
    if (i.slot === 'fantasia') { assert.ok(FANTASIAS[i.peca], id); assert.ok(i.preco >= 90 && i.preco <= 120, id); continue; }
    assert.ok(catalogo.grupos[i.slot].some((p) => p.id === i.peca), id);
    assert.ok(i.preco >= 20 && i.preco <= 60, id);
  }
});

test('toda fantasia tem a imagem, só usa peças do catálogo e não troca olhos nem pele de quem veste (exceto a bruxa verde)', () => {
  const arquivos = new Set(readdirSync(new URL('../public/lpc/fantasias/', import.meta.url)));
  for (const [id, f] of Object.entries(FANTASIAS)) {
    assert.ok(arquivos.has(`${id}.png`), id);
    if (f.pele) assert.ok(arquivos.has(`${f.pele}.png`), id);
    for (const g of ['cabelo', 'cima', 'baixo', 'pes', 'sobrancelha']) if (f.av[g]) assert.ok(g === 'cabelo' && f.av[g] === 'careca' ? true : catalogo.grupos[g].some((p) => p.id === f.av[g]), `${id} ${g}`);
    assert.ok(!('olhos' in f.av), id);
    assert.ok(!('pele' in f.av) || id === 'bruxaverde', id);
  }
});

test('a fantasia troca a roupa básica e as roupas soltas ficam de fora; adereços continuam', () => {
  const loja = { f: { tipo: 'peca', slot: 'fantasia', peca: 'encanador' }, c: { tipo: 'peca', slot: 'cima', peca: 'cardiga' }, h: { tipo: 'peca', slot: 'chapeu', peca: 'mago' } };
  const av = vestir({ cima: 'regata', corCima: 'red', pele: 'brown', olhos: 'green' }, { fantasia: 'f', cima: 'c', chapeu: 'h' }, loja);
  assert.equal(av.fantasia, 'encanador');
  assert.equal(av.cima, 'manga');
  assert.equal(av.chapeu, 'mago');
  assert.equal(av.pele, 'brown');
  assert.equal(av.olhos, 'green');
});

test('as roupas iniciais e as da loja não se repetem, e juntas cobrem o catálogo', () => {
  for (const g of ['cima', 'baixo', 'pes']) {
    const daLoja = Object.values(PECAS_LOJA).filter((i) => i.slot === g).map((i) => i.peca);
    assert.deepEqual(INICIAIS[g].filter((x) => daLoja.includes(x)), []);
    assert.deepEqual(catalogo.grupos[g].map((p) => p.id).filter((x) => !INICIAIS[g].includes(x) && !daLoja.includes(x)), [], g);
  }
});

test('vestir troca a peça do espaço certo e ignora item de outro espaço', () => {
  const loja = { a: { tipo: 'peca', slot: 'chapeu', peca: 'mago' }, b: { tipo: 'peca', slot: 'capa', peca: 'capa', cor: 'red' }, c: { tipo: 'titulo' } };
  const av = vestir({ cima: 'camiseta' }, { chapeu: 'a', capa: 'b', cima: 'c', oculos: 'a' }, loja);
  assert.deepEqual(av, { cima: 'camiseta', chapeu: 'mago', capa: 'capa', corCapa: 'red' });
  assert.deepEqual(vestir({ cima: 'x' }, {}, loja), { cima: 'x' });
});

test('o perfil leva só ids de peças válidas e o colega vê o avatar vestido', () => {
  const loja = { a: { tipo: 'peca', slot: 'chapeu', peca: 'mago' }, c: { tipo: 'titulo' } };
  assert.deepEqual(pecasDoPerfil({ chapeu: 'a', capa: 'c', titulo: 'c' }, loja), { chapeu: 'a' });
  assert.equal(perfilVestido({ avatar: { cima: 'camiseta' }, visual: { pecas: { chapeu: 'a' } } }, loja).avatar.chapeu, 'mago');
});

test('o criador mostra só as iniciais, mais a roupa que o aluno já tinha', () => {
  const lista = catalogo.grupos.cima;
  assert.deepEqual(opcoesIniciais('cima', lista, 'camiseta').map((p) => p.id), INICIAIS.cima);
  assert.ok(opcoesIniciais('cima', lista, 'cardiga').some((p) => p.id === 'cardiga'));
  assert.equal(opcoesIniciais('cabelo', catalogo.grupos.cabelo, 'curto').length, catalogo.grupos.cabelo.length);
  assert.deepEqual(pecasFaltando({}), Object.keys(PECAS_LOJA));
});
