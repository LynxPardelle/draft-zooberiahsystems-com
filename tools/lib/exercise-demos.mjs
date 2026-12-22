// Public, self-contained decisions. Each view owns a fixed record and explicit next actions.
// Convert these records to native components at build time. No product API or storage is used.
function view(id, phase, title, help, record, ...actions) {
  return { id, phase, title, help, record, actions };
}

function inventory() {
  // Buying is allowed once, on the suggested date. A zero after receipt differs
  // from a lot that has never been received, even when both balances are zero.
  const name = (a, b, c) => {
    if (c === null) return ({ 31: 'lotes', 30: 'parcial', 10: 'ultima', '01': 'reponer', '00': 'cero' })['' + a + b] ?? 'saldo' + a + b;
    if (a === 0 && c === 4) return 'compra' + b;
    return 'resto' + a + b + c;
  };
  const views = [];
  function state(a, b, c, blocked = false) {
    const received = c !== null;
    const units = [a, b, c ?? 0];
    const total = a + b + (c ?? 0);
    const days = Math.max(...units);
    const buy = 10 + Math.max(0, days - 1);
    const id = blocked ? 'exceso' : name(a, b, c);
    const record = [
      ['A · vence el 11 feb', a + ' de 3'], ['B · vence el 20 feb', b + ' de 1'],
      ...(received ? [['C · vence el 26 feb', c + ' de 4']] : []),
      ['Compra sugerida', buy + ' feb'], ['Yogures disponibles', String(total)],
    ];
    const actions = [];
    if (id === 'lotes') actions.push(['Probar 4 de A', 'exceso']);
    if (buy === 10 && !received) actions.push(['Registrar 4 piezas en C', name(a, b, 4)]);
    for (const [index, n] of units.entries()) {
      for (let take = n; take > 0; take--) {
        const next = [a, b, c];
        next[index] -= take;
        actions.push(['Consumir ' + take + ' de ' + 'ABC'[index], name(...next)]);
      }
    }
    if (blocked || !total) actions.push(['Volver al inicio', 'lotes']);
    const title = blocked ? 'El lote A solo tiene tres piezas' : id === 'lotes' ? '¿De qué lote vas a consumir?'
      : !total ? 'Se agotaron las piezas' : 'Compra sugerida para el ' + buy + ' de febrero';
    const help = blocked ? 'Salida rechazada. El lote B conserva su pieza. Selecciona por separado la cantidad de cada lote.'
      : id === 'lotes' ? 'Hoy es 10 de febrero. Hay cuatro yogures y el lote A vence mañana. Prueba retirar cuatro de A o elige un consumo parcial.'
      : !total ? (received ? 'Ya registraste una reposición. Puedes iniciar otra práctica.' : 'El saldo llegó a cero. Registra la compra de ejemplo para recibir el lote C.')
      : (days === 1 ? 'Queda un día' : 'Quedan ' + days + ' días') + ' de consumo estimado a una pieza diaria por lote. La compra se sugiere un día antes del último agotamiento.';
    const phase = received ? 4 : buy === 10 ? 3 : total === 4 ? 1 : 2;
    views.push({ ...view(id, phase, title, help, record, ...actions), stock: { units, received, days, buy, total } });
  }
  for (const a of [3, 2, 1, 0]) for (const b of [1, 0]) {
    state(a, b, null);
    if (a <= 1) for (let c = 4; c >= 0; c--) state(a, b, c);
  }
  state(3, 1, null, true);
  return views;
}

