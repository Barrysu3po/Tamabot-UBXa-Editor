load('sysex.js');
load('midi.js');
load('editor-midi.js');
function check(value, label) { if (!value) throw new Error(label); }
function frames(hex) {
  return hex.trim().split(/\s+/).map(value => parseInt(value, 16))
    .reduce((all, value) => {
      if (value === 0xf0) all.push([]);
      all.at(-1).push(value);
      return all;
    }, []);
}
function fixture(fileName = 'Upper Patch') {
  const name = fileName.padEnd(16, ' ');
  const bytes = Array(112).fill(0);
  bytes[54] = 0xd0;
  bytes[55] = 0x67;
  bytes[56] = 0xcc;
  bytes[57] = 0xe4;
  const word = ('T'.charCodeAt(0) << 7) | 'X'.charCodeAt(0);
  bytes[78] = word & 255;
  bytes[79] = word >> 8;
  const header = [...UBXA_D_FILE, 1, 127, ...UBXA_BIN, 108, 0, 0, 0,
    ...Array.from(name, char => char.charCodeAt(0)), 0, 3, 124, 247];
  const body = [0, 127];
  for (let index = 0; index < bytes.length; index += 7) {
    const group = bytes.slice(index, index + 7);
    body.push(group.reduce((mask, value, i) => mask | ((value >> 7) << i), 0));
    body.push(...group.map(value => value & 127));
  }
  return [header, [...UBXA_D_FILE, 2, ...body, body.reduce((a,b) => a ^ b, 0), 247],
    [240,126,0,123,0,247]];
}
const capture = typeof arguments === 'undefined' ? undefined : arguments[0];
const input = capture ? frames(readFile(capture)) : fixture();
const read = createUbxaPatchReader('Upper');
let result;
for (const frame of input) result = read(frame) || result;
check(result.name === (capture ? 'JN60 Piano' : 'TX'), 'nombre del preset');
check(result.byteLength === (capture ? 739 : 108) && result.firmware.join('.') === '0.3.124', 'cabecera');
check(result.values[640] === 6644 && result.values[641] === 14643, 'cutoff y resonancia');
const truncated = createUbxaPatchReader('Upper');
truncated(input[0]);
let incomplete = false;
try { truncated(input.at(-1)); } catch (_) { incomplete = true; }
check(incomplete, 'rechaza un volcado incompleto');
const corrupt = createUbxaPatchReader('Upper');
corrupt(input[0]);
const packet = [...input[1]];
packet[13] ^= 1;
let rejected = false;
try { corrupt(packet); } catch (_) { rejected = true; }
check(rejected, 'rechaza paquete dañado');
check(requestUbxaPatch('Upper').slice(10, 16).join(',') === '3,127,66,73,78,32', 'solicitud de lectura');
const bankA = fixture('PatchX A000');
const bankB = fixture('PatchX B127');
const imported = decodeUbxaSysexFile(Uint8Array.from([...bankA.flat(), ...bankB.flat()]));
check(imported.length === 2 && imported[0].bank === 'A' && imported[0].slot === 1 &&
  imported[1].bank === 'B' && imported[1].slot === 128, 'importa varios presets con sus ubicaciones');
