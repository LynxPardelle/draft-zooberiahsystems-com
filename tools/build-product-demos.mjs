// Generate the runtime payloads from their scenarios. Run from the draft root.
// The shared renderer consumes JSON only. This file is never shipped to a browser.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { buildPanel } from './lib/exercise-panels.mjs';
import { exercises } from './lib/exercise-demos.mjs';

const read = key => JSON.parse(readFileSync(key + '.json', 'utf8'));
const save = (key, value) => {
  const data = JSON.stringify(value, null, 2) + '\n';
  if (process.argv.includes('--check')) {
    if (readFileSync(key + '.json', 'utf8').replaceAll('\r\n', '\n') !== data) throw Error('Regenerate ' + key);
    return;
  }
  mkdirSync(dirname(key), { recursive: true });
  writeFileSync(key + '.json', data);
};
const shared = new Map(read('demostraciones/components').components.map(x => [x.id, x]));
const copy = read('demostraciones/i18n/es').dictionary.page;
const template = id => structuredClone(shared.get(id));
const eq = (key, value) => 'all:scopeEq,values.' + key + ',' + value;
const steps = (...values) => values.map(v => 'any:scopeEq,values.paso,' + v).join(';');
const stack = 'zProse ank-width-100per';
const row = 'ank-display-flex ank-flexWrap-wrap ank-alignItems-center ank-justifyContent-spaceMINbetween ank-width-100per';
const mono = { fontSize: '0.82rem', fontWeight: '700', letterSpacing: '0.07em', textTransform: 'uppercase' };
const bold = { fontWeight: '700' };
const ink = '#082a2d';
const accent = '#b3f71f';
const mint = '#8ef3df';
const solid = '#effdff';
const muted = '#bfd7db';
const line = '1px solid #28505a';
const band = { borderTop: line, paddingTop: '16px', gap: '12px' };
const sheet = { boxSizing: 'border-box', padding: 'clamp(16px, 2.2vw, 30px)', gap: '15px', borderRadius: '6px' };
const focusBox = { scrollMarginTop: '155px', scrollMarginBottom: '22px' };
const target = id => ({ id, tabindex: -1 });
const point = n => n.toLocaleString('es-MX', { maximumFractionDigits: 2 }) + ' pts';