function manuals() {
  const questions = ['¿Quién autoriza el cambio?', '¿Cómo trato un reenvío?', '¿Cuándo cierra el andén?'];
  const summaries = {
    Norte: ['Antes del surtido, la jefatura de almacén debe autorizar por escrito el cambio de 12 a 15 cajas.',
      'Registra el reenvío en O-104. Conserva una sola orden para la cotización C-104.'],
    Sur: ['La gerencia de operaciones autoriza el cambio y prepara otra hoja de surtido.', null,
      'De lunes a viernes, el andén de devoluciones cierra a las 16:30.'],
  };
  const excerpts = {
    Norte: [
      ['01', 'La jefatura de almacén autoriza por escrito el cambio de 12 a 15 cajas en la orden O-104 antes de surtirla.'],
      ['02', 'Si se reenvía la cotización C-104 por 12 cajas, registra el segundo aviso en la orden O-104 sin crear otra orden.'],
      null,
    ],
    Sur: [
      ['01', 'La gerencia de operaciones autoriza el cambio de 12 a 15 cajas y emite una nueva hoja de surtido.'],
      null,
      ['02', 'El andén de devoluciones cierra a las 16:30 de lunes a viernes.'],
    ],
  };
  return Object.entries(excerpts).flatMap(([name, answers]) => {
    const key = name.toLowerCase();
    const other = key === 'norte' ? 'Sur' : 'Norte';
    const change = ['Consultar en ' + other, other.toLowerCase()];
    const info = [['Manual', name], ['Revisión', key === 'norte' ? 'R03' : 'R02']];
    const sheets = answers.filter(Boolean);
    const open = ['Abrir manual de ' + name, key + 'manual'];
    return [
      view(key, 1, 'Consulta el manual de ' + name, 'Elige una pregunta sobre la orden O-104 o el andén de devoluciones. Cada empresa tiene su propio manual.',
        [...info, ['Fichas', '2']], ...questions.map((q, i) => [q, key + i]), open, change),
      { ...view(key + 'manual', 2, 'Manual de almacén · ' + name,
        'Lee las dos fichas de esta revisión. Solo puedes fundamentar una respuesta con el manual de la organización seleccionada.',
        [...info, ['Fichas', '2']], ['Volver a preguntas', key], ['Abrir manual de ' + other, change[1] + 'manual']), sheets },
      ...answers.flatMap((answer, i) => {
        const back = ['Volver a preguntas', key];
        const compare = [change[0], change[1] + i];
        const record = [...info, ['Ficha', answer ? answer[0] : 'Sin coincidencias']];
        return [
          view(key + i, 2, questions[i], answer ? summaries[name][i] : 'El manual de ' + name + ' no cubre esta pregunta. Consulta al responsable antes de tomar una decisión.',
            record, ...(answer ? [['Ver cita exacta', key + 'cita' + i]] : [open]), compare, back),
          ...(answer ? [{ ...view(key + 'cita' + i, 3, name + ' · Ficha ' + answer[0], '«' + answer[1] + '»',
            [...record, ['Decisión', 'Revisión humana']], back, compare, open), sheets, cited: answer[0] }] : []),
        ];
      }),
    ];
  });
}

function visits() {
  const record = (state, count, booked = false) => [
    ['OS-41 · Impresora', state], ['U-04', count > 1 ? '09:00 – 10:00' : 'Disponible'],
    ['OS-42 · Lector', booked ? '10:00 – 11:00' : 'Pendiente'], ['Eventos de OS-41', String(count)],
  ];
  return [
    view('orden', 1, 'Una impresora necesita calibración', 'La unidad U-04 también tiene una solicitud para revisar un lector. Organiza las visitas de una hora.', record('Borrador', 0),
      ['Crear orden OS-41', 'asignar']),
    view('asignar', 2, 'Reserva la unidad para la impresora', 'La primera visita requiere cuatro tramos de quince minutos a partir de las nueve.', record('Sin asignar', 1),
      ['Asignar U-04 a las 09:00', 'agenda']),
    view('agenda', 3, '¿Cabe el lector a las 09:30?', 'La orden OS-41 ya ocupa la unidad hasta las 10:00. Comprueba qué sucede con una visita que empiece antes.', record('Asignada', 2),
      ['Probar OS-42 a las 09:30', 'cruce']),
    view('cruce', 3, 'Hay un cruce de 30 minutos', 'La reserva original sigue intacta. Reprograma el lector para las diez o déjalo pendiente.', record('Asignada', 2),
      ['Asignar OS-42 a las 10:00', 'visita1'], ['Dejar OS-42 pendiente', 'visita0']),
    ...[1, 0].flatMap(b => {
      const pending = record('En curso', 3, b);
      const done = [...record('Cerrada', 4, b), ['Prueba', 'Confirmada']];
      return [
        view('visita' + b, 4, b ? 'Las visitas son consecutivas' : 'Solo la impresora tiene reserva', 'Inicia OS-41. La decisión sobre el lector se conserva mientras atiendes la impresora.', record('Asignada', 2, b),
          ['Iniciar visita OS-41', 'iniciar' + b]),
        view('iniciar' + b, 5, 'Falta la prueba de impresión', 'El cierre requiere evidencia confirmada. Genera una etiqueta de prueba para la impresora.', pending,
          ['Simular calibración', 'etiqueta' + b], ['Probar cierre sin evidencia', 'faltante' + b]),
        view('faltante' + b, 5, 'Falta confirmar la prueba de OS-41', 'La visita sigue abierta. Verifica la etiqueta de la impresora y confirma que corresponde a esta orden.', pending,
          ['Simular calibración', 'etiqueta' + b]),
        view('etiqueta' + b, 5, 'OS-41 · Guías alineadas', 'La etiqueta de prueba es legible y coincide con la orden de la impresora. Confírmala antes del cierre.', [...pending, ['Prueba', 'Sin confirmar']],
          ['Adjuntar y confirmar prueba', 'confirmada' + b], ['Repetir calibración', 'iniciar' + b]),
        view('confirmada' + b, 6, 'La evidencia quedó vinculada', 'La orden de la impresora está lista para cerrar. El lector conserva su estado.', [...pending, ['Prueba', 'Confirmada']],
          ['Cerrar visita', 'cierre' + b]),
        view('cierre' + b, 7, 'Visita cerrada', 'El historial conserva creación, asignación, inicio y cierre. Consultar la prueba mantiene los cuatro eventos.', done,
          ['Ver evidencia', 'prueba' + b]),
        view('prueba' + b, 7, 'Etiqueta de prueba de OS-41', 'Impresora calibrada · Guías alineadas. La confirmación corresponde a esta orden.', done,
          ['Ocultar evidencia', 'cierre' + b], ['Probar otra agenda', 'orden']),
      ];
    }),
  ];
}

