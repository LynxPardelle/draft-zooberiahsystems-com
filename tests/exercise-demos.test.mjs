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
    const records = map.get('recordFields').config.components.map(id => map.get(id));
    for (const id of seen) {
      const node = map.get(id);
      const view = views.find(v => v.id === id);
      assert(view && phases[view.phase - 1]);
      assert.equal(node.condition, 'all:scopeEq,values.paso,' + id);
      assert.equal(node.config.tabindex, -1);
      const matches = records.filter(r => r.condition.split(';').includes('any:scopeEq,values.paso,' + id));
      assert.equal(matches.length, view.record.length, slug + '/' + id);
      const pairs = matches.map(({ id: key }) => [copy[key + 'Label'], copy[key + 'Value']]);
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

function states(problem) {
  return new Map(exercises.find(e => e.problem === problem).views.map(v => [v.id, v]));
}

// Read the actual compiled panel, including nested scope conditions.
function panelText(problem, step) {
  const slug = pages[problem];
  const map = index(slug);
  const copy = read(slug + '/i18n/es').dictionary.page;
  const visible = id => {
    const node = map.get(id);
    if (node.condition && !node.condition.split(';').includes('any:scopeEq,values.paso,' + step)) return [];
    return node.type === 'text' ? [copy[id]] : node.config.components.flatMap(visible);
  };
  return visible('caseEvidence').join('\n');
}

test('Every inventory transition charges exactly one lot, preserves rejected exits and receives C once', () => {
  const all = states('lotes');
  const balances = new Set();
  for (const { id, stock, actions } of all.values()) {
    const { units, total, days, buy, received } = stock;
    balances.add([units, received].join('/'));
    assert.equal(units.reduce((n, q) => n + q, 0), total);
    assert.equal(Math.max(...units), days);
    assert.equal(buy, Math.max(10, 9 + days));
    assert.equal(actions.some(([label]) => label.startsWith('Registrar')), !received && buy === 10);
    for (const [label, target] of actions) {
      const next = all.get(target).stock;
      if (label.startsWith('Consumir')) {
        const [, qty, lot] = /^Consumir (\d) de ([ABC])$/.exec(label);
        const expected = [...units];
        expected['ABC'.indexOf(lot)] -= Number(qty);
        assert(expected.every(n => n >= 0));
        assert.deepEqual(next.units, expected);
        assert.equal(next.received, received);
      } else if (label.startsWith('Registrar')) {
        assert.equal(next.total, total + 4);
        assert(next.received && next.units[2] === 4);
      } else if (target === 'exceso') assert.deepEqual(next, stock);
    }
    assert(panelText('lotes', id).includes('consumidas  =  ' + total));
  }
  assert.equal(balances.size, 28);
});

test('Manual contents and exact citations cannot bleed between the two organizations', () => {
  for (const [id, v] of states('manual')) {
    const p = panelText('manual', id);
    const north = id.startsWith('norte');
    assert(p.includes(north ? 'NORTE' : 'SUR'));
    assert.doesNotMatch(p, north ? /16:30|gerencia de operaciones/ : /jefatura de almacén|segundo aviso/);
    if (v.cited) {
      assert.equal(p.match(/Cita consultada/g).length, 1);
      assert(p.includes(v.sheets.find(([number]) => number === v.cited)[1]));
    } else assert(!p.includes('Cita consultada'));
  }
  assert.match(panelText('manual', 'norte2'), /Sin evidencia/);
  assert.match(panelText('manual', 'surmanual'), /16:30/);
});

test('The schedule, inspection and training panels follow evidence and approval boundaries', () => {
  assert.match(panelText('visitas', 'cruce'), /Cruce de 09:30 a 10:00/);
  for (const n of [0, 1]) {
    const all = states('visitas');
    assert.deepEqual(all.get('faltante' + n).record, all.get('iniciar' + n).record);
    assert.deepEqual(all.get('faltante' + n).actions.map(a => a[1]), ['etiqueta' + n]);
    assert.match(panelText('visitas', 'etiqueta' + n), /Sin confirmar/);
    assert.match(panelText('visitas', 'prueba' + n), /Prueba confirmada/);
    assert.equal(panelText('sedes', 'conflicto' + n), panelText('sedes', 'acta' + n));
    assert.match(panelText('sedes', 'otra' + n), n ? /Cierre tardío/ : /Requiere atención/);
  }
  assert.match(panelText('curso', 'bloqueov2'), /V1 · Andén 03[\s\S]+V2 · Andén 04[\s\S]+Requiere otra revisión/);
  assert.match(panelText('curso', 'compararenero'), /Se requiere renovación/);
  assert.match(panelText('curso', 'comparar'), /Último día de vigencia/);
});

test('The copyable closeout has three balances and credits each movement once', () => {
  const source = panelText('abonos', 'entrada');
  const result = panelText('abonos', 'csv');
  assert.equal(source.match(/AB-202,ZONA-02/g).length, 2);
  assert.match(result, /41.7 % confirmado/);
  const rows = result.split('\n').filter(s => s.includes(',')).slice(1).map(s => s.split(','));
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(r => r[1]), ['AB-201', '', 'AB-202']);
  assert.equal(rows.reduce((n, r) => n + Number(r[2]), 0), 1250);
  assert.equal(rows.reduce((n, r) => n + Number(r[3]), 0), 1750);
});

test('All four field projections include R2 and the JSON contains only displayed public fields', () => {
  const all = states('entrega');
  for (let n = 0; n < 4; n++) {
    const raw = panelText('entrega', 'json' + n);
    const value = JSON.parse(raw.slice(raw.indexOf('{')));
    assert.deepEqual(value, Object.fromEntries(all.get('lectura' + n).record));
    assert.equal(value.Revisión, 'R2 · Aceptada');
    assert.equal(raw.includes('O-104'), !!(n & 2));
    assert(!/Motivo|R1|Historial interno/.test(raw));
    const targets = all.get('vista' + n).actions.map(a => a[1]);
    assert(targets.includes('vista' + (n ^ 1)) && targets.includes('vista' + (n ^ 2)));
  }
});

test('Resending C-104 after either decision preserves the revision, pack, quantity and order', () => {
  const all = states('empaque');
  for (const [from, to] of [['aprobado', 'validar'], ['rechazado', 'conservar']]) {
    for (const size of [6, 12]) {
      assert(all.get(from + size).actions.some(([label, id]) => label.includes('C-104') && id === to + size));
      assert.deepEqual(all.get(from + size).record, all.get(to + size).record);
      const count = from === 'aprobado' ? Math.ceil(90 / size) : 72 / size;
      assert(panelText('empaque', to + size).includes('O-104 · ' + count + ' cajas vigentes'));
    }
  }
});

test('Both mobile shortcuts keep the selected state and contact drafts identify just this simulation', () => {
  for (const { slug, brand } of exercises) {
    const map = index(slug);
    const text = new URL(map.get('evaluateFlow').config.href).searchParams.get('text');
    assert(text.includes('flujo de ' + brand + ' con Operaciones y TI'));
    for (const key of ['inspectCase', 'resumeCase']) {
      assert(!/resetScope|setScope/.test(map.get(key).eventInstructions));
      assert.equal(map.get(key + 'Wrapper').config.classes, 'ank-display-lg-none');
    }
  }
});