// Names Fix banks contain 128 sequential transfers, each with its own address.
function vxBankPreset(index) {
  const name = "Test's " + String(index).padStart(3, '0');
  const bytes = Array(742).fill(0); // 739 bytes rounded up to a seven-byte group.
  for (let i = 0; i < name.length; i += 2) {
    const pair = (name.charCodeAt(i) << 7) | name.charCodeAt(i + 1);
    bytes[78 + i] = pair & 255;
    bytes[79 + i] = pair >> 8;
  }
  const file = 'PatchX C' + String(index).padStart(3, '0');
  const header = [...UBXA_KEYBOARD_FILE, 1, 127, ...UBXA_BIN, 99, 5, 0, 0,
    ...Array.from(file.padEnd(16), char => char.charCodeAt(0)), 0, 3, 124, 247];
  const packets = [];
  for (let offset = 0; offset < bytes.length; offset += 112) {
    const payload = [];
    for (let i = offset; i < Math.min(offset + 112, bytes.length); i += 7) {
      const group = bytes.slice(i, i + 7);
      payload.push(group.reduce((mask, value, bit) => mask | ((value >> 7) << bit), 0));
      payload.push(...group.map(value => value & 127));
    }
    const body = [packets.length, payload.length - 1, ...payload];
    packets.push([...UBXA_KEYBOARD_FILE, 2, ...body, body.reduce((a,b) => a ^ b, 0), 247]);
  }
  return [header, ...packets, [240,126,0,123,0,247]];
}
const vxBank = Uint8Array.from(Array.from({length:128}, (_, i) => vxBankPreset(i)).flat(2));
const vxPatches = decodeUbxaSysexFile(vxBank);
check(vxBank.length === 127872 && vxPatches.length === 128 && vxPatches.every((preset, i) =>
  preset.bank === 'C' && preset.slot === i + 1 && preset.name === "Test's " + String(i).padStart(3, '0') &&
  preset.dump.every((value, j) => value === vxBank[i * 999 + j])), 'importa el banco VX sin alterar su volcado ni sus nombres');
function duplicateVxExport() {
  const transfers = Array.from({length:128}, (_, i) => vxBankPreset(i));
  const last = transfers.at(-1);
  return [...transfers.slice(0, -1).flatMap(frames => frames.flatMap(frame => [frame, frame])),
    last[0], ...last.slice(1).flatMap(frame => [frame, frame]), last.at(-1), last[0]];
}
const duplicateExport = duplicateVxExport();
const restoredVx = decodeUbxaSysexFile(Uint8Array.from(duplicateExport.flat()));
check(restoredVx.length === 128 && restoredVx.every((preset, i) => preset.slot === i + 1 &&
  preset.name === vxPatches[i].name && preset.dump.length === vxPatches[i].dump.length &&
  preset.dump.every((byte, j) => byte === vxPatches[i].dump[j])), 'restaura los 128 nombres y posiciones del formato duplicado');
const alteredExport = duplicateVxExport();
alteredExport[3] = [...alteredExport[3]];
alteredExport[3][13] ^= 1;
let invalidDuplicates = false;
try { decodeUbxaSysexFile(Uint8Array.from(alteredExport.flat())); } catch (_) { invalidDuplicates = true; }
check(invalidDuplicates, 'rechaza un banco si las tramas duplicadas no coinciden');
const vxFirst = vxBankPreset(0);
const desktopReader = createUbxaPatchReader({bank:'C', slot:1});
check(vxFirst.every(frame => desktopReader(frame) === undefined), 'la lectura MIDI sigue limitada al Desktop');
const mixedModel = vxBankPreset(0);
mixedModel[1][6] = UBXA_D_FILE[6];
let invalidModel = false;
try { decodeUbxaSysexFile(Uint8Array.from(mixedModel.flat())); } catch (_) { invalidModel = true; }
check(invalidModel, 'rechaza una transferencia con cabeceras de modelos mezcladas');
let invalidFile = false;
try { decodeUbxaSysexFile(Uint8Array.from(bankA.flat().slice(0, -1))); } catch (_) { invalidFile = true; }
check(invalidFile, 'rechaza un archivo SysEx incompleto');
const patch = new Uint8Array(739);
patch[2] = 0x40; patch[3] = 0x80; // portamento bend = 8208
patch[62] = 0x00; patch[63] = 0x80; // matrix bus 1 = 8192
patch[94] = 1; patch[95] = 8; patch[96] = 16;
patch[98] = 3; patch[100] = 8; patch[101] = 2; patch[111] = 1; patch[109] = 44; patch[110] = 42; patch[125] = 1; patch[131] = 6;
let extra = decodeUbxaPatch(patch, [0,3,124]).values;
check(extra[1] === 8208 && extra[768] === 8192, 'palabras adicionales');
check(extra[4] === 1 && extra[5] === 8 && extra[6] === 16, 'controles discretos confirmados');
check(extra[261] === 8 && extra[262] === 2 && extra[518] === 1, 'lee los offsets LFO y forma OSC1 comprobados');
check(extra[776] === 0 && extra[1024] === 0, 'lee matriz y arpegiador en los offsets de Names Fix');
check(extra[778] === 0 && extra[780] === 0 && extra[782] === 0, 'cada bus conserva su fuente');
patch[94] = 2; patch[95] = 0; patch[109] = 45; patch[111] = 3; patch[126] = 45; patch[142] = 2;
extra = decodeUbxaPatch(patch, [0,3,124]).values;
check(extra[4] === undefined && extra[5] === undefined && extra[518] === undefined && extra[776] === undefined && extra[1024] === undefined && extra[1030] === undefined, 'omite valores fuera de rango');
check(decodeUbxaPatch(patch, [0,3,125]).values[768] === undefined, 'no aplica mapa nuevo a firmware desconocido');
const desktopFrames = vxBankPreset(2).map(frame => frame.length === 6 ? frame :
  frame.map((byte, i) => i === 6 ? UBXA_D_FILE[6] : byte));