function branches() {
  const due = [['Puebla · IN-041', 'Cámara fría 01'], ['Vencimiento', '8 dic'], ['Inspección', 'Vencida']];
  const other = [['Querétaro · IN-042', 'Cámara fría 02'], ['Cierre', '9 dic · 14:40 UTC'], ['Inspección', 'En orden']];
  return [
    view('sedes', 1, 'Compara las cámaras frías', 'Hoy es 9 de diciembre. Revisa el vencimiento y el resultado de cada sucursal por separado.',
      [['Puebla', 'Venció el 8 dic'], ['Querétaro', 'En orden'], ['Por atender', '1 inspección']],
      ['Revisar Puebla', 'puebla'], ['Revisar Querétaro', 'queretaro']),
    view('queretaro', 1, 'Querétaro está al día', 'La inspección IN-042 ya tiene un cierre. El registro de Puebla necesita su propia revisión.', other,
      ['Revisar Puebla', 'puebla']),
    view('puebla', 2, 'El sello de la puerta se salió de la guía', 'Como responsable técnico, revisa si la puerta cierra de manera uniforme después del ajuste.', due,
      ['Simular corrección', 'nota1'], ['El problema persiste', 'nota0'], ['Revisar Querétaro', 'queretaro']),
    ...[1, 0].flatMap(ok => {
      const result = ok ? 'En orden' : 'Requiere atención';
      const note = ok ? 'El sello volvió a la guía y la puerta cierra de forma uniforme.' : 'Persiste un hueco junto al sello. La puerta requiere seguimiento.';
      const closed = [...due.slice(0, 2), ['Cierre técnico', '9 dic · 16:25 UTC'], ['Resultado', result], ['Historial', '1 cierre tardío']];
      const retry = ['Repetir cierre', 'repetir' + ok];
      const conflict = ['Intentar cambiar resultado', 'conflicto' + ok];
      const compare = ['Revisar Querétaro', 'otra' + ok];
      const detail = ['Ver acta de Puebla', 'acta' + ok];
      return [
        view('nota' + ok, 3, 'Confirma la nota técnica', note + ' La inspección sigue pendiente hasta tu confirmación.', [...due, ['Propuesta', result]],
          ['Completar inspección', 'cerrada' + ok], ['Volver a la revisión', 'puebla']),
        view('cerrada' + ok, 4, 'Inspección completada fuera de plazo', note + ' Se conserva el vencimiento original.', closed, retry, conflict, compare, detail),
        view('repetir' + ok, 4, 'El cierre ya estaba registrado', 'Se conserva una sola entrada con su hora y su nota. ' + note, closed, conflict, compare, detail),
        view('conflicto' + ok, 4, 'Cambio rechazado', 'El resultado confirmado se conserva. ' + note, closed, compare, retry, detail),
        view('acta' + ok, 4, 'Acta IN-041 · Puebla', note + (ok ? ' Se conserva el retraso del día 8.' : ' La inspección terminó y la incidencia sigue abierta.'),
          closed, ['Volver al cierre', 'cerrada' + ok], compare),
        view('otra' + ok, 4, 'Querétaro conserva su cierre', 'Las dos inspecciones se registran por separado. La de Puebla sigue fuera de plazo.', other,
          ['Volver a Puebla', 'cerrada' + ok]),
      ];
    }),
  ];
}

