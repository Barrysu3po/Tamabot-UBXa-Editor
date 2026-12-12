load('sysex.js');
const bytes = new Uint8Array(739);
bytes.fill(255,155,667);
bytes.set([0xcb,0xb0,0xc3,0xc8],155);
bytes.set([16,4,50,0],667);
bytes.fill(128,717,733);
const sections = inspectUbxaSections(bytes,[0,3,124]);
if (formatUbxaStep(sections.sequence.notes[0]) !== '75* 48* 67* 72*') throw Error('Notas y banderas del primer paso');
const changed = editUbxaSections(bytes, [72,0xb0], 0, 1, 200);
if (changed[155] !== 72 || changed[156] !== 0xb0 || changed[157] !== 255 ||
    changed[718] !== 200 || bytes[155] !== 0xcb || changed[667] !== 16) throw Error('Edición sin alterar el original');
if (parseUbxaStep('75* 48* 67* 72*').join() !== '203,176,195,200') throw Error('Interpretación de notas');
print('Pruebas de secuencia y Atrophy OK');
