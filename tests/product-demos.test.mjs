import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const load = name => JSON.parse(readFileSync(new URL('../' + name + '.json', import.meta.url), 'utf8'));
const nodes = slug => load(slug + '/components').components;
const index = slug => new Map(nodes(slug).map(node => [node.id, node]));
const products = ['cotitrama', 'surtironda'];

test('Each simulator opens through a document link in the walkthrough and catalogue', () => {
  const home = index('demostraciones');
  const routes = load('site-config').routes;
  const copy = load('demostraciones/i18n/es').dictionary.page;
  assert(home.get('demoIntro').config.components.includes('launchDemos'));
  assert.match(copy.launchNote, /nueva pestaña/i);
  for (const [n, slug] of products.entries()) {
    const path = '/demostraciones/' + slug;
    const links = [...home.values()].filter(x => x.config.src === path);
    assert.equal(routes.find(r => r.path === path)?.pageId, slug);
    assert.equal(links.length, 2);
    const [top, card] = links;
    assert(home.get('launchLinks').config.components.includes(top.id));
    assert(home.get('sample' + n + 'Detail').config.components.includes(card.id));
    for (const link of links) {
      // GenericLink forces internal navigation in the current tab. Document media
      // renders a native anchor with target="_blank" and rel="noopener noreferrer".
      assert.equal(link.type, 'media');
      assert.equal(link.config.tag, 'document');
      assert.equal(link.valueInstructions, 'set:config.alt,i18n,page.' + link.id);
      assert(copy[link.id].toLowerCase().includes(slug));
    }
    assert.equal(index(slug).get('back').config.href, '/demostraciones');
  }
});

test('Generated pages are current and all buttons target existing views inside their own scope', () => {
  execFileSync(process.execPath, ['tools/build-product-demos.mjs', '--check'], { cwd: new URL('../', import.meta.url) });
  for (const { pageId: slug } of load('site-config').routes.filter(r => r.path.startsWith('/demostraciones/'))) {
    const components = nodes(slug);
    const ids = components.map(c => c.config.id).filter(Boolean);
    assert.equal(new Set(ids).size, ids.length);
    const fields = index(slug).get('simulator').config.initialValues;
    assert(!components.some(c => c.type === 'input' && c.config.controlType !== 'button-group'));
    for (const c of components.filter(x => x.type === 'button')) {
      const instructions = c.eventInstructions.split(';');
      if (['inspectCase', 'resumeCase'].includes(c.id)) {
        assert.equal(instructions[0], 'trackEvent:nav_click,navigation,' + c.id + ',location,' + slug);
        assert.deepEqual(instructions.slice(1), ['skipToMain:' + (c.id === 'inspectCase' ? 'detalle' : 'decision')]);
        assert(ids.includes(instructions[1].split(':')[1]));
        continue;
      }
      assert.equal(instructions[0], 'trackEvent:cta_click,cta,' + c.id + ',location,' + slug);
      assert(ids.includes(instructions.at(-1).split(':')[1]));
      for (const action of instructions.slice(1, -1)) {
        if (action === 'resetScope') continue;
        const [, field, value] = /^setScopeValue:(\w+),(\w+)$/.exec(action);
        assert(Object.hasOwn(fields, field));
        if (field === 'paso' || field === 'panel') {
          assert(components.some(node => node.condition === 'all:scopeEq,values.' + field + ',' + value));
        }
      }
    }
  }
});

test('A missing rate cannot issue a quote and accepting a revision keeps the original visible', () => {
  const c = index('cotitrama');
  const labels = load('cotitrama/i18n/es').dictionary.page;
  for (const id of ['missing', 'tryAnchors']) {
    assert.match(c.get(id).eventInstructions, /;setScopeValue:panel,bloqueo;focusElementById:panel-bloqueo$/);
    assert.doesNotMatch(c.get(id).eventInstructions, /setScopeValue:(?:guardadas|lista|paso),/);
  }
  assert.match(c.get('publicar').eventInstructions, /setScopeValue:lista,v2/);
  assert.match(c.get('autorizar').eventInstructions, /setScopeValue:guardadas,dos/);
  assert.match(c.get('conservar').eventInstructions, /setScopeValue:paso,conservada/);
  assert.equal(labels.oldSumValue, labels.previewTotalValue);
  for (const [key, qty, unit] of [['preview', 12, 100], ['changed', 12, 108], ['revised', 15, 108]]) {
    assert.equal(labels[key + 'TotalValue'], (qty * unit * 0.95).toLocaleString('es-MX') + ' pts');
  }
  assert.equal(labels.revisedTotalValue, labels.newSumValue);
});

test('Both purchasing accounts preserve the order balance and price a reorder at the current point value', () => {
  const s = index('surtironda');
  const labels = load('surtironda/i18n/es').dictionary.page;
  for (const [name, unit] of [['Centro', 100], ['Costa', 115]]) {
    for (const n of [12, 15]) {
      assert.equal(labels[name + 'Value' + n + 'Value'], (n * unit).toLocaleString('es-MX') + ' pts');
      assert.equal(labels[name + 'Proposed' + n + 'Value'], (n * (unit + 5)).toLocaleString('es-MX') + ' pts');
      assert.equal(labels[name + 'Historic' + n + 'Value'], labels[name + 'Value' + n + 'Value']);
      const visible = kind => s.get('boxes').config.components
        .filter(id => id.startsWith('boxes' + kind) && s.get(id).condition.split(';').includes('any:scopeEq,values.paso,limite' + n)).length;
      assert.deepEqual([visible('sent'), visible('base')], [8, n - 8]);
    }
  }
  assert.match(s.get('cancelar').eventInstructions, /setScopeValue:paso,reemplazo/);
  assert.match(s.get('reemplazar').eventInstructions, /setScopeValue:paso,aceptar15/);
  assert.match(s.get('rechazar').eventInstructions, /setScopeValue:paso,aceptar12/);
  assert.match(s.get('restart').eventInstructions, /;resetScope;focusElementById:paso-cuenta$/);
});