function training() {
  const course = [['Curso', 'Recepción de mercancía'], ['Revisión', 'R1'], ['Plazo', '30 días']];
  const evidence = (v, status, term) => [['Práctica', '1 dic 2026'], ['V' + v, v === 1 ? 'Andén 03' : 'Andén 04'],
    ['Revisión', status], ['Vigencia', term]];
  const waiting = v => evidence(v, 'Pendiente', 'Sin evaluar');
  return [
    view('grupo', 1, 'Asigna el curso de recepción', 'El grupo Auxiliar de recepción debe demostrar el conteo de mercancía contra la remisión.', course,
      ['Asignar curso al grupo', 'lista']),
    view('lista', 2, 'Registra la práctica del 1 de diciembre', 'La primera lista indica que el conteo se realizó en el andén 03. El instructor puede entregarla para revisión.', course,
      ['Registrar evidencia V1', 'pendiente1']),
    ...[1, 2].flatMap(v => {
      const review = ['Abrir como revisor', 'revisar' + v];
      const history = ['Ver V1', 'historial2'];
      const update = ['Corregir andén y registrar V2', 'pendiente2'];
      return [
        view('pendiente' + v, 3, 'Evidencia V' + v + ' pendiente', v === 1 ? 'La entrega por sí sola no da vigencia. Prueba la separación de funciones.' : 'La corrección al andén 04 requiere otra decisión. V1 conserva el dato anterior.', waiting(v),
          ...(v === 1 ? [['Intentar aprobar como instructor', 'bloqueo'], review] : [review, ['Ver V1', 'original'], ['Intentar aprobar como instructor', 'bloqueov2']])),
        view('revisar' + v, 4, 'Comprueba la evidencia V' + v, 'Como revisor, compara el grupo, la revisión R1 y la fecha de realización con la lista de la práctica.', waiting(v),
          ['Aceptar evidencia V' + v, 'vigente' + v]),
        view('vigente' + v, 5, '31 de diciembre de 2026 · Vigente', 'El último día está incluido. Los 30 días se cuentan desde la práctica registrada.', evidence(v, 'Aceptada', 'Hasta el 31 dic'),
          ['Consultar el 1 de enero', 'vencida' + v], ...(v === 2 ? [history, ['Comparar V1 y V2', 'comparar']] : [update])),
        view('vencida' + v, 6, '1 de enero de 2027 · Vencida', 'Se conserva la aceptación. Hace falta renovar la capacitación. Corregir la lista mantiene la fecha de la práctica.', evidence(v, 'Aceptada', 'Vencida'),
          ...(v === 1 ? [update] : [['Ver V1', 'historial1'], ['Comparar V1 y V2', 'compararenero']]), ['Consultar el 31 de diciembre', 'vigente' + v]),
      ];
    }),
    view('bloqueov2', 3, 'V2 necesita una revisión independiente', 'La aprobación de V1 no se transfiere al archivo corregido. El instructor no puede aprobar V2.', waiting(2),
      ['Abrir como revisor', 'revisar2'], ['Ver V1', 'original']),
    ...[['comparar', 'vigente2', 5], ['compararenero', 'vencida2', 6]].map(([id, back, phase]) =>
      view(id, phase, 'Dos versiones de la misma práctica', 'El revisor aceptó ambas listas. La corrección cambió el andén, pero la vigencia se calcula desde el 1 de diciembre.',
        [['V1', 'Andén 03'], ['V2', 'Andén 04'], ['Práctica', '1 dic 2026'], ['Último día', '31 dic 2026']], ['Volver a V2', back])),
    view('bloqueo', 3, 'El instructor no puede aprobar su entrega', 'La evidencia queda pendiente. Un segundo perfil debe revisar el archivo y tomar la decisión.', waiting(1),
      ['Abrir como revisor', 'revisar1']),
    ...[['original', 'pendiente2', 3], ['historial2', 'vigente2', 5], ['historial1', 'vencida2', 6]].map(([id, back, phase]) =>
      view(id, phase, 'Historial · Evidencia V1', 'La lista original conserva el andén 03. La segunda versión corrige el andén a 04 y tiene una revisión independiente.', evidence(1, 'Aceptada', 'Hasta el 31 dic'),
        ['Volver a V2', back])),
  ];
}