const [original] = decodeUbxaSysexFile(Uint8Array.from(desktopFrames.flat()));
original.bytes[66] = 3; // Two flags outside the 14-bit amount.
const matrix = [[770, 8208], [780, 17], [781, 6]];
const {bytes:edited, changed} = editUbxaPatchCopy(original.bytes, original.firmware, matrix);
check(changed === 3 && edited[130] === 17 && edited[131] === 6 &&
  edited[66] === 67 && edited[67] === 128, 'bus 3: escribe cantidad, fuente y destino sin cambiar bits ajenos');
check(original.bytes.every((byte, i) => edited[i] === byte || [66,67,130,131].includes(i)),
  'la copia modifica solo los campos solicitados');
const [reopened] = decodeUbxaSysexFile(encodeUbxaCopy(original.dump, edited));
check(matrix.every(([id, value]) => reopened.values[id] === value), 'los tres valores sobreviven a exportación y lectura SysEx');
const {bytes:restored} = editUbxaPatchCopy(reopened.bytes, reopened.firmware,
  matrix.map(([id]) => [id, original.values[id]]));
check(restored.every((byte, i) => byte === original.bytes[i]), 'restauración SysEx byte a byte');
check(editUbxaPatchCopy(edited, original.firmware, [[780,45], [781,43], [1165,1]]).changed === 0,
  'ignora valores inválidos y campos globales de una copia local');
check(vxPatches[0].values[780] === undefined, 'no reutiliza el mapa Desktop con cabecera VX');
let scheduled, sent, received = [];
const simulated = createEditorMidi({
  onReceive: (id, value) => received.push([id, value]),
  onSend: () => {}, onError: error => { throw error; },
  schedule: callback => { scheduled = callback; return 1; }, cancel: () => {}
});
simulated.configure(0, {state:'connected', send: bytes => { sent = bytes; }});
for (const [id] of matrix) simulated.queue(id, reopened.values[id]);
scheduled();
check(sent.length === 36 && sent.every((byte, i) => i % 3 !== 0 || byte === 176), 'restauración simulada usa solo CC NRPN');
const expectedMidi = matrix.flatMap(([id, value]) => encodeNrpn(0, id, value).flat());
check(sent.every((byte, i) => byte === expectedMidi[i]), 'IDs y valores correctos para el bus 3');
for (let i = 0; i < sent.length; i += 3) simulated.receive(sent.slice(i, i + 3));
check(JSON.stringify(received) === JSON.stringify(matrix), 'los valores del bus 3 se reciben sin conversión');
function globalsFixture(profile = 0) {
  const name = 'Globals'.padEnd(16);
  const bytes = Array(70).fill(0);
  bytes[1] = 64;
  bytes[4] = 12;
  bytes[6] = 1;
  bytes[15] = 64;
  bytes[16] = 67;
  bytes[28] = 1;
  bytes[29] = 127;
  bytes[30] = 1;
  bytes[33] = 2;
  bytes[34] = 1;
  bytes[43] = 11;
  bytes[44] = 233;
  bytes[46] = 9; // Invalid polarity stays unknown.
  bytes[11] = 4;
  bytes[17] = 2;
  bytes[23] = 249;
  bytes[27] = profile;
  bytes[32] = 4;
  bytes[35] = 2;
  bytes[38] = 5;
  bytes[41] = 1;
  bytes[45] = 8;
  const header = [...UBXA_D_FILE, 1, 127, ...UBXA_BIN, 65, 0, 0, 0,
    ...Array.from(name, char => char.charCodeAt(0)), 0, 3, 124, 247];
  const body = [0,79];
  for (let i=0; i<bytes.length; i+=7) {
    const group = bytes.slice(i,i+7);
    body.push(group.reduce((mask, value, bit) => mask | ((value >> 7) << bit), 0));
    body.push(...group.map(value => value & 127));
  }
  return [header,[...UBXA_D_FILE,2,...body,body.reduce((sum,value) => sum ^ value,0),247],
    [240,126,0,123,0,247]];
}
const globalsFrames = globalsFixture();
const globalReader = createUbxaPatchReader('Globals');
const globalResult = globalsFrames.map(globalReader).at(-1);
const globals = globalResult.globals.values;
check(globalResult.byteLength === 65 && globalResult.globals.atrophy === 4 &&
  globals[1155] === 2 && globals[1161] === 249 && globals[1165] === 0 &&
  globals[1408] === 4 && globals[1411] === 2 && globals[1414] === 5 && globals[1417] === 1 && globals[1421] === 8,
  'conserva los campos globales de Desktop 0.3.124');
