load('audition.js');
const sequence = {division:0, gate:50, notes:[[188], [188,64], [], [67]]};
const result = buildAudition(sequence,120,true,0);
const events = result.events.map(({at,bytes})=>[at,...bytes]);
const expected = [
  [0,144,60,72],[500,144,64,72],[750,128,60,0],
  [750,128,64,0],[1500,144,67,72],[1750,128,67,0]
];
if (JSON.stringify(events)!==JSON.stringify(expected)) throw Error(JSON.stringify(events));
const separate = buildAudition(sequence,120,false,3).events;
if (!separate.some(e=>e.at===250 && e.bytes[0]===131 && e.bytes[1]===60)) throw Error('Reataque independiente');
const chord = [72,75,67,70];
const hold = [127,127,127,127];
const chess = {division:0, gate:70, notes:[chord, hold, chord.map(note => note | 128)]};
const chessEvents = buildAudition(chess,120,false,0).events;
if (chessEvents.length !== 16 || chessEvents.some(e=>![0,850,1000,1350].includes(e.at)) ||
    chessEvents.filter(e=>e.at===850 && e.bytes[0]===128).length !== 4) {
  throw Error('Chess+: el segundo paso debe sostener el acorde sin reataque');
}
const extended = buildAudition({...chess,notes:[chord,[],[],[],hold,[65]]},120,false,0).events;
if (extended.length !== 10 || !extended.some(e=>e.at===2350 && e.bytes[0]===128) ||
    extended.some(e=>e.at>0 && e.at<2350)) {
  throw Error('Chess+: la ligadura se extiende por los pasos vacíos que la preceden');
}
const bass = buildAudition({division:2, gate:81, notes:[[176],[],[188]]},120,true,0).events;
if (JSON.stringify(bass.map(({at,bytes})=>[at,...bytes.slice(0,2)])) !==
    JSON.stringify([[0,144,48],[101.25,128,48],[250,144,60],[351.25,128,60]])) {
  throw Error('Bass I: el paso vacío deja un hueco hasta la nota siguiente');
}
const water = {division:1, gate:27, notes:[[0xac,0x4b,0x44,0x38,0x48],hold,[0xac,0xc4,0xcb,0xb8,0xc8]]};
const waterEvents = buildAudition(water,120,false,2).events;
const releases = waterEvents.filter(e=>e.bytes[0]===130 && e.at<500)
  .map(({at,bytes})=>[at,bytes[1]]);
if (waterEvents.length !== 20 || waterEvents.some(e=>e.bytes[0]===146 && e.at===250) ||
    JSON.stringify(releases)!==JSON.stringify([[67.5,44],[317.5,75],[317.5,68],[317.5,56],[317.5,72]])) {
  throw Error('Water Piano: se suelta la nota marcada y se ligan las cuatro restantes');
}
for (const notes of [[hold], [chord,[127,127]], [chord,[127,65]]]) {
  let rejected=false;
  try { buildAudition({...sequence,notes},120,true,0); } catch (_) { rejected=true; }
  if (!rejected) throw Error('Un marcador ambiguo de 127 no debe sonar');
}
print('Pruebas de escucha MIDI OK');