function balances() {
  const file = [['AB-201 · Centro', '500 pts'], ['AB-202 · ZONA-02', '750 pts'], ['AB-202 · Copia', '750 pts']];
  const record = (a, b) => [['Falta en Centro', 1000 - a + ' pts'], ['Falta en Valle', '1000 pts'], ['Falta en Sierra', 1000 - b + ' pts'],
    ['Total confirmado', a + b + ' pts'], ['Por cubrir', 3000 - a - b + ' pts']];
  const partial = record(500, 0);
  const done = record(500, 750);
  const sierra = ['Elegir Sierra', 'sierra'];
  const valle = ['Elegir Valle', 'valle'];
  const resend = ['Reenviar el CSV', 'reenvio'];
  const close = ['Cerrar conciliación', 'cierre'];
  return [
    view('archivo', 1, 'Concilia el archivo de tres sucursales', 'Cada sucursal acordó aportar 1000 puntos para el encuentro. El ejemplo tiene tres filas. Identifica cuáles se pueden aplicar.', file,
      ['Importar ejemplo', 'importado'], ['Inspeccionar CSV', 'entrada']),
    view('entrada', 1, 'Archivo de entrada · Tres filas', 'Compara los identificadores y las referencias. La tercera fila repite el movimiento AB-202. Puedes seleccionar y copiar el ejemplo.', file,
      ['Importar ejemplo', 'importado'], ['Volver al archivo', 'archivo']),
    view('importado', 2, 'Dos movimientos y una copia', 'AB-201 coincide con Centro. AB-202 tiene una referencia compartida y su copia quedó apartada. Falta confirmar los movimientos.', record(0, 0),
      ['Confirmar 500 pts a Centro', 'referencia']),
    view('referencia', 3, 'ZONA-02 corresponde a dos sucursales', 'Valle y Sierra usan la misma referencia. En el comprobante de AB-202 aparece Sierra. Decide a quién asignar los 750 puntos.', partial,
      valle, sierra),
    view('valle', 3, 'El comprobante indica Sierra', 'Revisa de nuevo el respaldo de AB-202. La selección de Valle queda sin confirmar y el saldo permanece igual.', partial, sierra),
    view('sierra', 3, 'Sierra coincide con el comprobante', 'Confirma la asignación para descontar los 750 puntos del saldo de Sierra.', partial,
      ['Confirmar 750 pts a Sierra', 'aplicado'], valle),
    view('aplicado', 4, 'Dos abonos confirmados', 'Se aplicaron AB-201 y AB-202 una sola vez. Prueba a importar el mismo archivo de nuevo.', done, resend, close),
    view('reenvio', 4, 'El archivo ya estaba registrado', 'Los dos abonos conservan su origen y la copia sigue excluida. El total no cambia.', done, close, ['Repetir el reenvío', 'repetido']),
    view('repetido', 4, 'Se mantienen dos abonos', 'El segundo reenvío tampoco altera los saldos por sucursal.', done, close),
    view('cierre', 5, 'Compara el cierre con el reporte', 'Centro recibió 500 puntos, Sierra 750 y Valle sigue sin abonos. Comprueba los saldos restantes por sucursal.', done,
      ['Comprobar el reporte', 'reporte']),
    view('reporte', 6, 'Las tres filas coinciden', 'El saldo de Centro es 500, el de Valle 1000 y el de Sierra 250. Los 1750 puntos pendientes y los 1250 aplicados suman los 3000 acordados.', done,
      ['Ver cierre en CSV', 'csv'], ['Volver al cierre', 'cierre']),
    view('csv', 6, 'Cierre en formato CSV', 'Selecciona el texto de las tres sucursales para copiarlo. Los dos movimientos confirmados aparecen una sola vez.', done,
      ['Volver al reporte', 'reporte']),
  ];
}