check(globals[8] === 64 && globals[136] === 12 && globals[904] === 1 &&
  globals[1154] === 67 && globals[1166] === 64 && globals[1281] === 1 &&
  globals[1282] === 127 && globals[1283] === 1, 'lee teclado, transposición y reloj reales');
check(globals[1409] === 2 && globals[1410] === 1 && globals[1419] === 11 &&
  globals[1420] === 233 && globals[1422] === undefined, 'lee pedales y omite valores fuera de rango');
const invalidTempo = globalResult.bytes.slice();
invalidTempo[16] = 39;
check(decodeUbxaGlobals(invalidTempo, [0,3,124]).values[1154] === undefined, 'omite tempos globales por debajo de 40');
check(globalResult.values === undefined && globalResult.dump.every((value,i) => value === globalsFrames.flat()[i]),
  'la copia global queda separada de NRPN y conserva las tramas originales');
check(requestUbxaPatch('Globals')[10] === 3 &&
  String.fromCharCode(...requestUbxaPatch('Globals').slice(16,-1)) === 'Globals'.padEnd(16), 'solicitud Globals de solo lectura');
const otherVersion = globalsFixture();
otherVersion[0][38]++;
check(otherVersion.map(createUbxaPatchReader('Globals')).at(-1).globals === null, 'el firmware desconocido se conserva sin interpretar');
const badGlobals = globalsFixture();
badGlobals[1][14] ^= 1;
let rejectedGlobals = false;
try { badGlobals.map(createUbxaPatchReader('Globals')); } catch (_) { rejectedGlobals = true; }
check(rejectedGlobals, 'la copia global rechaza un checksum incorrecto');
const first = Uint8Array.from(globalsFrames.flat());
const second = Uint8Array.from(globalsFixture(1).flat());
const zones = Uint8Array.from(globalsFixture(2).flat());
check(decodeUbxaGlobalsFile(zones).globals.values[1165] === 2, 'lee el perfil Zonas');
check(JSON.stringify(compareUbxaGlobalsFiles(second,zones).differences) === '[{"offset":27,"previous":1,"next":2}]',
  'distingue Single y Zonas en el volcado global');
check(compareUbxaGlobalsFiles(first,first).differences.length === 0, 'las copias idénticas no muestran cambios');
check(JSON.stringify(compareUbxaGlobalsFiles(first,second).differences) === '[{"offset":27,"previous":0,"next":1}]',
  'encuentra el byte candidato MPE sin modificar la copia');
