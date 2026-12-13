load('sysex.js');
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
check(extra[776] === undefined && extra[1024] === undefined, 'no adivina offsets de campos posteriores');
patch[94] = 2; patch[95] = 0; patch[109] = 45; patch[111] = 2; patch[131] = 0;
extra = decodeUbxaPatch(patch, [0,3,124]).values;
check(extra[4] === undefined && extra[5] === undefined && extra[518] === undefined && extra[776] === undefined && extra[1030] === undefined, 'omite valores fuera de rango');
check(decodeUbxaPatch(patch, [0,3,125]).values[768] === undefined, 'no aplica mapa nuevo a firmware desconocido');
print('Pruebas SysEx OK');