function releases() {
  const initial = [['Entrega', 'Módulo de pedidos'], ['R1', 'Pendiente'], ['Lectura externa', 'Privada']];
  const decision = [['R1', 'Cambios solicitados'], ['Motivo', 'Cambio sin autorizar']];
  const accepted = [...decision, ['R2', 'Aceptada']];
  const reject = ['Pedir cambios', 'rechazo'];
  const create = ['Crear revisión 2', 'borrador'];
  const fields = ['Elegir campos', 'campos'];
  return [
    view('entrega', 1, 'Revisa la primera entrega del módulo', 'El acuerdo exige mantener las 12 cajas hasta autorizar el cambio. La revisión R1 aplica 15 de inmediato.', initial,
      ['Probar reenvío del editor', 'reenvio'], reject),
    view('reenvio', 1, 'Solo hay una revisión pendiente', 'El editor presentó la misma entrega dos veces. R1 aún incumple el acuerdo sobre la cantidad.', initial, reject),
    view('rechazo', 2, 'R1 necesita una corrección', 'Queda registrado el motivo. El pedido cambió sin autorización. Comprueba si esta revisión se puede compartir.', decision,
      ['Probar publicación de R1', 'bloqueada'], create),
    view('bloqueada', 2, 'Publicación bloqueada', 'La consulta requiere una revisión aceptada. La primera decisión queda en el historial.', [...decision, ['Resultado', '409 · Sin aceptación']], create),
    view('borrador', 3, 'La corrección conserva las 12 cajas', 'R2 deja el cambio a 15 pendiente hasta que una persona lo autorice. Presenta el borrador al responsable.', [...decision, ['R2', 'Borrador']],
      ['Presentar revisión 2', 'revision']),
    view('revision', 4, 'Comprueba la nueva entrega', 'Al solicitar el cambio siguen vigentes 12 cajas. Tras autorizarlo aparecen 15. La segunda revisión cumple el acuerdo.', [...decision, ['R2', 'Pendiente']],
      ['Aceptar revisión 2', 'aceptada']),
    view('aceptada', 5, 'R2 aceptada y todavía privada', 'Ahora puedes decidir qué verá una persona externa. El historial de decisiones se queda en la vista interna.', accepted,
      fields, ['Ver evidencia de R1', 'anterior'], ['Ver evidencia de R2', 'corregida']),
    view('corregida', 5, 'Historial de R2', 'Operaciones comprobó que la cantidad original se mantiene hasta autorizar el ajuste. La revisión fue aceptada a las 09:18.', accepted,
      ['Volver a R2', 'aceptada']),
    view('anterior', 5, 'Historial de R1', 'La versión original cambió la cantidad inmediatamente. El motivo de la corrección sigue disponible tras aceptar R2.', accepted,
      ['Volver a R2', 'aceptada']),
    view('campos', 5, 'Elige qué incluir con el título', 'El alcance contiene el folio y las cantidades. La lista de cambios describe la corrección. Revisa la vista previa antes de compartir.', accepted,
      ['Solo la lista de cambios', 'vista1'], ['Solo el alcance', 'vista2'], ['Ambos campos', 'vista3'], ['Solo el título', 'vista0']),
    ...[0, 1, 2, 3].flatMap(n => {
      const record = [['Título', 'Módulo de pedidos'], ['Revisión', 'R2 · Aceptada'], ...(n & 2 ? [['Alcance', 'O-104 · 12 a 15 cajas']] : []),
        ...(n & 1 ? [['Cambios', 'Autorización previa']] : [])];
      return [
        view('vista' + n, 5, 'Vista previa de R2', n & 2 ? 'El alcance deja visible el folio O-104 y las dos cantidades. Puedes quitarlo antes de continuar.' : 'Los folios quedan fuera de esta selección. Revisa los campos de la ficha.', record,
          ['Simular publicación', 'lectura' + n],
          [n & 2 ? 'Quitar alcance' : 'Incluir alcance', 'vista' + (n ^ 2)],
          [n & 1 ? 'Quitar lista de cambios' : 'Incluir lista de cambios', 'vista' + (n ^ 1)], fields),
        view('lectura' + n, 6, 'Lectura externa simulada', 'El lector solo ve los campos seleccionados. Puedes retirar esta vista y comprobar qué ocurre en la siguiente consulta.', record,
          ['Ver campos en JSON', 'json' + n], ['Retirar publicación local', 'retirada']),
        view('json' + n, 6, 'Campos visibles de R2', 'Esta vista reproduce la selección de la ficha compartida. Las decisiones internas se conservan por separado.', record,
          ['Ver ficha', 'lectura' + n], ['Retirar publicación local', 'retirada']),
      ];
    }),
    view('retirada', 6, 'La consulta ya no devuelve la entrega', 'Se retiró el acceso simulado. Las dos decisiones siguen disponibles en el historial interno.', [...accepted, ['Consulta', '404 · Sin resultado']],
      ['Volver a la selección', 'campos']),
  ];
}

