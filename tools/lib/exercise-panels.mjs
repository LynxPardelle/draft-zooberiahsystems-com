// Visual evidence for each decision. Every diagram also has a text equivalent.
// The compiler groups equal variants so only one copy of each enters the bundle.
const ink = '#0b3337';
const aqua = '#9ce9e1';
const lime = '#d5f98a';
const sand = '#ffdda2';
const paper = '#f2f6ee';
const small = { fontSize: '0.83rem', fontWeight: '700', letterSpacing: '0.035em' };
const big = { fontSize: 'clamp(1.25rem, 2.4vw, 1.7rem)', fontWeight: '750', lineHeight: '1.16' };
const code = { fontFamily: 'monospace', whiteSpace: 'pre-wrap', fontSize: '0.95rem', userSelect: 'text' };
const stripe = 'repeating-linear-gradient(90deg,#12383c 0 2px,transparent 2px 4px,#12383c 4px 5px,transparent 5px 8px,#12383c 8px 12px,transparent 12px 14px)';

export function buildPanel({ views, problem }, { text, box, steps }) {
  let serial = 0;
  const key = () => 'artifact' + serial++;
  const line = (label, style = {}) => text(key(), label, { color: ink, ...style });
  const group = (children, style = {}, condition) => box(key(), children, {
    display: 'flex', flexDirection: 'column', gap: '7px', boxSizing: 'border-box', minWidth: '0', ...style,
  }, condition, '');
  const grid = (children, n, style = {}) => group(children, {
    display: 'grid', gridTemplateColumns: 'repeat(' + n + ', minmax(0, 1fr))', gap: '5px', ...style,
  });
  const block = (children, background = paper) => group(children, {
    padding: 'clamp(12px, 1.6vw, 20px)', background, borderRadius: '5px', gap: '11px',
  });
  const chip = (value, background) => line(value, {
    ...small, background, borderRadius: '3px', padding: '7px', textAlign: 'center',
  });
  const rule = (width = '100%') => group([], { background: stripe, height: '18px', width });
  const section = (title, detail, background) => group([line(title, small), line(detail, { fontSize: '0.94rem' })],
    { padding: '9px 12px', gap: '3px', borderLeft: '4px solid ' + ink, background });
  function variants(project, render) {
    const items = new Map();
    for (const v of views) {
      const value = project(v, Object.fromEntries(v.record));
      if (value === null) continue;
      const id = JSON.stringify(value);
      if (!items.has(id)) items.set(id, { value, states: [] });
      items.get(id).states.push(v.id);
    }
    return [...items.values()].map(({ value, states }) =>
      group([render(value)], { width: '100%' }, states.length === views.length ? undefined : steps(...states)));
  }
  const compose = children => box('caseEvidence', children, { gap: '10px', minWidth: '0', alignItems: 'stretch' });
  const bar = (value, color) => group([
    group([], { width: value + '%', background: color, height: '9px' }),
  ], { background: '#c9dbd6', borderRadius: '3px', overflow: 'hidden' });

  if (problem === 'lotes') {
    const bins = ['A', 'B', 'C'].map((label, i) => group([
      line('Lote ' + label, small),
      ...variants(({ stock }) => i === 2 && !stock.received ? null : stock.units[i], n => {
        const color = ['#aa4d28', '#08605d', '#33538a'][i];
        const cups = Array.from({ length: n }, () => group([], {
          background: color, borderTop: '4px solid ' + ink, borderRadius: '2px 2px 6px 6px',
          width: 'min(15px, 3vw)', height: '20px',
        }));
        return group([group(cups, { flexDirection: 'row', gap: '2px', minHeight: '20px' }),
          line(n === 1 ? '1 pieza' : n + ' piezas', small)]);
      }),
      ...(i === 2 ? variants(({ stock }) => !stock.received ? 'Sin recibir' : null, s => line(s, small)) : []),
    ], { padding: '8px 5px', background: '#fff', borderTop: '3px solid ' + [sand, aqua, '#b4cafa'][i] }));
    return compose([block([
      line('Yogur natural · Existencias', big), grid(bins, 3),
      ...variants(({ stock }) => stock.days, days => group([
        line('Febrero · Compra sugerida', small),
        grid([10, 11, 12, 13, 14].map(day => chip(String(day), day === 10 + Math.max(0, days - 1) ? lime : '#deebe6')), 5),
        line(days ? 'Agotamiento estimado · ' + (10 + days) + ' feb' : 'Sin existencias · Reponer hoy', small),
      ])),
      ...variants(({ stock }) => [stock.received, stock.total], ([received, total]) => {
        const income = received ? 8 : 4;
        return line('Inicio 4' + (received ? '  +  4 recibidas' : '') + '  −  ' + (income - total) + ' consumidas  =  ' + total, small);
      }),
    ])]);
  }

  if (problem === 'manual') {
    return compose(variants((v, r) => [r.Manual, r.Revisión, v.sheets, v.cited, r.Ficha === 'Sin coincidencias'],
      ([name, revision, sheets, cited, missing]) => block([
        line('DISTRIBUIDORA ' + name.toUpperCase() + '   /   ' + revision, small),
        line('Manual de almacén', big),
        ...(sheets ? sheets.map(([id, body]) => section('Ficha ' + id + (id === cited ? ' · Cita consultada' : ''),
          body, id === cited ? lime : '#e0ede7')) : [
          section('Ficha 01', 'Cambio de cantidad', '#d9ece7'),
          section('Ficha 02', name === 'Norte' ? 'Aviso duplicado' : 'Horario de recepción', '#d9ece7'),
        ]),
        ...(missing ? [chip('Sin evidencia para esta pregunta', sand)] : []),
        rule('36%'),
      ])));
  }

  if (problem === 'visitas') {
    const timeline = (x, color, width = 50) => group([group([], {
      width: width + '%', marginLeft: x + '%', height: '15px', borderRadius: '3px', background: color,
    })], { background: 'repeating-linear-gradient(90deg,#b2c9c5 0 1px,#dae7e4 1px 12.5%)', paddingBlock: '3px' });
    const events = ['08:30 · Creación', '08:35 · Asignación', '09:00 · Inicio', '09:45 · Cierre'];
    return compose([block([
      line('U-04 · 16 de diciembre', big),
      group(['09:00', '10:00', '11:00'].map(h => line(h, small)), { flexDirection: 'row', justifyContent: 'space-between' }),
      ...variants((v, r) => [Number(r['Eventos de OS-41']) >= 2, v.id === 'cruce', r['OS-42 · Lector'] !== 'Pendiente'],
        ([assigned, conflict, booked]) => group([
          timeline(0, assigned ? '#05796c' : '#829997'),
          line('OS-41 · 09:00 – 10:00' + (assigned ? '' : ' · Propuesta'), small),
          timeline(conflict ? 25 : 50, conflict ? '#bd4d25' : '#3261a3', booked || conflict ? 50 : 0),
          line('OS-42 · ' + (conflict ? '09:30 – 10:30 · Rechazada' : booked ? '10:00 – 11:00' : 'Sin reserva'), small),
          ...(conflict ? [chip('Cruce de 09:30 a 10:00', sand)] : []),
        ])),
      ...variants((v, r) => Number(r['Eventos de OS-41']), count =>
        count ? grid(events.slice(0, count).map(e => chip(e, aqua)), 2) : line('OS-41 · Sin eventos registrados', small)),
      ...variants(v => /^(etiqueta|confirmada|prueba)/.test(v.id) ? v.id.startsWith('etiqueta') : null, pending =>
        group([rule(), line('OS-41 · GUÍAS ALINEADAS', small), line(pending ? 'Sin confirmar' : 'Prueba confirmada', small)],
          { background: '#fff', padding: '12px', border: '1px dashed #315856' })),
    ])]);
  }

  if (problem === 'sedes') {
    return compose(variants(v => [v.id === 'sedes', /^(queretaro|otra)/.test(v.id),
      v.phase === 4 ? v.id.endsWith('1') : null, v.phase === 3 ? v.id.endsWith('1') : null],
    ([overview, other, result, proposal]) => {
      const status = result === null ? 'Vencida · 8 dic' : result ? 'En orden · Cierre tardío' : 'Requiere atención';
      return block([
        line('Cámaras frías · 9 dic', big),
        section('Puebla · IN-041', status, result ? lime : sand),
        section('Querétaro · IN-042', 'En orden · 9 dic', aqua),
        ...(overview ? [] : [line(other ? 'Querétaro · Cierre a las 14:40 UTC' : 'Puebla · Programada el 1 dic por Coordinación', small)]),
        ...(!other && proposal !== null ? [chip('Sin confirmar · ' + (proposal ? 'Sello ajustado' : 'Persiste el hueco'), sand)] : []),
        ...(!other && result !== null ? [line('9 dic · 16:25 UTC · Personal técnico', small),
          line(result ? 'El sello quedó en la guía.' : 'Seguimiento pendiente · Hueco en la esquina superior.')] : []),
      ]);
    }));
  }

  if (problem === 'curso') {
    return compose(variants((v, r) => {
      const version = r.V2 ? 2 : r.V1 ? 1 : 0;
      const day = v.id.startsWith('vencida') || v.id === 'compararenero' ? 1 :
        v.id.startsWith('vigente') || v.id === 'comparar' ? 31 : 0;
      return [version, day, r.Revisión === 'Aceptada' || !!(r.V1 && r.V2), v.id === 'grupo'];
    }, ([version, day, accepted, start]) => block([
      line('Curso R1 · Participante P-01', small),
      line('Auxiliar de recepción', big),
      ...(day ? [grid([chip('31 dic 2026', day === 31 ? lime : '#dfece8'), chip('1 ene 2027', day === 1 ? sand : '#dfece8')], 2),
        line(day === 31 ? 'Último día de vigencia' : 'Se requiere renovación', small)] : []),
      line(start ? 'Por asignar · 30 días' : 'Asignación · Recepción de mercancía', small),
      ...(version ? [section('V1 · Andén 03', version === 2 || accepted ? 'Aceptada por el revisor' : 'Pendiente de revisión', aqua)] : []),
      ...(version === 2 ? [section('V2 · Andén 04', accepted ? 'Aceptada por el revisor' : 'Requiere otra revisión', accepted ? lime : sand)] : []),
      ...(version ? [line('Práctica del 1 dic · Conteo contra remisión', small)] : []),
    ])));
  }

  if (problem === 'abonos') {
    const source = 'movimiento,referencia,puntos\nAB-201,CEN-01,500\nAB-202,ZONA-02,750\nAB-202,ZONA-02,750';
    const roster = [['Centro', 'CEN-01', 'AB-201', 500], ['Valle', 'ZONA-02', '', 0], ['Sierra', 'ZONA-02', 'AB-202', 750]];
    return compose([block([
      ...variants((v, r) => parseInt(r['Total confirmado'] ?? '0', 10), paid => group([
        line((3000 - paid) + ' pts por cubrir', big),
        bar(100 * paid / 3000, '#05796c'),
        line(paid + ' de 3000 pts · ' + Number((100 * paid / 3000).toFixed(1)) + ' % confirmado', small),
        ...roster.map(([name, ref, , amount], i) => {
          const applied = (i === 0 ? paid >= 500 : paid === 1250) ? amount : 0;
          return group([line(name + ' · ' + ref + ' · ' + applied + ' / 1000', small),
            bar(applied / 10, '#316e82')], { gap: '4px' });
        }),
      ])),
      ...variants(v => v.id === 'entrada' ? source : v.id === 'csv' ?
        ['sucursal,abono,aplicado,pendiente', ...roster.map(([name, , movement, n]) => [name, movement, n, 1000 - n].join(','))].join('\n') : null,
        csv => group([line('CSV · Puntos de ejemplo', small), line(csv, code)], { padding: '10px', background: '#fff' })),
      ...variants(v => v.phase === 1 ? null : v.phase < 4 ? 'Copia de AB-202 excluida' :
        '2 abonos · AB-201 y AB-202 · Sin duplicados', detail => chip(detail, aqua)),
    ])]);
  }

  if (problem === 'entrega') {
    return compose(variants((v, r) => {
      if (v.id.startsWith('json')) return ['json', r];
      if (r.Título) return ['ficha', r];
      if (v.id === 'retirada') return ['retirada'];
      return ['interno', r.R1, r.R2, v.id === 'anterior'];
    }, ([mode, data, revision, previous]) => {
      if (mode === 'json') return block([line('Lectura simulada · JSON', small), line(JSON.stringify(data, null, 2), code)]);
      if (mode === 'ficha') return block([
        line('Ficha compartible · ' + data.Revisión, small), line(data.Título, big),
        ...Object.entries(data).slice(2).map(([k, v]) => section(k, v, aqua)),
      ]);
      if (mode === 'retirada') return block([line('Vista retirada', big), chip('Consulta sin resultados', sand)]);
      const corrected = revision && !previous;
      return block([
        line((corrected ? 'R2' : 'R1') + ' · Cantidad aplicada', small),
        grid([chip('12 cajas', aqua), chip(corrected ? 'Autorización' : 'Sin permiso', corrected ? lime : sand), chip('15 cajas', aqua)], 3),
        line('Historial interno · 15 dic', big),
        line('09:02 · R1 presentada', small),
        ...(data !== 'Pendiente' ? [line('09:06 · R1 requiere cambios', small)] : []),
        ...(revision ? [line(revision === 'Aceptada' ? '09:18 · R2 aceptada' : 'R2 · ' + revision, small)] : []),
      ]);
    }));
  }

  if (problem === 'empaque') {
    const tape = n => {
      const color = n === 6 ? '#86ba26' : '#16ab9f';
      return group([grid(Array.from({ length: n }, () =>
        group([], { width: '100%', aspectRatio: '1', borderRadius: '50%',
          background: 'radial-gradient(circle, #fff 0 24%, #a06c39 25% 32%, ' + color + ' 33% 62%, #2a5549 63% 69%, transparent 70%)' })), n === 6 ? 3 : 4,
      { width: '100%', maxWidth: n === 6 ? '124px' : '144px', alignSelf: 'center', gap: '3px' }),
      line((n === 6 ? 'NT-06' : 'NT-12') + ' · ' + n + ' rollos', { ...small, textAlign: 'center' })],
      { background: '#f4d8a7', borderBottom: '6px solid #bb804a', borderRadius: '4px', padding: '9px' });
    };
    return compose([block([
      ...variants((v, r) => Number(r['Rollos por caja'] ?? 0), n => n ? grid([tape(n),
        group([line('72 rollos', small), line(72 / n + ' cajas', big), line('90 rollos', small),
          line(Math.ceil(90 / n) + ' cajas', big)], { justifyContent: 'center', gap: '4px' })], 2, { gap: '15px' }) :
        group([line('Dos formas de pedir 72 rollos', big), grid([tape(6), tape(12)], 2, { alignItems: 'stretch' })])),
      ...variants((v, r) => r.Referencia ? [r.Referencia, r['Cantidad vigente'], v.id.startsWith('cambio')] : null, ([ref, current, pending]) => {
        const qty = ref === 'NT-06' ? 12 : 6;
        return group([line('C-104 · ' + qty + ' cajas de ' + ref, small),
          ...(current ? [chip('O-104 · ' + current + ' vigentes', lime)] : []),
          ...(pending ? [line('Por autorizar · ' + (qty === 12 ? 15 : 8) + ' cajas', small)] : []),
          ...(qty === 6 ? [line('Con 8 cajas se reciben 96 rollos, 6 más de los solicitados.', small)] : []),
        ]);
      }),
    ])]);
  }
  throw Error('Missing exercise evidence for ' + problem);
}