function build(pageId, brand, title, description, initial, scenario, exercise) {
  const components = [];
  const page = {};
  function add(node) {
    components.push(node);
    return node.id;
  }
  function text(id, value, styles = {}, condition, tag = 'p') {
    page[id] = value;
    return add({ id, type: 'text', config: { tag, classes: 'ank-m-0', text: '',
      styles: { color: solid, lineHeight: '1.45', overflowWrap: 'anywhere', ...styles } },
      valueInstructions: 'set:config.text,i18n,page.' + id, condition });
  }
  function box(id, children, styles = {}, condition, classes = stack, extra = {}) {
    return add({ id, type: 'container', config: { tag: 'div', classes, components: children, styles, ...extra }, condition });
  }
  function button(id, label, changes, focus, kind = 'primary', condition) {
    const style = { primary: 'ordercotizacionGo', secondary: 'orderrevisionOther', quiet: 'orderordenReset' }[kind];
    const node = template(style);
    const actions = changes === 'reset' ? ['resetScope'] :
      Object.entries(changes).map(([key, value]) => 'setScopeValue:' + key + ',' + value);
    return add({ ...node, id, config: { ...node.config, label,
      styles: { maxWidth: '100%', minHeight: '44px', paddingInline: kind === 'quiet' ? '4px' : 'clamp(10px, 3vw, 15px)' } },
      eventInstructions: ['trackEvent:cta_click,cta,' + id + ',location,' + pageId,
        ...actions, 'focusElementById:' + focus].join(';'), condition });
  }
  function pair(id, label, value, color = ink, condition, large = false) {
    return box(id, [
      text(id + 'Label', label, { color, fontSize: '0.98rem' }),
      text(id + 'Value', value, { color, ...bold, fontSize: large ? 'clamp(1.45rem, 3vw, 2rem)' : '1.02rem' }),
    ], { gap: '4px 12px', ...(large && { borderTop: '1px dashed #64858a', paddingTop: '12px' }) }, condition, row);
  }
  // Match the isometric diagram in the combined walkthrough. Always pair it with a written balance.
  function cartons(id, states, cap = '250px') {
    const ids = [];
    for (let i = 0; i < 15; ++i) {
      for (const tone of ['base', 'sent']) {
        const visible = states.filter(([, qty, sent]) => i < qty && (i < sent) === (tone === 'sent'));
        if (!visible.length) continue;
        const node = template('crate' + tone + i);
        ids.push(add({ ...node, id: id + tone + i, condition: steps(...visible.map(x => x[0])) }));
      }
    }
    return box(id, ids, { ...template('orderCrates').config.styles, maxWidth: cap }, undefined, '');
  }
  function step(id, index, total, role, headline, explanation, children) {
    return box(id, [
      box(id + 'Progress', [], { width: '100%', height: '4px',
        background: 'linear-gradient(to right,' + accent + ' ' + Math.round(index * 100 / total) + '%, #28505a 0)' }, undefined, ''),
      text(id + 'Role', index + ' de ' + total + ' · ' + role, { ...mono, color: mint }),
      text(id + 'Title', headline, { fontSize: 'clamp(1.45rem, 2.6vw, 2.15rem)', lineHeight: '1.12', textWrap: 'balance' }, undefined, 'h2'),
      text(id + 'Help', explanation, { color: muted, maxWidth: '52ch' }),
      ...children,
    ], { ...focusBox, gap: '13px' }, eq('paso', id), stack, { ...target('paso-' + id), ariaLabel: headline });
  }
  const header = box('demoHead', [
    box('brandInfo', [
      text('brandCaption', exercise?.caption ?? 'Distribuidora Norte', { ...mono, color: accent, fontSize: '0.76rem' }),
      text('brandTitle', brand, { fontSize: 'clamp(1.9rem, 4vw, 3.1rem)', lineHeight: '1.04' }, undefined, 'h1'),
    ], { gap: '6px' }, undefined, 'zProse'),
    button('restart', 'Reiniciar', 'reset', 'paso-' + initial.paso, 'secondary'),
  ], { gap: '8px', ...(exercise && focusBox) }, undefined, row,
  exercise ? { ...target('decision'), ariaLabel: brand + ' · Decisión actual' } : {});
  const intro = text('notice', exercise ? 'Simulación con datos ficticios. ' + exercise.limit : 'Simulación con datos ficticios y puntos sin valor monetario. Sin envíos ni conexión al ERP.', { color: muted, fontSize: '0.96rem' });
  const content = scenario({ add, text, box, button, pair, cartons, step });
  page.back = exercise ? 'Ver todas las demostraciones' : 'Ver el recorrido de las 12 cajas';
  const back = add({ id: 'back', type: 'link', config: { href: '/demostraciones', classes: 'zTextLink ank-color-linkColor', text: '',
    scrollRestoration: { mode: 'top', behavior: 'auto' } }, valueInstructions: 'set:config.text,i18n,page.back',
    eventInstructions: 'trackEvent:nav_click,navigation,recorrido,location,' + pageId });
  const resume = exercise ? [text('resumeExercise',
    'Para retomar tu respuesta, vuelve a la pestaña del ejercicio. Al recargar esta demo se reinicia solo esta simulación.',
    { ...band, color: muted, fontSize: '0.96rem' })] : [];
  const scope = add({ id: 'simulator', type: 'interaction-scope', config: {
    tag: 'div', scopeId: pageId, initialValues: initial, classes: 'zShell zProse',
    components: [header, intro, ...content, ...resume, back] } });
  const playground = box('playground', [scope], {
    padding: 'clamp(22px, 3.3vw, 48px) clamp(18px, 4vw, 52px)',
    background: 'radial-gradient(ellipse at 75% 32%, #0a3037, transparent 56%), #02161c',
  }, undefined, '', { tag: 'section', id: 'simulacion' });
  for (const id of ['endTitle', 'endLead', 'evaluateFlow', 'flowCloseInner', 'flowClose']) {
    const node = template(id);
    if (node.valueInstructions) page[id] = copy[id];
    if (id === 'evaluateFlow') {
      node.eventInstructions = node.eventInstructions.replace('location,demostraciones', 'location,' + pageId);
      if (exercise) {
        const message = 'Hola, ZooBeriah Systems. Quiero evaluar el flujo de ' + brand +
          ' con Operaciones y TI. ¿Podemos revisar un ejemplo ficticio?';
        node.config.href = node.config.href.split('?')[0] + '?text=' + encodeURIComponent(message);
      }
    }
    add(node);
  }
  page.endLead = exercise ? exercise.question : pageId === 'cotitrama'
    ? '¿Qué lista recibe cada cliente y quién autoriza una excepción? Podemos revisar una cotización ficticia con las reglas de tu distribuidora.'
    : '¿Cómo identifica tu ERP un reenvío y cómo registra almacén cada entrega? Podemos revisar el caso con un pedido ficticio.';
  const main = template('flowMain');
  main.config.components = [playground, 'flowClose'];
  add(main);

  const config = read('demostraciones/page-config');
  config.pageId = pageId;
  const url = config.seo.canonical + '/' + pageId;
  for (const seo of [config.seo, config.seo.openGraph, config.seo.twitter]) Object.assign(seo, { title, description });
  config.seo.canonical = url;
  const [entry, crumb] = config.structuredData.entries;
  Object.assign(entry, { '@type': 'WebPage', '@id': url + '#demo', name: title, description, url });
  crumb.itemListElement.push({ '@type': 'ListItem', position: 4, name: brand, item: url });
  config.analytics.sectionIds = ['simulacion', 'evaluacion'];
  save(pageId + '/page-config', config);
  save(pageId + '/variables', { ...read('demostraciones/variables'), pageId });
  const base = { version: 1, domain: config.domain, pageId };
  save(pageId + '/components', { ...base, components });
  save(pageId + '/i18n/es', { ...base, lang: 'es', dictionary: { page } });
}

