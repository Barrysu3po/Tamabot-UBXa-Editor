load('midi.js');
load('editor-midi.js');
function check(condition, message) { if (!condition) throw new Error(message); }
const received = [], sent = [], timers = new Map();
let next = 0;
const midi = createEditorMidi({
  onReceive: (id, value) => received.push([id, value]),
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
print('Pruebas del editor MIDI OK');