function packaging() {
  return [
    view('campana', 1, 'Del anuncio al pedido de cinta', 'Un comprador necesita 72 rollos. Sigue la campaña hasta el catálogo y comprueba cómo cambia el pedido según el empaque.',
      [['Campaña', 'Cinta industrial'], ['Necesidad', '72 rollos'], ['Pedidos', '0']], ['Ver catálogo', 'catalogo']),
    view('catalogo', 2, 'Elige una presentación', 'La caja verde trae seis rollos y la turquesa doce. La guía calculará cajas completas para la referencia que elijas.',
      [['NT-06 · Verde', '6 rollos'], ['NT-12 · Turquesa', '12 rollos']], ['Elegir NT-06', 'guia6'], ['Elegir NT-12', 'guia12']),
    ...[6, 12].flatMap(pack => {
      const ref = pack === 6 ? 'NT-06' : 'NT-12';
      const qty = 72 / pack;
      const next = Math.ceil(90 / pack);
      const base = [['Referencia', ref], ['Rollos por caja', String(pack)]];
      const order = (units, rev) => [...base, ['O-104', '1 pedido · R' + rev], ['Cantidad vigente', units + ' cajas'], ['Rollos', String(units * pack)]];
      const request = ['Solicitar ' + next + ' cajas', 'cambio' + pack];
      const resend = ['Reenviar C-104', 'reenvio' + pack];
      const change = ['Cambiar presentación', 'catalogo'];
      const check = ['Reenviar C-104 original', 'validar' + pack];
      const replay = ['Reenviar C-104 original', 'conservar' + pack];
      return [
        view('guia' + pack, 3, 'Calcula con la guía de empaque', 'Para 72 rollos necesitas ' + qty + ' cajas. Si la demanda sube a 90, hacen falta ' + next + ' cajas' + (pack === 12 ? ' y sobran seis rollos.' : ' exactas.'),
          [...base, ['72 rollos', qty + ' cajas'], ['90 rollos', next + ' cajas']], ['Revisar cotización C-104', 'cotizacion' + pack], change),
        view('cotizacion' + pack, 4, 'Confirma la unidad de C-104', 'La cotización conserva ' + qty + ' cajas de ' + pack + ' rollos. Confirma la presentación antes de generar el pedido.',
          [...base, ['C-104', qty + ' cajas'], ['Pedidos', '0']], ['Simular pedido', 'pedido' + pack], change),
        view('pedido' + pack, 5, 'Pedido O-104 generado', 'Reenvía la cotización original o solicita un ajuste para cubrir 90 rollos.', order(qty, 1), resend, request),
        ...[1, 2].map(n => view((n === 1 ? 'reenvio' : 'segundo') + pack, 5, 'C-104 conserva un solo pedido', 'La referencia y la cantidad permanecen iguales. Ahora puedes solicitar el cambio.',
          [...order(qty, 1), ['Reenvíos', String(n)]], request, ...(n === 1 ? [['Reenviar otra vez', 'segundo' + pack]] : []))),
        view('cambio' + pack, 6, 'Cambio pendiente de autorización', 'Las ' + qty + ' cajas originales siguen vigentes. La propuesta sube a ' + next + ' cajas, equivalentes a ' + next * pack + ' rollos.', order(qty, 1),
          ['Autorizar ' + next + ' cajas', 'aprobado' + pack], ['Conservar ' + qty + ' cajas', 'rechazado' + pack]),
        view('rechazado' + pack, 6, 'Se conserva la cantidad original', 'El pedido sigue en su primera revisión. Vuelve a solicitar el ajuste para probar la autorización.', order(qty, 1), request, replay),
        view('conservar' + pack, 6, 'El reenvío conserva la revisión 1', 'C-104 ya tiene un pedido. Tras rechazar el aumento se mantienen las ' + qty + ' cajas originales.', order(qty, 1), request),
        view('aprobado' + pack, 7, 'O-104 se actualiza a la revisión 2', 'Se conserva el folio y la presentación ' + ref + '. El pedido ahora cubre ' + next * pack + ' rollos en ' + next + ' cajas.', order(next, 2),
          check, ['Probar otra presentación', 'catalogo']),
        view('validar' + pack, 7, 'El reenvío conserva la revisión 2', 'La cotización original indicaba ' + qty + ' cajas. Reenviarla mantiene el mismo pedido con las ' + next + ' cajas autorizadas. Se conserva la presentación ' + ref + '.', order(next, 2),
          ['Ver pedido actualizado', 'aprobado' + pack], ['Probar otra presentación', 'catalogo']),
      ];
    }),
  ];
}