function quoteDemo({ text, box, button, pair, cartons, step }) {
  const go = (id, label, paso, fields = {}, kind) => button(id, label, { paso, ...fields }, 'paso-' + paso, kind);
  const open = (id, label, panel, condition) => button(id, label, { panel }, 'panel-' + panel, 'quiet', condition);
  const stages = [
    ['vista', 1, 'Cotiza doce cajas', 'Revisa la lista y el descuento por volumen. Al emitir se guarda el desglose con su versión.',
      go('emitir', 'Emitir C-104', 'emitida', { guardadas: 'una' })],
    ['emitida', 2, 'Propuesta guardada', 'Ventas recibe dos veces la misma solicitud. Repite la emisión con la referencia C-104.',
      go('reenviar', 'Reenviar C-104', 'reenvio')],
    ['reenvio', 3, 'Una sola propuesta', 'Se recuperó el original. Ahora Catálogos cambia el valor de los tornillos de 100 a 108 puntos por caja.',
      go('publicar', 'Publicar lista v2', 'lista', { lista: 'v2' })],
    ['lista', 4, 'Ya está vigente la lista v2', 'Hoy las mismas 12 cajas sumarían 91.2 puntos más con el descuento. Comprueba qué recibió el comprador.',
      go('reabrir', 'Reabrir C-104', 'historica')],
    ['historica', 5, 'C-104 conserva la lista v1', 'El comprador quiere tres cajas más. Calcula una revisión con la lista vigente sin alterar la original.',
      go('revisar', 'Revisar 15 cajas', 'revision')],
    ['revision', 6, '¿Autorizas tres cajas más?', 'La revisión de 15 usa la lista v2. La autorización de la jefatura es simulada.',
      go('autorizar', 'Autorizar 15 cajas', 'autorizada', { guardadas: 'dos' }),
      go('conservar', 'Conservar 12', 'conservada', {}, 'secondary')],
    ['conservada', 7, 'Quedan las doce originales', 'Descartaste la revisión. La propuesta guardada conserva la lista v1 y puedes volver a calcular el cambio.',
      go('recalcular', 'Volver a revisar 15', 'revision')],
    ['autorizada', 7, 'Quince cajas autorizadas', 'Hay dos propuestas. Consulta la original o revisa los datos que necesitará Compras si el cliente acepta.',
      button('traspaso', 'Ver datos para pedidos', { panel: 'datos' }, 'panel-datos')],
  ];
  const graphics = box('graphic', [
    cartons('boxes', stages.map(([key]) => [key, ['revision', 'autorizada'].includes(key) ? 15 : 12, 0]), 'clamp(164px, 45vw, 240px)'),
    text('material', 'TOR-08 · Tornillos de 8 mm', { color: mint, ...bold }),
    text('initialSummary', '12 cajas · 1,140 pts', bold, steps('vista', 'emitida', 'reenvio', 'historica', 'conservada')),
    text('updatedSummary', '12 cajas · 1,231.2 pts', bold, steps('lista')),
    text('revisedSummary', '15 cajas · 1,539 pts', bold, steps('revision', 'autorizada')),
  ], { gap: '6px', alignItems: 'center' });
  const actions = box('stages', stages.map(([id, n, title, detail, ...ids]) =>
    step(id, n, 7, 'Cotización C-104', title, detail, [box(id + 'Actions', ids, {}, undefined, 'zActions')])),
  {}, eq('panel', 'pasos'), stack, target('quote-steps'));
  const panels = [];
  function panel(id, name, children) {
    panels.push(box(id + 'Panel', [
      text(id + 'Heading', name, { fontSize: '1.4rem' }, undefined, 'h2'), ...children,
      button(id + 'Back', 'Volver a la cotización', { panel: 'pasos' }, 'quote-steps', 'secondary'),
    ], { ...band, ...focusBox }, eq('panel', id), stack, { ...target('panel-' + id), ariaLabel: name }));
  }
  panel('materiales', 'Lista de materiales', [
    pair('screws1', 'TOR-08 · Tornillos · v1', point(100), solid, eq('lista', 'v1')),
    pair('screws2', 'TOR-08 · Tornillos · v2', point(108), solid, eq('lista', 'v2')),
    pair('plugs', 'TAQ-08 · Taquetes', point(60), solid),
    pair('washers', 'ARA-08 · Arandelas', point(42), solid),
    text('catalogHint', 'Valores por caja de piezas de 8 mm. El descuento del 5 % se aplica desde 10 cajas.'),
    open('tryAnchors', 'Probar anclajes sin tarifa', 'bloqueo'),
  ]);
  panel('bloqueo', 'Falta la tarifa de ANC-08', [
    text('blocked', 'Emisión bloqueada. Los anclajes no aparecen en la lista. Catálogos debe asignarles una tarifa antes de cotizar. No se usó cero.'),
    ...['ninguna', 'una', 'dos'].map((key, n) => pair('saved' + n, 'Propuestas guardadas', String(n), mint, eq('guardadas', key))),
    pair('blockedCount', 'Nueva emisión', 'Ninguna', solid),
  ]);
  panel('original', 'Cotización original', [
    text('originalNote', 'C-104 · Solo lectura · Lista v1', { color: mint }),
    pair('oldCount', '12 cajas × 100 pts', point(1200), solid),
    pair('oldDiscount', 'Descuento del 5 %', '−60 pts', solid),
    pair('oldSum', 'Total original', point(1140), mint, undefined, true),
  ]);
  panel('datos', 'Datos para SurtiRonda', [
    pair('seller', 'Distribuidora', 'Norte', solid),
    pair('revisionNumber', 'Propuesta', 'C-104 · Revisión 2', solid),
    pair('unit', 'Material y unidad', 'TOR-08 · Caja', solid),
    pair('units', 'Cantidad y lista', '15 cajas · v2', solid),
    pair('newSum', 'Total simulado', point(1539), mint),
    text('handoffNote', 'Faltan la aceptación del comprador, la referencia de entrega y la clave de reenvío. No se creó un pedido. SurtiRonda usa su propio catálogo.'),
  ]);
  const controls = box('quoteTools', [
    open('catalog', 'Lista de materiales', 'materiales'),
    open('missing', 'Probar sin tarifa', 'bloqueo'),
    open('history', 'Ver original · 12 cajas', 'original', eq('lista', 'v2')),
  ], { gap: '4px 17px' }, eq('panel', 'pasos'), 'zActions');
  const receipts = [
    ['preview', 'Vista previa', 'Propuesta inicial', 1, 12, 'vista'],
    ['issued', 'Emitida · 1 propuesta', 'C-104 · Original', 1, 12, 'emitida', 'reenvio', 'historica', 'conservada'],
    ['changed', 'Vista previa · Sin emitir', 'Mismas 12 cajas', 2, 12, 'lista'],
    ['proposed', 'Pendiente · Sin emitir', 'Cambio a 15 cajas', 2, 15, 'revision'],
    ['revised', 'Emitida · 2 propuestas', 'C-104 · Revisión 2', 2, 15, 'autorizada'],
  ].map(([id, state, heading, v, count, ...visible]) => {
    const unit = v === 1 ? 100 : 108;
    const gross = count * unit;
    const discount = gross / 20;
    return box(id + 'Receipt', [
      text(id + 'Status', state + ' · Lista v' + v, { ...mono, color: '#255653' }),
      text(id + 'Name', heading, { color: ink, fontSize: '1.4rem', ...bold }),
      pair(id + 'Gross', count + ' cajas × ' + point(unit), point(gross)),
      pair(id + 'Discount', 'Descuento · 5 %', '−' + point(discount)),
      pair(id + 'Total', 'Total', point(gross - discount), ink, undefined, true),
      text(id + 'Rule', count === 15 ? 'La revisión usa la lista vigente. C-104 conserva las 12 cajas originales.' :
        'Descuento por volumen desde 10 cajas. Los puntos solo sirven para comparar las listas.', { color: '#275553', fontSize: '0.95rem' }),
    ], { ...sheet, background: '#e8f3e9', borderBottom: '5px dashed #95b9aa' }, steps(...visible));
  });
  return [box('mainSplit', [
    box('quoteControls', [graphics, actions, ...panels, controls], { gap: '10px' }),
    box('receipts', receipts),
  ], { ...band, columnGap: 'clamp(24px,5vw,70px)' }, undefined, 'zSplit ank-width-100per')];
}

