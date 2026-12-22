import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { exercises } from '../tools/lib/exercise-demos.mjs';

const read = file => JSON.parse(readFileSync(new URL('../' + file + '.json', import.meta.url)));
const index = slug => new Map(read(slug + '/components').components.map(c => [c.id, c]));
const pages = {
  lotes: 'despensalista', manual: 'citatrama', visitas: 'trazavisita', sedes: 'sedepulso',
  curso: 'aulatraza', abonos: 'saldoevento', entrega: 'logs-cambios', empaque: 'suite-web',
};

test('Every exercise offers one persistent new-tab link before and after either answer', () => {
  const home = index('demostraciones');
  const labels = read('demostraciones/i18n/es').dictionary.page;
  const picker = home.get('problemPicker').config.options;
  const routes = read('site-config').routes;
  assert.deepEqual(picker.map(x => x.value).sort(), Object.keys(pages).sort());
  assert.deepEqual(Object.fromEntries(exercises.map(e => [e.problem, e.slug])), pages);
  assert.equal(new Set(Object.values(pages)).size, picker.length);
  for (const [key, slug] of Object.entries(pages)) {
    const root = 'case' + key;
    const src = '/demostraciones/' + slug;
    const route = routes.find(x => x.path === src);
    assert.equal(route?.pageId, slug);
    const links = [...home.values()].filter(x => x.config.src === src);
    assert.equal(links.length, 1);
    const [link] = links;
    assert(home.get(root).config.components.includes(root + 'Info'));
    assert(home.get(root + 'Info').config.components.includes(link.id));
    assert.equal(home.get(root + 'Info').condition, undefined);
    assert.equal(link.condition, undefined);
    assert.equal(link.eventInstructions, undefined);
    assert.equal(link.type, 'media');
    assert.equal(link.config.tag, 'document');
    assert.equal(link.valueInstructions, 'set:config.alt,i18n,page.' + link.id);
    assert(labels[link.id].includes(route.label));
    assert.match(labels[link.id], /demo completa.*otra pestaña/);
  }
});

test('Each decision is reachable with a unique visible record, keyboard focus and a fresh restart', () => {
  for (const { slug, views, phases } of exercises) {
    const map = index(slug);
    const copy = read(slug + '/i18n/es').dictionary.page;
    const scope = map.get('simulator').config;
    assert.equal(scope.scopeId, slug);
    assert.match(copy.notice, /Simulación con datos ficticios/);
    assert.equal(map.get('back').config.href, '/demostraciones');
    assert.match(copy.resumeExercise, /pestaña del ejercicio/);
    assert(map.get('restart').eventInstructions.endsWith(';resetScope;focusElementById:paso-' + scope.initialValues.paso));
    const ids = new Set(views.map(v => v.id));
    const seen = new Set([scope.initialValues.paso]);
    assert.equal(ids.size, views.length);
    const records = map.get('ledger').config.components.slice(1).map(id => map.get(id));
    for (const id of seen) {
      const node = map.get(id);
      const view = views.find(v => v.id === id);
      assert(view && phases[view.phase - 1]);
      assert.equal(node.condition, 'all:scopeEq,values.paso,' + id);
      assert.equal(node.config.tabindex, -1);
      const matches = records.filter(r => r.condition.split(';').includes('any:scopeEq,values.paso,' + id));
      assert.equal(matches.length, 1, slug + '/' + id);
      const pairs = matches[0].config.components.map(key => [copy[key + 'Label'], copy[key + 'Value']]);
      assert.deepEqual(pairs, view.record);
      const actions = map.get(id + 'Actions').config.components.map(key => map.get(key));
      assert(actions.length > 0);
      assert.equal(new Set(actions.map(a => a.config.label)).size, actions.length);
      for (const a of actions) {
        const next = a.eventInstructions.match(/;setScopeValue:paso,(\w+);focusElementById:paso-\1$/)?.[1];
        assert(ids.has(next), a.id);
        seen.add(next);
      }
    }
    assert.deepEqual(seen, ids);
  }
});

test('Exceptions preserve the decision, order, balance or prior version as appropriate', () => {
  const get = (key, id) => exercises.find(e => e.problem === key).views.find(x => x.id === id);
  const record = (key, id) => Object.fromEntries(get(key, id).record);
  assert.deepEqual(record('lotes', 'exceso'), record('lotes', 'lotes'));
  assert.equal(record('lotes', 'compra1')['Yogures disponibles'], '5');
  assert.equal(record('manual', 'norte2').Ficha, 'Sin coincidencias');
  assert(!get('manual', 'norte2').actions.some(([label]) => label.includes('cita')));
  assert.match(get('manual', 'sur2').help, /16:30/);
  assert.deepEqual(record('visitas', 'agenda'), record('visitas', 'cruce'));
  assert.equal(record('visitas', 'cierre0')['OS-42 · Lector'], 'Pendiente');
  assert.equal(record('visitas', 'cierre1')['OS-42 · Lector'], '10:00 – 11:00');
  for (const n of [0, 1]) assert.deepEqual(record('sedes', 'cerrada' + n), record('sedes', 'conflicto' + n));
  assert.equal(record('curso', 'bloqueo').Vigencia, 'Sin evaluar');
  assert.equal(record('curso', 'vencida1').Vigencia, 'Vencida');
  assert.equal(record('curso', 'original').V1, 'Andén 03');
  assert.equal(record('curso', 'pendiente2').V2, 'Andén 04');
  assert.deepEqual(record('abonos', 'referencia'), record('abonos', 'valle'));
  assert.deepEqual(record('abonos', 'aplicado'), record('abonos', 'reenvio'));
  assert.equal(record('abonos', 'reporte')['Por cubrir'], '1750 pts');
  for (const n of [0, 1, 2, 3]) {
    const fields = record('entrega', 'lectura' + n);
    assert.equal('Alcance' in fields, !!(n & 2));
    assert.equal('Cambios' in fields, !!(n & 1));
    assert.equal('Motivo' in fields, false);
  }
  for (const n of [6, 12]) {
    assert.deepEqual(record('empaque', 'pedido' + n), record('empaque', 'rechazado' + n));
    assert.equal(record('empaque', 'aprobado' + n).Rollos, String(Math.ceil(90 / n) * n));
  }
});
