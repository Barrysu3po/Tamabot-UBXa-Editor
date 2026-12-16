load('editor-parameters.js');
function check(condition, message) { if (!condition) throw new Error(message); }
check(PARAMS.length === 180, 'cobertura del catálogo documentado');
check(new Set(PARAMS.map(parameter => parameter.id)).size === PARAMS.length, 'NRPN únicos');
for (const parameter of PARAMS) {
  check(Number.isInteger(parameter.id) && parameter.id >= 0 && parameter.id <= 16383, 'dirección NRPN válida');
  check(Number.isInteger(parameter.min) && Number.isInteger(parameter.max) && parameter.min <= parameter.max, 'rango válido: ' + parameter.name);
  if (parameter.type === 'enum') {
    check(parameter.options.length === parameter.max - parameter.min + 1, 'enum completo: ' + parameter.name);
    check(parameter.options.every(([value], index) => value === parameter.min + index), 'enum secuencial: ' + parameter.name);
  }
}
for (const id of [0,128,257,384,512,640,768,776,777,790,791,1024,1154,1163,1417,1669]) {
  check(PARAMS.some(parameter => parameter.id === id), 'parámetro presente: ' + id);
}
check(PARAMS.filter(({id}) => parameterValidation(id).evidence.includes('restauración en Upper')).length === 46, '46 parámetros de Upper');
check(PARAMS.filter(({id}) => parameterValidation(id).feedback === 'Confirmado').map(({id}) => id).join() === '0,2,3,640,641', 'cinco retornos documentados');
check(PARAMS.filter(({id}) => parameterValidation(id).rangeNote && isMatrixDestination(id)).length === 8, 'aviso para los destinos de los ocho buses');
check(parameterValidation(781).evidence.includes('bus 3') && parameterValidation(781).feedback === 'Pendiente', 'evidencia y retorno se distinguen en el bus 3');
check(PARAMS.filter(({id}) => parameterValidation(id).evidence.includes('en el sonido activo')).length === 48, 'controles adicionales del preset comprobados');
for (const id of [777,779,781,783,785,787,789,791]) {
  check(canApplyLiveParameter(id,33) && !canApplyLiveParameter(id,34) &&
    PARAMS.find(parameter => parameter.id === id).options.some(([value]) => value === 42),
    'límite MIDI con preservación de copias para el destino ' + id);
}
check(canApplyLiveParameter(780,44), 'la fuente del bus conserva su rango');
check(GLOBAL_NRPN_TESTED.size === 41 && [...GLOBAL_NRPN_TESTED].every(id => PARAMS.some(field => field.id === id && field.scope === 'global')),
  'los 41 ajustes comprobados son controles globales');
check(GLOBAL_NRPN_TESTED.has(1157) && GLOBAL_NRPN_TESTED.has(1162) && !GLOBAL_READ_MAP_ONLY.has(1157) &&
  GLOBAL_READ_MAP_ONLY.has(1536) && GLOBAL_READ_MAP_ONLY.has(1664) && parameterValidation(1419).feedback === 'Pendiente',
  'la lectura Globals no confirma el retorno físico ni habilita parámetros con efectos inesperados');
check(PROGRAM_NRPN_TESTED.size === 8 && [...PROGRAM_NRPN_TESTED].every(id => PARAMS.some(field => field.id === id && field.scope === 'program')),
  'los ocho controles comprobados de Current Program tienen alcance de programa');
for (const [id, bits] of PANEL_SWITCH_BITS) {
  const field = PARAMS.find(parameter => parameter.id === id);
  const masks = bits.map(([mask]) => mask);
  check(field?.type === 'bitmask' && masks.every((mask, index) => mask === 2 ** index) &&
    masks.reduce((total, mask) => total | mask, 0) === field.max,
    'pulsadores cubren exactamente los bits del parámetro ' + id);
}
check(PATCH_ATROPHY_NRPN_TESTED.size === 25 && [...PATCH_ATROPHY_NRPN_TESTED].every(id => PARAMS.some(field => field.id === id && field.scope === 'patch+global')),
  'los 25 controles Atrophy conservan su alcance combinado');
print('Pruebas del catálogo NRPN OK (' + PARAMS.length + ' parámetros)');