build('cotitrama', 'CotiTrama', 'CotiTrama | Demo de cotizaciones versionadas | ZooBeriah Systems',
  'Cotiza 12 cajas, compara listas y descuentos, simula una revisión a 15 y revisa qué datos necesita Compras en CotiTrama.',
  { paso: 'vista', panel: 'pasos', lista: 'v1', guardadas: 'ninguna' }, quoteDemo);

function orderDemo({ add, text, box, button, pair, cartons, step }) {
  const accounts = [['Centro', 100], ['Costa', 115]];
  const picker = template('problemPicker');
  Object.assign(picker.config, { fieldId: 'cuenta', label: 'Cuenta de compra', value: 'Centro',
    options: accounts.map(([value, unit]) => ({ value, label: value + ' · ' + point(unit) })) });
  picker.config.optionClasses = picker.config.optionClasses.replace('ank-paddingInline-16px', 'ank-paddingInline-8px')
    .replace('ank-fontSize-1rem', 'ank-fontSize-0_94rem');
  const pick = add({ ...picker, id: 'accountPicker' });
  const go = (id, label, paso, fields = {}, kind) => button(id, label, { paso, ...fields }, 'paso-' + paso, kind);
  const start = [
    ['cuenta', 1, 'Compras', 'Elige una cuenta', 'Norte cotizó 12 cajas. Compara los puntos por caja de Centro y Costa antes de confirmar.',
      pick, go('confirmar', 'Confirmar 12 cajas', 'acuse')],
    ['acuse', 2, 'Compras', 'Se perdió la respuesta', 'El pedido llegó a Ventas. Compras no recibió el acuse. Repite la misma cantidad con la misma clave.',
      go('reenviar', 'Reenviar 12 cajas', 'unico')],
    ['unico', 2, 'Compras', 'Un solo pedido', 'El reenvío recuperó O-104 con sus 12 cajas. Ahora el cliente quiere tres más.',
      go('cambiar', 'Probar cambio a 15 cajas', 'cambio'),
      go('reintentar', 'Repetir el reenvío de 12 cajas', 'repetido', { repetido: 'si' }, 'secondary')],
    ['repetido', 2, 'Compras', 'Sigue el mismo pedido', 'O-104 conserva 12 cajas. Repetir el aviso con la misma clave y cantidad recupera la orden existente.',
      go('nuevoCambio', 'Probar cambio a 15 cajas', 'cambio'),
      go('otroReenvio', 'Repetir el reenvío de 12 cajas', 'repetido', {}, 'secondary')],
    ['cambio', 3, 'Aprobación simulada', 'El cambio requiere autorización', 'Conflicto 409 simulado. No se puede usar la clave original con 15 cajas. O-104 sigue en 12.',
      go('aprobar', 'Autorizar 15 cajas', 'aprobada'),
      go('rechazar', 'Rechazar y conservar 12', 'aceptar12', {}, 'secondary')],
    ['aprobada', 3, 'Ventas', 'Cambio autorizado', 'La aprobación simulada no modifica O-104. Ventas debe cancelarlo antes del surtido para que Compras confirme otro pedido.',
      go('cancelar', 'Cancelar O-104', 'reemplazo')],
    ['reemplazo', 3, 'Compras', 'Confirma el reemplazo', 'Se canceló O-104. Todavía no hay un pedido activo. Usa otra clave para confirmar el de 15 cajas.',
      go('reemplazar', 'Confirmar 15 cajas', 'aceptar15')],
  ];
  const phases = [...start];
  const logItems = [];
  const initialSteps = start.map(([id]) => id);
  const allSteps = [...initialSteps];
  const events = (id, message, condition) => logItems.push(text('event' + id, message,
    { fontSize: '0.97rem', color: muted, borderLeft: '3px solid #368e89', paddingLeft: '12px' }, condition));
  const graphicStates = start.map(([key]) => [key, key === 'reemplazo' ? 15 : 12, 0]);
  const totals = [];
  const replacements = [];
  const statuses = [
    ['Cotización C-104 · Por confirmar', 'cuenta'],
    ['Pedido O-104 · Sin acuse', 'acuse'],
    ['Pedido O-104 · 12 cajas vigentes', 'unico', 'repetido', 'cambio', 'aprobada'],
    ['O-104 cancelado · Nuevo borrador', 'reemplazo'],
  ];
  const logSummary = [
    ['Sin pedidos', 'cuenta'],
    ['1 pedido', 'acuse', 'unico', 'repetido', 'cambio', 'aprobada'],
    ['1 cancelado', 'reemplazo'],
  ];
  for (const n of [12, 15]) {
    const folio = n === 12 ? 'O-104' : 'O-105';
    const delivery = [
      ['aceptar', 4, 'Ventas', 'Acepta el pedido', folio + ' está listo para revisión. Acepta las ' + n + ' cajas antes de registrar la primera entrega.',
        go('acepta' + n, 'Aceptar ' + folio, 'listo' + n)],
      ['listo', 4, 'Ventas', 'Primera entrega', 'El cliente recibió 8 de ' + n + ' cajas. Registra el acumulado. Esta simulación no mueve inventario.',
        go('registrar' + n, 'Registrar 8 cajas', 'parcial' + n)],
      ['parcial', 4, 'Ventas', 'Faltan ' + (n - 8) + ' cajas', 'Ya se surtieron 8 de ' + n + '. Intenta registrar una caja de más o completa la entrega.',
        go('completar' + n, 'Completar ' + n + ' de ' + n, 'fin' + n),
        go('exceso' + n, 'Probar exceso de surtido (' + (n + 1) + ')', 'limite' + n, { exceso: 'si' }, 'secondary')],
      ['limite', 4, 'Ventas', 'Exceso rechazado', 'El acumulado de ' + (n + 1) + ' supera las ' + n + ' cajas pedidas. Se mantienen las 8 surtidas. Faltan ' + (n - 8) + '.',
        go('corregir' + n, 'Completar ' + n + ' de ' + n, 'fin' + n)],
      ['fin', 5, 'Compras', 'Pedido completo', 'Se entregaron las ' + n + ' cajas de ' + folio + '. El catálogo subió 5 puntos por caja. El valor original sigue en el historial.',
        go('recomprar' + n, 'Preparar recompra', 'borrador' + n)],
      ['borrador', 5, 'Compras', 'Recompra preparada', 'El borrador aplica la lista vigente. ' + folio + ' conserva el total anterior. No se generó otra orden.',
        button('otraCuenta' + n, 'Probar otra cuenta', 'reset', 'paso-cuenta')],
    ];
    const keys = delivery.map(([prefix]) => prefix + n);
    phases.push(...delivery.map(([prefix, ...rest]) => [prefix + n, ...rest]));
    graphicStates.push(...keys.map(key => [key, n, key === 'fin' + n ? n : ['parcial' + n, 'limite' + n].includes(key) ? 8 : 0]));
    statuses.push([folio + ' · Por aceptar', keys[0]], [folio + ' · Aceptado', keys[1]],
      [folio + ' · 8 surtidas · ' + (n - 8) + ' pendientes', keys[2], keys[3]],
      [folio + ' · Entrega completa', keys[4]], ['Recompra · Borrador sin enviar', keys[5]]);
    logSummary.push([n === 12 ? '1 vigente' : '1 vigente · 1 cancelado', ...keys.slice(0, 4)],
      [n === 12 ? '1 completo' : '1 completo · 1 cancelado', ...keys.slice(4)]);
    if (n === 15) {
      replacements.push(...keys);
      events('NewOrder', 'Compras confirmó O-105 por 15 cajas con una clave nueva.', steps(...keys));
      events('Void', 'Ventas canceló O-104 antes del surtido.', steps('reemplazo', ...keys));
      events('Approved', 'Autorización simulada para sustituir las 12 cajas por 15.', steps('aprobada', 'reemplazo', ...keys));
    } else {
      events('Rejected', 'Cambio rechazado. Se conservaron las 12 cajas originales.', steps(...keys));
    }
    logItems.unshift(
      text('draftLog' + n, 'Recompra preparada sin enviar otro pedido.', { color: mint }, steps(keys[5])),
      text('doneLog' + n, folio + ' · Se entregaron ' + n + ' de ' + n + ' cajas.', { color: mint }, steps(...keys.slice(4))),
      box('limitLog' + n, [text('overLog' + n, 'Exceso rechazado. El acumulado se mantuvo en ocho cajas.', { color: '#ffda84' }, eq('exceso', 'si'))],
        { gap: '0' }, steps(...keys.slice(3))),
      text('partialLog' + n, folio + ' · Primera entrega de 8. Quedaron ' + (n - 8) + ' pendientes.', { color: muted }, steps(...keys.slice(2))),
      text('acceptedLog' + n, 'Ventas aceptó ' + folio + ' por ' + n + ' cajas.', { color: muted }, steps(...keys.slice(1))),
    );
    allSteps.push(...keys);
    totals.push({ n, keys: [...(n === 12 ? initialSteps.filter(key => key !== 'reemplazo') : ['reemplazo']), ...keys.slice(0, 5)] });
  }
  events('Conflict', 'Conflicto 409 · El reenvío con otra cantidad no modificó O-104.', steps(...allSteps.slice(allSteps.indexOf('cambio'))));
  events('Repeated', 'Reenvío repetido. O-104 sigue siendo único.', eq('repetido', 'si'));
  events('Retry', 'Reenvío recuperado · Mismo pedido O-104, sin duplicar las 12 cajas.', steps(...allSteps.slice(allSteps.indexOf('unico'))));
  logItems.push(box('purchaseLog', accounts.map(([name, unit]) =>
    text('confirmation' + name, name + ' confirmó 12 cajas por ' + point(12 * unit) + '. Se perdió el acuse de O-104.',
      { color: muted }, eq('cuenta', name))), {}, steps(...allSteps.slice(allSteps.indexOf('acuse')))));
  events('Start', 'Norte · Cotización ficticia C-104 por 12 cajas de CAJA-1.');
  const controls = box('tasks', phases.map(([key, n, role, title, detail, ...actions]) =>
    step(key, n, 5, role, title, detail, actions)), {});
  const orderSheet = box('orderSheet', [
    ...statuses.map(([label, ...keys], i) => text('status' + i, label, { color: mint, ...bold }, steps(...keys))),
    cartons('boxes', graphicStates, 'clamp(176px,52vw,282px)'),
    ...accounts.map(([account, unit]) => box('summary' + account, [
      text('account' + account, account + ' · CAJA-1', { ...mono, color: accent }),
      ...totals.flatMap(({ n, keys }) => [
        pair(account + 'Value' + n, n + ' cajas × ' + point(unit), point(n * unit), solid, steps(...keys), true),
        box(account + 'Repeat' + n, [
          pair(account + 'Historic' + n, 'Pedido anterior', point(n * unit), muted),
          pair(account + 'Delta' + n, 'Diferencia', '+' + point(n * 5), mint),
          pair(account + 'Proposed' + n, n + ' cajas × ' + point(unit + 5), point((unit + 5) * n), solid, undefined, true),
        ], { gap: '8px' }, steps('borrador' + n)),
      ]),
      pair(account + 'Extra', 'Con 15 cajas · +' + point(3 * unit), point(15 * unit), '#ffda84', steps('cambio', 'aprobada')),
      pair(account + 'Cancelled', 'O-104 cancelado', point(12 * unit), muted, steps('reemplazo', ...replacements)),
    ], { gap: '10px' }, eq('cuenta', account))),
  ], { ...sheet, gap: '18px', background: '#06252b', border: line });
  const limits = box('limits', [
    text('limitsTitle', '¿Qué se simula?', { ...bold, fontSize: '1.1rem' }, undefined, 'h2'),
    text('limitsText', 'Los folios, los puntos por cuenta y las autorizaciones son ficticios. Las cajas muestran cantidades del pedido, no existencias. No hay conexión con CotiTrama ni con el almacén. Al recargar se borra el ejercicio.', { color: muted }),
  ], band);
  const log = box('log', [
    box('logTitle', [text('logLabel', 'Bitácora', { fontSize: '1.2rem' }, undefined, 'h2'),
      ...logSummary.map(([label, ...keys], i) => text('logStatus' + i, label, { color: mint, ...bold }, steps(...keys)))],
    { gap: '5px' }, undefined, row),
    ...logItems,
  ], { ...band, gap: '8px' });
  return [box('mainSplit', [controls, orderSheet], { ...band, columnGap: 'clamp(24px,5vw,70px)' }, undefined, 'zSplit ank-width-100per'), log, limits];
}