for (const invalid of [otherVersion, badGlobals, fixture('Upper Patch'), globalsFrames.slice(0,-1),
  [...globalsFrames,...globalsFrames]]) {
  let rejectedComparison = false;
  try { compareUbxaGlobalsFiles(first, Uint8Array.from(invalid.flat())); } catch (_) { rejectedComparison = true; }
  check(rejectedComparison, 'la comparación exige un solo respaldo íntegro del mismo firmware');
}
const storedAtrophyPatch = original.bytes.slice();
storedAtrophyPatch[151] = 0;
storedAtrophyPatch[688] = 51;
storedAtrophyPatch[149] = 1;
storedAtrophyPatch[150] = 2;
storedAtrophyPatch[152] = 64;
storedAtrophyPatch[153] = 120;
storedAtrophyPatch[98] = 255;
storedAtrophyPatch[99] = 187;
const plainValues = decodeUbxaPatch(storedAtrophyPatch, [0,3,124]).values;
check(plainValues[11] === 255 && plainValues[12] === 187,
  'lee los dos controles de portamento en Upper');
check(plainValues[1031] === 1 && plainValues[1032] === 2 &&
  plainValues[1152] === 64 && plainValues[1153] === 120, 'lee Swing, Repetición y los parámetros del preset');
check(plainValues[521] === undefined && editUbxaPatchCopy(storedAtrophyPatch,[0,3,124],[[521,70]]).changed === 0,
  'no interpreta ni edita el perfil incrustado mientras el sonido use el perfil global');
storedAtrophyPatch[151] = 1;
check(decodeUbxaPatch(storedAtrophyPatch,[0,3,124]).values[521] === 51 &&
  editUbxaPatchCopy(storedAtrophyPatch,[0,3,124],[[521,70]]).bytes[688] === 70,
  'lee y edita el ajuste cuando el sonido usa su propio perfil Atrophy');
check(String.fromCharCode(...requestUbxaPatch({profile:8}).slice(16,-1)).trim()==='AtrophyX 8',
  'se puede leer el octavo perfil');
const rawProfile = extractUbxaAtrophyProfile(original.bytes, original.firmware);
const replacement = rawProfile.map((value, i) => i === 0 || i === 32 ? 90 : value);
const linkedCopy = withUbxaAtrophyProfile(original.bytes, replacement);
check(original.bytes.every((byte,i) => i >= 685 || linkedCopy[i] === byte) &&
  original.bytes[685] !== linkedCopy[685], 'la asociación solo modifica la sección Atrophy de la copia');
const [linkedExport] = decodeUbxaSysexFile(encodeUbxaCopy(original.dump, linkedCopy));
check(linkedExport.sections.atrophyValues[0] === 90 && linkedExport.sections.panning[0] === 90,
  'el perfil y el panorama asociados sobreviven a la exportación SysEx');
check(canAssociateUbxaAtrophy(original) && !canAssociateUbxaAtrophy(vxPatches[0]),
  'la asociación exige el mapa Desktop validado');
function currentProgramFixture(firmware = [0,3,124]) {
  const upper = original.bytes.slice(), lower = original.bytes.slice();
  upper[54] = 4;
  upper[55] = 0;
  lower[54] = 8;
  lower[55] = 0;
  upper[122] = 72;
  upper[123] = 34;
  upper[124] = 40;
  const bytes = [...upper, ...lower, 3, 60, 53, 0, 0, 24, 0, 128, 48, 117, 5, 0, 12, 0];
  const file = 'Current Program'.padEnd(16);
  const frames = [[...UBXA_D_FILE,1,127,...UBXA_BIN,84,11,0,0,
    ...Array.from(file, char => char.charCodeAt(0)),...firmware,247]];
  for (let offset=0; offset<bytes.length; offset+=112) {
    const payload = [];
    for (let i=offset; i<Math.min(offset+112,bytes.length); i+=7) {
      const group = bytes.slice(i,i+7);
      payload.push(group.reduce((mask,value,bit) => mask | ((value >> 7) << bit),0));
      payload.push(...group.map(value => value & 127));
    }
    const body = [frames.length-1,payload.length-1,...payload];
    frames.push([...UBXA_D_FILE,2,...body,body.reduce((sum,value) => sum ^ value,0),247]);
  }
  frames.push([240,126,0,123,0,247]);
  return frames;
}
const currentFrames = currentProgramFixture();
const currentBytes = Uint8Array.from(currentFrames.flat());
const programDump = decodeUbxaCurrentProgramFile(currentBytes);
check(programDump.program.upper.values[640] === 1 && programDump.program.lower.values[640] === 2,
  'lee los dos cutoff de partes distintas desde una sola captura');
