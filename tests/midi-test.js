load('midi.js');
function equal(actual, expected, message) { if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(message + ': ' + JSON.stringify(actual)); }
let events = [];
let decoder = createNrpnDecoder((channel, parameter, value) => events.push([channel, parameter, value]));
function feed(messages) { messages.forEach(message => decoder(message)); }
feed([[176,99,5],[176,98,0],[176,6,64],[176,38,7]]);
equal(events, [[0,640,8199]], 'cutoff completo');
feed([[177,99,5],[177,98,0],[177,6,1],[176,99,5],[176,98,1],[177,38,2]]);
equal(events[1], [1,640,130], 'canales independientes');
feed([[176,101,0],[176,6,1],[176,38,2]]);
equal(events.length, 2, 'RPN cancela selección NRPN');
feed([[176,99,5],[176,98,0],[176,38,5]]);
equal(events.length, 2, 'valor incompleto ignorado');
equal(encodeNrpn(0,640,8199), [[176,99,5],[176,98,0],[176,6,64],[176,38,7]], 'codificación cutoff');
let threw = false; try { encodeNrpn(0,640,16384); } catch (_) { threw = true; }
equal(threw, true, 'rechaza valor fuera de rango');
print('Pruebas MIDI OK');