build('surtironda', 'SurtiRonda', 'SurtiRonda | Demo de pedidos y entregas parciales | ZooBeriah Systems',
  'Elige una cuenta y prueba en SurtiRonda el reenvío de un pedido, un cambio a 15 cajas, entregas parciales y una recompra.',
  { paso: 'cuenta', cuenta: 'Centro', repetido: 'no', exceso: 'no' }, orderDemo);

// Keep a single instance of each field variant in the scope. Each view shows
// its fields in order, even when two views share just part of a record.
for (const exercise of exercises) {
  const { slug, brand, title, description, views, phases } = exercise;
  function scenario({ add, text, box, button, step }) {
    function jump(id, label, destination) {
      const node = template('quickNav');
      node.id = id;
      node.config.label = label;
      node.config.styles = { minHeight: '44px' };
      node.eventInstructions = 'trackEvent:nav_click,navigation,' + id + ',location,' + slug + ';skipToMain:' + destination;
      return box(id + 'Wrapper', [add(node)], {}, undefined, 'ank-display-lg-none');
    }
    const fields = new Map();
    const cards = views.map(({ id, phase, title, help, record, actions }) => {
      record.forEach(([label, value], index) => {
        const last = index === record.length - 1;
        const key = JSON.stringify([index, label, value, last]);
        if (!fields.has(key)) fields.set(key, { index, label, value, last, states: [] });
        fields.get(key).states.push(id);
      });
      const controls = actions.map(([label, next], index) => button(id + 'Action' + index, label,
        { paso: next }, 'paso-' + next, index ? 'secondary' : 'primary'));
      return step(id, phase, phases.length, phases[phase - 1], title, help, [
        box(id + 'Actions', controls, { gap: '12px', justifyContent: 'flex-start' }, undefined, row),
      ]);
    });
    const evidence = buildPanel(exercise, { text, box, steps });
    const cells = [...fields.values()].sort((a, b) => a.index - b.index).map(({ label, value, last, states }, i) => {
      const id = 'field' + i;
      return box(id, [
        text(id + 'Label', label, { color: muted, fontSize: '0.95rem' }),
        text(id + 'Value', value, { ...bold, color: last ? accent : solid, fontSize: '1.12rem' }),
      ], { gap: '4px', minWidth: '0', paddingLeft: '12px', borderLeft: '2px solid #40777b' }, steps(...states));
    });
    const ledger = box('ledger', [
      text('sheetTitle', exercise.sheet, { ...mono, color: mint }, undefined, 'h2'),
      box('recordFields', cells, { width: '100%', display: 'grid', gap: '14px',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))' }, undefined, ''),
    ], { ...sheet, padding: 'clamp(14px, 1.8vw, 22px)', background: '#06252b', border: line });
    const decisions = box('decisions', [
      jump('inspectCase', 'Ver el detalle ↓', 'detalle'), ...cards,
    ], { gap: '6px' });
    const details = box('details', [evidence], { ...focusBox, scrollMarginTop: '130px', minWidth: '0' }, undefined, stack,
      { ...target('detalle'), ariaLabel: exercise.sheet });
    const layout = box('mainSplit', [decisions, details],
      { ...band, columnGap: 'clamp(24px,5vw,70px)' }, undefined, 'zSplit ank-width-100per');
    return [layout, ledger, jump('resumeCase', 'Volver a la decisión ↑', 'decision')];
  }
  build(slug, brand, brand + ' | ' + title + ' | ZooBeriah Systems', description,
    { paso: views[0].id }, scenario, exercise);
}