check(JSON.stringify(programDump.program.values) === '{"129":53,"130":1536,"131":8192,"132":7500,"133":5,"134":3,"135":3,"1280":60}',
  'lee los controles de interpretación y split desde los 14 bytes finales');
check(programDump.program.upper.values[647] === 34 && programDump.program.upper.values[650] === 72 &&
  programDump.program.upper.values[653] === 40, 'lee los tres rangos del filtro desde Upper');
const invalidProgram = programDump.bytes.slice();
invalidProgram[1479] = 255;
check(decodeUbxaCurrentProgram(invalidProgram,[0,3,124]).values[1280] === undefined, 'omite split fuera de rango');
check(programDump.values === undefined && programDump.dump.every((value,i) => value === currentBytes[i]),
  'el programa conserva el SysEx original y queda separado de los controles NRPN');
check(decodeUbxaCurrentProgramFile(Uint8Array.from(currentProgramFixture([0,3,125]).flat())).program === null,
  'un programa de firmware desconocido se conserva sin interpretar');
const requestProgram = requestUbxaPatch('Current Program');
check(requestProgram[10] === 3 && String.fromCharCode(...requestProgram.slice(16,-1)).trim() === 'Current Program',
  'la petición de programa es una solicitud SysEx de lectura');
let badProgram = false;
currentFrames[2][13] ^= 1;
try { decodeUbxaCurrentProgramFile(Uint8Array.from(currentFrames.flat())); } catch (_) { badProgram = true; }
check(badProgram, 'rechaza un programa con un checksum incorrecto');
// A keyboard transfer uses the documented model byte in both directions.
const keyboardFrames = fileFrames => fileFrames.map(frame => frame[1] === 0x7e ? frame
  : frame.map((byte, index) => index === 6 ? UBXA_KEYBOARD_FILE[6] : byte));
for (const part of ['Upper', 'Lower', 'Globals', 'Current Program', {bank:'D', slot:128}, {profile:8}]) {
  const request = requestUbxaPatch(part, UBXA_KEYBOARD_FILE);
  const desktopRequest = requestUbxaPatch(part);
  check(request[6] === 0x21 && desktopRequest[6] === 0x3a &&
    request.every((byte, index) => index === 6 || byte === desktopRequest[index]),
    'el modelo cambia únicamente el identificador de la solicitud de lectura');
}
const keyboardUpper = keyboardFrames(fixture('Upper Patch'));
const keyboardRead = createUbxaPatchReader('Upper', UBXA_KEYBOARD_FILE);
check(keyboardRead(fixture('Upper Patch')[0]) === undefined, 'ignora el modelo incorrecto');
const keyboardPatch = keyboardUpper.map(keyboardRead).at(-1);
check(keyboardPatch.dump[6] === 0x21 && keyboardPatch.values[640] !== undefined &&
  keyboardPatch.values[11] === undefined, 'lee el mapa común sin aplicar los campos verificados solo en Desktop');
const keyboardGlobals = Uint8Array.from(keyboardFrames(globalsFrames).flat());
const keyboardSettings = decodeUbxaGlobalsFile(keyboardGlobals);
check(keyboardSettings.dump[6] === 0x21 && keyboardSettings.globals.atrophy === 4 &&
  keyboardSettings.globals.values[8] === 64 && keyboardSettings.globals.values[136] === 12 &&
  keyboardSettings.globals.values[1155] === undefined && keyboardSettings.globals.values[1165] === undefined,
  'lee los campos globales comunes del teclado sin aplicar desplazamientos del Desktop');
check(decodeUbxaGlobals(keyboardSettings.bytes.slice(0,64),[0,3,124],false).values[8] === 64 &&
  decodeUbxaGlobals(keyboardSettings.bytes.slice(0,63),[0,3,124],false) === null &&
  decodeUbxaGlobals(keyboardSettings.bytes,[0,3,125],false) === null,
  'lee los dos tamaños admitidos y conserva formatos desconocidos en bruto');
