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
print('Pruebas del catálogo NRPN OK (' + PARAMS.length + ' parámetros)');