export const exercises = [
  {
    problem: 'lotes', slug: 'despensalista', brand: 'DespensaLista', caption: 'Hogar Olivo · Inventario',
    title: 'Consumo por lote y reposición', sheet: 'Inventario · 10 feb 2027',
    description: 'Prueba dos formas de consumir por lote en DespensaLista. Comprueba el saldo, la caducidad y la fecha sugerida para reponer yogures.',
    limit: 'Este ejemplo doméstico mantiene las compras y existencias solo en esta pestaña.',
    question: '¿Qué lote debe salir primero y cuándo conviene reponerlo? Revisemos cómo se confirma cada salida en tu operación.',
    phases: ['Inventario', 'Consumo', 'Reposición', 'Compra'], views: inventory(),
  },
  {
    problem: 'manual', slug: 'citatrama', brand: 'CitaTrama', caption: 'Procedimientos · Dos manuales',
    title: 'Consulta de manuales con citas', sheet: 'Fuente consultada',
    description: 'Consulta dos manuales ficticios con CitaTrama. Compara respuestas, revisa la ficha de origen y decide cuándo escalar una pregunta sin evidencia.',
    limit: 'Las preguntas y citas están preparadas. La decisión corresponde a una persona.',
    question: '¿Qué manual debe consultar tu equipo y qué preguntas requieren revisión humana? Podemos probarlo con una ficha ficticia.',
    phases: ['Pregunta', 'Consulta', 'Verificación'], views: manuals(),
  },
  {
    problem: 'visitas', slug: 'trazavisita', brand: 'TrazaVisita', caption: 'Servicio técnico · Unidad U-04',
    title: 'Agenda y cierre de visitas', sheet: 'Agenda de servicio',
    description: 'Asigna dos órdenes de servicio a una unidad en TrazaVisita. Resuelve un cruce de horarios y confirma la prueba necesaria para cerrar la visita.',
    limit: 'La agenda y la etiqueta de prueba son ejemplos. No se reservan unidades.',
    question: '¿Qué recurso requiere una reserva y qué evidencia permite cerrar una visita en tu equipo de servicio?',
    phases: ['Solicitud', 'Asignación', 'Disponibilidad', 'Agenda', 'Visita', 'Confirmación', 'Cierre'], views: visits(),
  },
  {
    problem: 'sedes', slug: 'sedepulso', brand: 'SedePulso', caption: 'Mantenimiento · Dos sucursales',
    title: 'Inspecciones por sucursal', sheet: 'Control de inspecciones',
    description: 'Compara las inspecciones de dos cámaras frías en SedePulso. Registra una corrección o un problema pendiente y verifica qué conserva el historial.',
    limit: 'Las notas y cierres de inspección se guardan solo durante este ejercicio.',
    question: '¿Qué revisión requiere seguimiento por sucursal y quién debe confirmar su cierre? Usemos un ejemplo sin datos de tus instalaciones.',
    phases: ['Sucursales', 'Inspección', 'Nota técnica', 'Historial'], views: branches(),
  },
  {
    problem: 'curso', slug: 'aulatraza', brand: 'AulaTraza', caption: 'Capacitación · Recepción',
    title: 'Revisión y vigencia de capacitación', sheet: 'Expediente de capacitación',
    description: 'Asigna una práctica en AulaTraza, compara las funciones del instructor y del revisor y comprueba la vigencia al cambiar de año y de versión.',
    limit: 'Los perfiles son simulados. No se generan constancias.',
    question: '¿Qué evidencia presenta el instructor, quién la aprueba y a partir de qué fecha calculan la renovación?',
    phases: ['Grupo', 'Instructor', 'Entrega', 'Revisión', 'Vigencia', 'Historial'], views: training(),
  },
  {
    problem: 'abonos', slug: 'saldoevento', brand: 'SaldoEvento', caption: 'Conciliación · Tres sucursales',
    title: 'Conciliación de abonos', sheet: 'Encuentro · Conciliación',
    description: 'Detecta una copia en SaldoEvento, decide entre dos sucursales con la misma referencia y compara los saldos después de reenviar un archivo.',
    limit: 'Puntos sin valor monetario. El CSV es un ejemplo que puedes copiar. No se realizan cobros.',
    question: '¿Qué referencia identifica cada abono y quién confirma las coincidencias dudosas? Podemos ensayar con movimientos ficticios.',
    phases: ['Archivo', 'Importación', 'Revisión', 'Confirmación', 'Cierre', 'Reporte'], views: balances(),
  },
  {
    problem: 'entrega', slug: 'logs-cambios', brand: 'Logs of Change', caption: 'Software · Módulo de pedidos',
    title: 'Aceptación de entregas de software', sheet: 'Ficha de entrega',
    description: 'Pide una corrección en Logs of Change, acepta una segunda revisión y elige qué campos se mostrarían al compartir una entrega de software.',
    limit: 'La publicación y la consulta externa ocurren solo en esta pantalla.',
    question: '¿Quién acepta cada entrega y qué datos de la revisión se pueden compartir? Revisemos el criterio con un módulo de ejemplo.',
    phases: ['Entrega', 'Decisión', 'Corrección', 'Aceptación', 'Privacidad', 'Consulta'], views: releases(),
  },
  {
    problem: 'empaque', slug: 'suite-web', brand: 'Suite web ZooBeriah', caption: 'Portal B2B · Distribuidora Norte',
    title: 'Del catálogo al pedido por caja', sheet: 'Guía de pedido',
    description: 'Elige entre dos presentaciones de cinta en la Suite web ZooBeriah. Convierte rollos en cajas, prueba el reenvío y autoriza un cambio de cantidad.',
    limit: 'La cotización y el pedido son de práctica. No hay conexión con almacén ni ERP.',
    question: '¿Cómo distingue tu comprador la pieza de la caja y quién autoriza un cambio después de cotizar?',
    phases: ['Campaña', 'Catálogo', 'Guía', 'Cotización', 'Pedido', 'Cambio', 'Autorización'], views: packaging(),
  },
];