const keyboardProgram = Uint8Array.from(keyboardFrames(currentProgramFixture()).flat());
check(decodeUbxaCurrentProgramFile(keyboardProgram).program === null, 'conserva Current Program del teclado en bruto');
let rejectedModelComparison = false;
try { compareUbxaGlobalsFiles(first, keyboardGlobals); } catch (_) { rejectedModelComparison = true; }
check(rejectedModelComparison, 'evita comparar ajustes globales de modelos distintos');
load('editor-parameters.js');
load('sound-generator.js');
load('atrophy-generator.js');
const upperTemplate = original.dump.slice();
upperTemplate.set(Array.from('Upper Patch'.padEnd(16),char=>char.charCodeAt(0)),20);
const upperExample = decodeUbxaSnapshotFile(upperTemplate,'Upper','Upper fixture');
const baseAtrophy = isolatedAtrophyUpper({...upperExample,bytes:upperExample.bytes.map((value,i)=>i===151?0:value)},
  Array(54).fill(128));
check(baseAtrophy[151] === 1 && baseAtrophy.slice(-54).every(value=>value === 128),'C incrusta una copia del perfil en Upper');
for (const mode of SOUND_GENERATOR_MODES) {
  const values = decodeUbxaPatch(baseAtrophy,upperExample.firmware).values;
  let high = false;
  const entries = createAtrophyVariation(values,mode,()=> (high = !high) ? .8 : .25);
  check(entries.length > 0 && entries.every(([id,value])=>PATCH_ATROPHY_NRPN_TESTED.has(id) && soundGeneratorValue(id,value,'C')),
    'C usa parámetros verificados en los tres modos');
  const bytes = prepareAtrophyGeneratorUpper(upperExample,baseAtrophy,{name:'C',mode,entries});
  const result = decodeUbxaSnapshotFile(Uint8Array.from(atrophyUpperFrames(upperTemplate,bytes).flatMap(frame=>[...frame])),
    'Upper','Upper output fixture');
  check(result.bytes.every((byte,i)=>byte===bytes[i] && (i>=685||byte===baseAtrophy[i])),
    'C conserva los demás datos del búfer');
}
for (const mode of SOUND_GENERATOR_MODES) {
  const entries = createAtrophyPanning(Array(16).fill(128),mode,()=>.5);
  check(entries.length===16 && new Set(entries.map(([id])=>id)).size===16 &&
    entries.every(([id,value])=>soundGeneratorValue(id,value,'C')&&!soundGeneratorValue(id,value,'A')),
    'solo C acepta el panorama de las 16 voces');
  const bytes = prepareAtrophyGeneratorUpper(upperExample,baseAtrophy,{name:'Pan',mode,entries});
  const panning = inspectUbxaAtrophy(bytes,upperExample.firmware).panning;
  check(entries.every(([id,value])=>panning[id-ATROPHY_PAN_FIRST]===value) &&
    bytes.every((value,i)=>value===baseAtrophy[i] || (i>=717 && i<733)), 'el panorama solo cambia los 16 bytes previstos');
  const spread = Math.max(...panning)-Math.min(...panning);
  check(mode==='subtle' ? spread>=35&&spread<=75 : mode==='normal' ? spread>=150&&spread<255 : spread===255,
    'Sutil, Normal y Extremo tienen aperturas estéreo diferentes');
}
for (const invalid of [original.dump,currentBytes,Uint8Array.from(globalsFrames.flat())]) {
  let rejected=false;
  try { atrophyUpperFrames(invalid,baseAtrophy); } catch (_) { rejected=true; }
  check(rejected,'C rechaza destinos de banco, programa o Globals');
}
let rejectedProfile = false;
try {
  const file=upperTemplate.slice();
  file.set(Array.from('AtrophyX 1'.padEnd(16),char=>char.charCodeAt(0)),20);
  atrophyUpperFrames(file,baseAtrophy);
} catch (_) { rejectedProfile=true; }
check(rejectedProfile,'C rechaza un nombre de destino de perfil global');
print('Pruebas SysEx OK');
