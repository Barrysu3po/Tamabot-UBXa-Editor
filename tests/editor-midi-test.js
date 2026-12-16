load('midi.js');
load('editor-parameters.js');
load('editor-midi.js');
function check(condition, message) { if (!condition) throw new Error(message); }
check(encodeUbxaProgramChange(0, 'A', 1).join() === '176,0,0,176,32,0,192,0', 'selecciona A001 por el canal 1');
check(encodeUbxaProgramChange(15, 'D', 128).join() === '191,0,0,191,32,3,207,127', 'selecciona D128 por el canal 16');
let invalidLocation = false;
try { encodeUbxaProgramChange(0, 'D', 129); } catch (error) { invalidLocation = error instanceof RangeError; }
check(invalidLocation, 'rechaza ubicaciones fuera del banco');
const received = [], sent = [], manual = [], timers = new Map();
let next = 0;
const midi = createEditorMidi({
  onReceive: (id, value) => received.push([id, value]),
  onManualControl: (cc, value) => manual.push([cc, value]),
  onSend: () => {},
  onError: error => { throw error; },
  schedule: callback => { timers.set(++next, callback); return next; },
  cancel: id => timers.delete(id)
});
const port = {state:'connected', send: bytes => sent.push(bytes)};
midi.configure(0, port);
const cutoff = [[0xb0,0x63,5],[0xb0,0x62,0],[0xb0,6,0x34],[0xb0,0x26,0x50]];
const resonance = [[0xb0,0x63,5],[0xb0,0x62,1],[0xb0,6,0x21],[0xb0,0x26,0x34]];
cutoff.forEach(midi.receive);
resonance.forEach(midi.receive);
check(JSON.stringify(received) === '[[640,6736],[641,4276]]', 'capturas físicas');
check(sent.length === 0, 'la recepción no genera eco');
[[0xb0,0x63,5],[0xb0,0x62,1],[0xb0,0x26,52],[0xb0,0x06,33]].forEach(midi.receive);
check(JSON.stringify(received) === '[[640,6736],[641,4276],[641,4276]]', 'retorno con byte bajo primero');
check(sent.length === 0, 'el retorno alternativo no genera eco');
[[0xb0,39,12],[0xb0,7,90],[0xb0,8,64],[0xb0,39,12],[0xb0,3,32],[0xb0,35,5],
  [0xb1,8,80],[0xb0,40,6],[0xb0,7,91]].forEach(midi.receive);
check(JSON.stringify(manual) === '[[7,11520],[8,8192],[7,11532],[3,4096],[3,4101],[8,8198],[7,11648]]',
  'lee los tres mandos maestros por separado, con precisión completa y en el canal seleccionado');
check(received.length === 3 && sent.length === 0, 'los mandos maestros no modifican el preset ni generan eco');
midi.queue(641, 500);
midi.queue(641, 14643);
midi.queue(640, 6736);
check(timers.size === 1, 'envío agrupado');
for (const fn of timers.values()) fn();
timers.clear();
check(sent.length === 1 && sent[0].length === 24, 'transmite ambos parámetros');
check(JSON.stringify(sent[0].slice(0,12)) === '[176,99,5,176,98,1,176,6,114,176,38,51]', 'conserva el último valor de resonancia');
midi.queue(640, 1000);
midi.configure(1, port);
check(timers.size === 0, 'cancela el envío anterior al cambiar canal');
cutoff.forEach(midi.receive);
check(received.length === 3, 'filtra el canal anterior');
midi.receive([0xb1,39,31]);
check(manual.length === 7, 'un cambio de canal descarta la referencia anterior del CC');
// Restoring a saved routing must transmit it even after preview populated the panel.
const editorSource = readFile('editor.js');
const validateSource = editorSource.slice(editorSource.indexOf('function validateValues('), editorSource.indexOf('function refreshPatches('));
const changesSource = editorSource.slice(editorSource.indexOf('function applyChanges('), editorSource.indexOf('function replay('));
const restoreSource = editorSource.slice(editorSource.indexOf("$('load').onclick"), editorSource.indexOf("$('export').onclick"));
const checkedRestore = new Function(validateSource + changesSource + `
  const calls = [];
  const soundGeneratorBusy = false;
  const controls = new Map([
    [780, {value:17, min:0, max:44, scope:'patch', type:'enum', options:[[17, 'LFO']]}],
    [781, {value:0, min:0, max:42, scope:'patch', type:'enum', options:[[0, 'Vacío'], [42, 'Destino antiguo']]}],
    [1165, {value:0, min:0, max:2, scope:'global', type:'enum', options:[[2, 'Zonas']]}]
  ]);
  const patches = [{name:'Ruta', values:validateValues({780:17,781:42,1165:2})}];
  const parameterWriteBlocked = control => ['global','patch+global'].includes(control.scope) && !allowGlobal.checked;
  const allowGlobal = {checked:false}, undoStack = [], redoStack = [];
  const button = {};
  const $ = id => id === 'load' ? button : {value:'0'};
  const applyValue = (id, value) => calls.push([id, value]);
  const patchStatus = () => {};
  ${restoreSource}
  button.onclick();
  return calls;
`)();
check(JSON.stringify(checkedRestore) === '[[780,17]]', 'la instantánea restaura el selector compatible y omite destinos fuera del rango de envío y ajustes globales');
const geometryStart = editorSource.indexOf('const ENVELOPE_GEOMETRY');
const geometryEnd = editorSource.indexOf('function buildEnvelopeGraphs', geometryStart);
const coordinates = new Function(editorSource.slice(geometryStart, geometryEnd) + 'return getEnvelopeCoordinates;')();
const minimum = coordinates({attack:0, decay:0, sustain:1, release:0});
check(minimum.attackX===18 && minimum.decayX===18 && minimum.releaseX===236,
  'Attack y Decay mínimos empiezan en Note On; Release mínimo empieza en Note Off');
check(minimum.decayHandleX>minimum.attackX, 'los controles coincidentes se separan sin añadir tiempo a la curva');
const maximum = coordinates({attack:1, decay:1, sustain:0, release:1});
check(maximum.attackX<maximum.decayX && maximum.decayX<236 && maximum.releaseX===302,
  'las duraciones máximas quedan dentro del gráfico');
print('Pruebas del editor MIDI OK');
