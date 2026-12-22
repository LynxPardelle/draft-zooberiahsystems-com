import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const load = (name) => JSON.parse(readFileSync(new URL('../' + name + '.json', import.meta.url), 'utf8'));
const site = load('site-config');
const allRoutes = new Map(site.routes.map(({ path, pageId }) => [path, pageId]));
const pages = ['consultoria-b2b', 'integracion-pedidos-erp', 'automatizacion-de-procesos',
  'aplicaciones-empresariales', 'ia-documental', 'analitica-operativa', 'arquitectura-aws', 'demostraciones'];
const pageComponents = (page) => load(page + '/components').components;
const labels = (page) => load(page + '/i18n/es').dictionary.page;
const index = (page) => new Map(pageComponents(page).map(entry => [entry.id, entry]));
const demo = index('demostraciones');
const order = demo.get('orderSimulator').config;
const simulation = labels('demostraciones');

test('Each consultation is reachable and has one explicit, consent-tracked evaluation link', () => {
  const incoming = new Set();
  const descriptions = new Set();
  for (const { pageId } of site.routes) {
    for (const component of pageComponents(pageId)) {
      const href = component.config?.href;
      if (href?.startsWith('/')) incoming.add(allRoutes.get(href.split('#')[0]));
    }
  }
  for (const slug of pages) {
    const config = load(slug + '/page-config');
    const nodes = index(slug);
    const all = [...nodes.values()];
    const text = labels(slug);
    assert(incoming.has(slug), slug);
    assert.equal(nodes.size, pageComponents(slug).length, slug);
    assert.equal(all.filter(x => x.config.tag === 'h1').length, 1);
    assert(!descriptions.has(config.seo.description));
    descriptions.add(config.seo.description);
    assert.equal(config.seo.openGraph.description, config.seo.description);
    assert.equal(config.seo.twitter.title, config.seo.title);
    assert.equal(config.structuredData.entries[0].url, config.seo.canonical);
    assert.equal(config.structuredData.entries[1].itemListElement.at(-1).item, config.seo.canonical);
    const main = nodes.get(config.rootIds[2]);
    assert.deepEqual(config.analytics.sectionIds, main.config.components.map(id => nodes.get(id).config.id));
    const visited = new Set();
    const visit = id => {
      assert(!visited.has(id), 'Repeated component ' + id);
      visited.add(id);
      const entry = nodes.get(id);
      assert(entry, slug + ' missing ' + id);
      for (const child of entry.config.components ?? []) visit(child);
      if (entry.valueInstructions) assert(text[id]?.trim(), 'Missing copy for ' + id);
      if (['link', 'button'].includes(entry.type)) assert.match(entry.eventInstructions, /^trackEvent:(nav_click|cta_click|whatsapp_click),/);
      if (entry.config.href?.startsWith('#')) assert(all.some(x => x.config.id === entry.config.href.slice(1)));
    };
    visit(main.id);
    assert.equal(visited.size, nodes.size, slug + ' orphaned components');
    const actions = all.filter(x => x.type === 'link' && x.config.href.startsWith('https://wa.me/'));
    assert.equal(actions.length, 1);
    assert.equal(text[actions[0].id], 'Evaluar el flujo con Operaciones y TI');
    assert.match(actions[0].eventInstructions, /^trackEvent:whatsapp_click,cta,evaluar_flujo,location,[a-z0-9-]+$/);
    assert.doesNotMatch(JSON.stringify([config, all, text]), /localhost|127\.0\.0\.1|file:\/|\.html\b|\bMXN\b|\$\d|\.lynxpardelle\.com|\/admin\b|[A-Z]:\\\\|[?&]token=/i);
  }
});

test('The scenario retains O-104 after a replay and requires cancellation before O-105', () => {
  const views = new Map(order.components.map(id => {
    const node = demo.get(id);
    assert.match(node.condition, /^all:scopeEq,values.paso,/);
    return [node.condition.split(',').at(-1), node];
  }));
  const seen = new Set();
  function walk(sequence) {
    let state = order.initialValues.paso;
    seen.add(state);
    for (const [label, target, expected] of sequence) {
      const current = views.get(state);
      const actions = demo.get(current.config.components.at(-1)).config.components.map(id => demo.get(id));
      const button = actions.find(x => x.config.label === label);
      assert(button, state + ' needs ' + label);
      assert(button.eventInstructions.endsWith(';setScopeValue:paso,' + target + ';focusElementById:paso-' + target));
      const next = views.get(target);
      assert.equal(next.config.id, 'paso-' + target);
      assert.equal(next.config.tabindex, -1);
      assert.equal(simulation[next.id + 'Count'], expected);
      state = target;
      seen.add(state);
    }
  }
  const start = [
    ['Reabrir C-104', 'version', '12 cajas'],
    ['Confirmar 12 cajas', 'orden', '12 cajas'],
    ['Reenviar las 12 cajas', 'reenvio', '12 cajas'],
    ['Solicitar 15 cajas', 'revision', '12 cajas'],
  ];
  const reset = ['Reiniciar', 'cotizacion', '12 cajas'];
  walk([...start,
    ['Conservar 12 cajas', 'original', '12 cajas'],
    ['Aceptar O-104', 'doce', '12 cajas'],
    ['Registrar 8 de 12', 'cuatro', '4 cajas'],
    ['Probar un total de 13', 'limiteDoce', '4 pendientes'],
    ['Completar 12 de 12', 'finDoce', '12 de 12'], reset]);
  walk([...start,
    ['Autorizar 15 cajas', 'aprobado', '12 cajas'],
    ['Cancelar O-104', 'cancelada', 'Sin orden activa'],
    ['Confirmar 15 cajas', 'nueva', '15 cajas'],
    ['Aceptar O-105', 'quince', '15 cajas'],
    ['Registrar 8 de 15', 'siete', '7 cajas'],
    ['Probar un total de 16', 'limiteQuince', '7 pendientes'],
    ['Completar 15 de 15', 'finQuince', '15 de 15'], reset]);
  assert.equal(seen.size, order.components.length);
  for (const [state, view] of views) {
    if (state === order.initialValues.paso) continue;
    const actions = demo.get(view.config.components.at(-1)).config.components;
    assert(actions.some(id => demo.get(id).eventInstructions.endsWith(';setScopeValue:paso,cotizacion;focusElementById:paso-cotizacion')));
  }
  assert.match(simulation.demoLimit, /Simulación.*Sin conexión/);
});

test('Every practice problem has two distinct outcomes with a scoped restart and safe focus targets', () => {
  const options = demo.get('problemPicker').config.options;
  const initial = demo.get('quickScope').config.initialValues;
  assert.equal(initial.problem, options[0].value);
  assert.equal(new Set(options.map(x => x.label)).size, options.length);
  for (const { value } of options) {
    const id = 'case' + value;
    assert.equal(initial[value], 'inicio');
    assert.equal(demo.get(id).condition, 'all:scopeEq,values.problem,' + value);
    assert.match(simulation[id + 'Mode'], /Simulación local.*Datos ficticios/);
    assert.notEqual(simulation[id + 'opcionAText'], simulation[id + 'opcionBText']);
    for (const [side, state] of [['Left', 'opcionA'], ['Right', 'opcionB']]) {
      const instruction = key => ';setScopeValue:' + value + ',' + key + ';focusElementById:' + value + '-' + key;
      assert(demo.get(id + side).eventInstructions.endsWith(instruction(state)));
      assert.equal(demo.get(id + state).config.id, value + '-' + state);
      assert(demo.get(id + state + 'Again').eventInstructions.endsWith(instruction('inicio')));
    }
  }
});
