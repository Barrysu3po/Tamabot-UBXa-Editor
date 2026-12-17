'use strict';

const UBXA_D_FILE = [0xf0, 0, 0x20, 0x32, 0, 1, 0x3a, 0x7f, 0x74, 7];
// The keyboard model identifier is also used in files exported by UB-Xa VX.
const UBXA_KEYBOARD_FILE = UBXA_D_FILE.map((byte, index) => index === 6 ? 0x21 : byte);
const UBXA_BIN = [0x42, 0x49, 0x4e, 0x20];
const PATCH_WORDS = {
  0:0, 2:4, 3:6, 128:8,
  257:12, 258:14, 259:16, 260:18,
  384:20, 385:22, 386:24, 387:26,
  388:28, 389:30, 390:32, 391:34,
  512:46, 513:48, 514:50, 515:52,
  640:54, 641:56, 642:58, 643:60
};

function patchFileName(target) {
  if (target === 'Globals' || target === 'Current Program') return target.padEnd(16);
  if (target === 'Upper' || target === 'Lower') return (target + ' Patch').padEnd(16);
  if (target && Object.hasOwn(target, 'profile')) {
    if (!Number.isInteger(target.profile) || target.profile < 1 || target.profile > 8) throw new Error('Elige un perfil Atrophy de 1 a 8.');
    return ('AtrophyX ' + target.profile).padEnd(16);
  }
  const {bank, slot} = target;
  if (!['A', 'B', 'C', 'D'].includes(bank) || !Number.isInteger(slot) || slot < 1 || slot > 128) {
    throw new Error('Selecciona un banco de A a D y un número de 1 a 128.');
  }
  return ('PatchX ' + bank + String(slot - 1).padStart(3, '0')).padEnd(16);
}

function inspectUbxaSections(bytes, firmware) {
  // Offsets checked against the Desktop's 739-byte 0.3.124 dump.
  if (bytes.length !== 739 || firmware.join('.') !== '0.3.124') return null;
  const [steps, division, gate, sync] = bytes.slice(667, 671);
  const sequence = steps <= 64 && division <= 6 && gate <= 99 && sync <= 1
    ? {steps, division, gate, sync, notes:Array.from({length:steps}, (_, i) =>
      Array.from(bytes.slice(155 + i * 8, 163 + i * 8)).filter(value => value !== 255))}
    : null;
  return {sequence, ...inspectUbxaAtrophy(bytes, firmware)};
}

function requestUbxaPatch(part, filePrefix = UBXA_D_FILE) {
  return [...filePrefix, 3, 0x7f, ...UBXA_BIN,
    ...Array.from(patchFileName(part), char => char.charCodeAt(0)), 0xf7];
}

// Additional layout from Behringer's v1.1 parameter exchange guide.
// Applied only to the 739-byte Desktop 0.3.124 format checked here.
const PATCH_WORDS_03124 = {1:2, 256:10, 392:36, 393:38, 394:40, 395:42, 396:44,
  768:62, 769:64, 770:66, 771:68, 772:70, 773:72, 774:74, 775:76};
// Desktop 0.3.124: raw offsets. Names Fix reads the second packet at offset 112.
const PATCH_BYTES_03124 = {
  4:[94,1], 5:[95,8,1], 6:[96,16,1], 7:[97,15], 11:[98,255], 12:[99,255],
  261:[100,15], 262:[101,7], 263:[102,7], 264:[103,3], 265:[104,7], 266:[105,3],
  397:[106,31], 398:[107,31],
  516:[108,3], 533:[109,63,1], 517:[110,7], 518:[111,2], 535:[112,5],
  519:[113,2], 520:[114,2], 536:[115,5], 525:[116,63,6], 534:[117,63,6],
  526:[118,255], 537:[119,255], 644:[120,3], 664:[121,64], 650:[122,127], 647:[123,127], 653:[124,127], 657:[125,96],
  1024:[142,1], 1025:[143,11], 1026:[144,1], 1027:[145,6],
  1028:[146,99], 1029:[147,1], 1030:[148,6,1],
  1031:[149,10], 1032:[150,10], 1152:[152,127], 1153:[153,240,40]
};
for (let bus = 0; bus < 8; bus++) {
  PATCH_BYTES_03124[776 + 2 * bus] = [126 + 2 * bus, 44];
  PATCH_BYTES_03124[777 + 2 * bus] = [127 + 2 * bus, 42];
}

function hasDesktopPatchLayout(bytes, firmware, desktop = true) {
  return desktop && bytes?.length === 739 && firmware?.join('.') === '0.3.124';
}

function usesPatchAtrophy(bytes, firmware, desktop = true) {
  return hasDesktopPatchLayout(bytes, firmware, desktop) && bytes[151] === 1;
}

// Verified with the active sound using its embedded profile in Advanced mode.
const PATCH_ATROPHY_FIELDS_03124 = {
  267:[686,255], 268:[687,3], 521:[688,255], 522:[689,255,127],
  523:[690,255], 524:[691,255,127], 527:[692,255], 528:[693,63],
  529:[694,31], 530:[695,63], 531:[696,63], 532:[697,127],
  645:[698,255], 646:[699,255], 648:[700,48], 649:[701,48],
  665:[702,31], 666:[703,31], 652:[704,31], 654:[705,63],
  655:[706,63], 656:[707,63], 658:[708,63], 659:[709,63], 660:[710,127]
};

function decodeUbxaPatch(bytes, firmware = [], desktop = true) {
  if (bytes.length < 108) throw new Error('El volcado no contiene un preset completo.');
  const word = offset => bytes[offset] | (bytes[offset + 1] << 8);
  const values = Object.fromEntries(Object.entries(PATCH_WORDS).map(([id, offset]) => [id, word(offset) >>> 2]));
  if (hasDesktopPatchLayout(bytes, firmware, desktop)) {
    for (const [id, offset] of Object.entries(PATCH_WORDS_03124)) values[id] = word(offset) >>> 2;
    const fields = usesPatchAtrophy(bytes, firmware, desktop)
      ? {...PATCH_BYTES_03124, ...PATCH_ATROPHY_FIELDS_03124} : PATCH_BYTES_03124;
    for (const [id, [offset, max, min = 0]] of Object.entries(fields)) {
      if (bytes[offset] >= min && bytes[offset] <= max) values[id] = bytes[offset];
    }
  }
  let name = '';
  for (let offset = 78; offset < 94; offset += 2) {
    const pair = word(offset);
    name += String.fromCharCode((pair >> 7) & 127, pair & 127);
  }
  return {name:name.replace(/[^\x20-\x7e]/g, '').trim(), values};
}

// Copy only mapped fields. Preserve the two bits that are not part of an NRPN word.
function editUbxaPatchCopy(bytes, firmware, entries) {
  if (!hasDesktopPatchLayout(bytes, firmware)) throw new Error('Formato de preset no compatible.');
  const copy = bytes.slice();
  const fields = usesPatchAtrophy(bytes, firmware)
    ? {...PATCH_BYTES_03124, ...PATCH_ATROPHY_FIELDS_03124} : PATCH_BYTES_03124;
  let changed = 0;
  for (const [id, value] of entries) {
    if (!Number.isInteger(value)) continue;
    if (Object.hasOwn(fields, id)) {
      const [offset, max, min = 0] = fields[id];
      if (value < min || value > max || copy[offset] === value) continue;
      copy[offset] = value;
    } else {
      const offset = PATCH_WORDS_03124[id] ?? PATCH_WORDS[id];
      if (!Number.isInteger(offset) || value < 0 || value > 16383) continue;
      const previous = copy[offset] | (copy[offset + 1] << 8);
      if ((previous >>> 2) === value) continue;
      const word = (value << 2) | (previous & 3);
      copy[offset] = word & 255;
      copy[offset + 1] = word >>> 8;
    }
    changed++;
  }
  return {bytes:copy, changed};
}

// Desktop 0.3.124 offsets, including settings the panel exposes for reading only.
const GLOBAL_FIELDS_03124 = {
  8:[1,127], 9:[2,2], 10:[3,2], 136:[4,96], 137:[5,96], 904:[6,1],
  911:[13,7], 912:[14,1], 1166:[15,127], 1154:[16,240,40], 1155:[17,2], 1156:[18,31], 1157:[19,17], 1158:[20,17],
  1159:[21,16], 1160:[22,16], 1161:[23,255], 1162:[24,255], 1163:[25,15], 1164:[26,15], 1165:[27,2],
  1281:[28,2], 1282:[29,127], 1283:[30,1], 1284:[31,2],
  1408:[32,6], 1409:[33,2], 1410:[34,1], 1411:[35,6], 1412:[36,2], 1413:[37,1],
  1414:[38,6], 1415:[39,2], 1416:[40,1], 1417:[41,8], 1418:[42,2],
  1419:[43,255], 1420:[44,255], 1421:[45,8], 1422:[46,2], 1423:[47,255], 1424:[48,255],
  1536:[49,15], 1664:[50,255], 1665:[51,255],
  1666:[52,255], 1667:[53,255], 1668:[54,255], 1669:[55,255]
};

// Shared, documented fields before the version-dependent Transpose slot.
const KEYBOARD_GLOBAL_FIELDS = {
  8:[1,127], 9:[2,2], 10:[3,2], 136:[4,96], 137:[5,96], 904:[6,1], 911:[13,7], 912:[14,1]
};

function ubxaGlobalFields(byteLength, firmware, desktop) {
  if (firmware.join('.') !== '0.3.124') return null;
  if (desktop) return byteLength === 65 ? GLOBAL_FIELDS_03124 : null;
  return byteLength === 64 || byteLength === 65 ? KEYBOARD_GLOBAL_FIELDS : null;
}

function decodeUbxaGlobals(bytes, firmware, desktop = true) {
  const fields = ubxaGlobalFields(bytes.length, firmware, desktop);
  if (!fields) return null;
  const settings = {values:{}};
  if (bytes[11] <= 7) settings.atrophy = bytes[11];
  for (const [id, [offset, max, min = 0]] of Object.entries(fields)) {
    if (bytes[offset] >= min && bytes[offset] <= max) settings.values[id] = bytes[offset];
  }
  return settings;
}

// Program bytes verified by isolated NRPN changes on the Desktop (0.3.124).
const PROGRAM_FIELDS_03124 = {
  135:[1478,15], 1280:[1479,127], 129:[1480,63,0], 130:[1482,16383,2],
  131:[1484,16383,2], 132:[1486,16383,2], 133:[1488,7,0], 134:[1490,16383,2]
};

function decodeUbxaCurrentProgram(bytes, firmware) {
  // Desktop 0.3.124: two complete patches followed by 14 program bytes.
  if (bytes.length !== 1492 || firmware.join('.') !== '0.3.124') return null;
  const upper = bytes.slice(0, 739);
  const lower = bytes.slice(739, 1478);
  const values = {};
  for (const [id, [offset, max, shift]] of Object.entries(PROGRAM_FIELDS_03124)) {
    const value = shift === undefined ? bytes[offset] : (bytes[offset] | (bytes[offset + 1] << 8)) >>> shift;
    if (value <= max) values[id] = value;
  }
  return {
    upper: decodeUbxaPatch(upper, firmware),
    lower: decodeUbxaPatch(lower, firmware),
    values
  };
}

function createUbxaPatchReader(part, filePrefix = UBXA_D_FILE) {
  const expectedName = patchFileName(part);
  const globals = part === 'Globals';
  const program = part === 'Current Program';
  const profile = typeof part === 'object' && Object.hasOwn(part, 'profile');
  const desktop = filePrefix === UBXA_D_FILE;
  let length;
  let previous;
  let next = 0;
  let firmware = [];
  const data = [];
  const frames = [];
  return function receive(message) {
    const eof = message.length === 6 && message[0] === 0xf0 &&
      message[1] === 0x7e && message[3] === 0x7b && message[5] === 0xf7;
    if (eof) {
      if (length === undefined) return;
      if (data.length !== length) throw new Error('Volcado SysEx incompleto.');
      frames.push(...message);
      const result = {firmware, byteLength:length, bytes:new Uint8Array(data), dump:new Uint8Array(frames)};
      if (globals) return {...result, globals:decodeUbxaGlobals(data, firmware, desktop)};
      if (program) return {...result, program:desktop ? decodeUbxaCurrentProgram(data, firmware) : null};
      const sections = profile ? inspectUbxaAtrophy(data, firmware) : inspectUbxaSections(data, firmware);
      const fields = profile ? {name:sections?.atrophyName} : decodeUbxaPatch(data, firmware, desktop);
      return {...result, ...fields, sections};
    }
    if (message.length === 6 && message[0] === 0xf0 && message[1] === 0x7e &&
        message[3] === 0x7e && message[5] === 0xf7) {
      throw new Error('El sintetizador rechazó la solicitud de lectura.');
    }
    if (!filePrefix.every((byte, index) => byte === message[index])) return;
    if (message.at(-1) !== 0xf7 || message.slice(1, -1).some(value => value > 127)) {
      throw new Error('Trama SysEx no válida.');
    }
    if (message[10] === 1) {
      const file = String.fromCharCode(...message.slice(20, 36));
      if (file !== expectedName) return;
      if (length !== undefined && data.length) throw new Error('Se interrumpió el volcado SysEx.');
      if (![37,40].includes(message.length) || !UBXA_BIN.every((value, i) => value === message[12 + i])) {
        throw new Error('Cabecera SysEx no compatible.');
      }
      length = message.slice(16, 20).reduce((size, value, i) => size + value * 128 ** i, 0);
      if (globals ? length !== 65 : profile ? length !== 54 : length < 108 || length > 16384) throw new Error('Tamaño de preset no compatible.');
      firmware = Array.from(message.slice(36, -1));
      if (!frames.length) frames.push(...message);
      return;
    }
    if (message[10] !== 2 || length === undefined) return;
    const packet = message[11];
    const payload = message.slice(13, -2);
    const checksum = message.slice(11, -2).reduce((sum, value) => sum ^ value, 0);
    if (payload.length < 2 || payload.length !== message[12] + 1 ||
        payload.length % 8 === 1 || checksum !== message.at(-2)) {
      throw new Error('Paquete SysEx dañado.');
    }
    if (previous && packet === ((next - 1) & 127) &&
        previous.length === message.length && previous.every((byte, i) => byte === message[i])) return;
    if (data.length === length || packet !== (next & 127)) throw new Error('Paquete SysEx fuera de orden.');
    for (let i = 0; i < payload.length; i += 8) {
      for (let j = 0; j < Math.min(7, payload.length - i - 1); j++) {
        data.push(payload[i + j + 1] | (((payload[i] >> j) & 1) << 7));
      }
    }
    if (data.length > length) {
      // The Desktop pads the last group to seven bytes with zeros.
      const paddedLength = Math.ceil(length / 7) * 7;
      if (data.length !== paddedLength || data.slice(length).some(Boolean)) {
        throw new Error('El volcado supera el tamaño anunciado.');
      }
      data.length = length;
    }
    frames.push(...message);
    previous = Array.from(message);
    next++;
  };
}

function unwrapDuplicatedVxBank(frames) {
  // Observed Ctrlr export: 128 presets of nine frames, with matching pairs.
  // The final header's second copy is moved after an extra end marker.
  const framesPerPreset = 9;
  const bankFrameCount = 128 * framesPerPreset * 2;
  if (frames.length !== bankFrameCount + 1) return null;
  const lastStart = bankFrameCount - framesPerPreset * 2;
  const footer = frames.slice(-3);
  const same = (left, right) => left.length === right.length && left.every((byte, i) => byte === right[i]);
  if (!same(footer[0], footer[1]) || !same(footer[2], frames[lastStart])) return null;

  const normalized = [];
  for (let i = 0; i < frames.length - 2;) {
    const frame = frames[i];
    normalized.push(frame);
    if (i === lastStart) {
      i++;
    } else {
      if (!same(frame, frames[i + 1])) return null;
      i += 2;
    }
  }
  return normalized;
}

function splitUbxaSysexFrames(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const fileFrames = [];
  for (let offset = 0; offset < bytes.length;) {
    if (bytes[offset] !== 0xf0) throw new Error('El archivo contiene datos fuera de tramas SysEx.');
    let end = offset + 1;
    while (end < bytes.length && bytes[end] !== 0xf7) end++;
    if (end === bytes.length) throw new Error('El archivo termina con una trama SysEx incompleta.');
    fileFrames.push(bytes.slice(offset, end + 1));
    offset = end + 1;
  }
  return fileFrames;
}


function decodeUbxaSnapshotFile(input, type, invalidMessage) {
  const frames = splitUbxaSysexFrames(input);
  const last = frames.at(-1);
  const prefix = [UBXA_D_FILE, UBXA_KEYBOARD_FILE].find(header => header.every((byte, offset) => frames[0]?.[offset] === byte));
  if (!prefix || frames.length < 3 || frames[0][10] !== 1 ||
      !frames.slice(0, -1).every((frame, i) =>
        prefix.every((byte, offset) => frame[offset] === byte) && frame[10] === (i === 0 ? 1 : 2)) ||
      last.length !== 6 || last[1] !== 0x7e || last[3] !== 0x7b) {
    throw new Error(invalidMessage);
  }
  const receive = createUbxaPatchReader(type, prefix);
  let result;
  for (const frame of frames) result = receive(frame);
  if (!result) throw new Error(invalidMessage);
  return result;
}

function decodeUbxaGlobalsFile(input) {
  return decodeUbxaSnapshotFile(input, 'Globals', 'Selecciona un volcado Globals completo del UB-Xa D.');
}

function decodeUbxaCurrentProgramFile(input) {
  return decodeUbxaSnapshotFile(input, 'Current Program', 'Selecciona un volcado Current Program completo del UB-Xa D.');
}

function compareUbxaGlobalsFiles(before, after) {
  const baseline = decodeUbxaGlobalsFile(before);
  const current = decodeUbxaGlobalsFile(after);
  if (baseline.dump[6] !== current.dump[6]) throw new Error('Las dos copias deben pertenecer al mismo modelo.');
  if (baseline.firmware.join('.') !== current.firmware.join('.')) {
    throw new Error('Las dos copias deben tener el mismo firmware.');
  }
  if (baseline.byteLength !== current.byteLength) throw new Error('Las dos copias deben tener la misma longitud.');
  const differences = [];
  for (const [offset, previous] of baseline.bytes.entries()) {
    const next = current.bytes[offset];
    if (previous !== next) differences.push({offset, previous, next});
  }
  return {firmware:baseline.firmware, byteLength:baseline.byteLength, model:baseline.dump[6], differences};
}

function decodeUbxaSysexFile(input) {
  const fileFrames = splitUbxaSysexFrames(input);
  if (!fileFrames.length) throw new Error('El archivo no contiene sonidos SysEx.');
  const unwrappedBank = unwrapDuplicatedVxBank(fileFrames);
  const frames = unwrappedBank ?? fileFrames;

  const patches = [];
  let reader;
  let target;
  let result;
  let transferPrefix;
  for (const frame of frames) {
    const eof = frame.length === 6 && frame[0] === 0xf0 && frame[1] === 0x7e && frame[3] === 0x7b && frame[5] === 0xf7;
    const filePrefix = eof ? undefined : [UBXA_D_FILE, UBXA_KEYBOARD_FILE]
      .find(prefix => prefix.every((byte, index) => byte === frame[index]));
    if (!eof && !filePrefix) {
      throw new Error('El archivo incluye un mensaje que no pertenece a un volcado UB-Xa.');
    }
    if (!eof && frame[10] !== 1 && frame[10] !== 2) throw new Error('El archivo incluye un tipo de mensaje SysEx no compatible.');
    if (frame[10] === 1) {
      if (reader && !result) throw new Error('Un preset del archivo está incompleto.');
      if (result) {
        patches.push({...result, ...target});
        result = undefined;
      }
      const file = String.fromCharCode(...frame.slice(20, 36));
      const match = /^PatchX ([A-D])(\d{3})\s*$/.exec(file);
      if (!match) throw new Error('El archivo no contiene un preset de banco A–D.');
      target = {bank:match[1], slot:Number(match[2]) + 1};
      transferPrefix = filePrefix;
      reader = createUbxaPatchReader(target, transferPrefix);
    } else if (!reader || result) {
      throw new Error('Falta la cabecera de un preset SysEx.');
    } else if (!eof && filePrefix !== transferPrefix) {
      throw new Error('Los paquetes de un preset no coinciden con el modelo de su cabecera.');
    }
    const decoded = reader(frame);
    if (decoded) result = decoded;
  }
  if (reader && !result) throw new Error('El último preset del archivo está incompleto.');
  if (result) patches.push({...result, ...target});
  if (!patches.length || patches.some(patch => !patch.bytes || !patch.dump)) {
    throw new Error('El archivo no contiene ningún preset completo.');
  }
  if (unwrappedBank && (patches.length !== 128 ||
      patches.some((patch, i) => patch.bank !== patches[0].bank || patch.slot !== i + 1))) {
    throw new Error('El banco duplicado no contiene las 128 posiciones consecutivas.');
  }
  return patches;
}

function formatUbxaStep(notes) {
  return notes.map(value => String(value & 127) + (value & 128 ? '*' : '')).join(' ');
}

function parseUbxaStep(text) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length > 8) throw new Error('Cada paso admite hasta ocho notas.');
  return tokens.map(token => {
    if (!/^\d{1,3}\*?$/.test(token)) throw new Error('Escribe números MIDI separados por espacios.');
    const flag = token.endsWith('*');
    const note = Number(flag ? token.slice(0, -1) : token);
    if (note > 127 || (flag && note === 127)) throw new Error('Nota MIDI fuera del rango del paso.');
    return note + (flag ? 128 : 0);
  });
}

function editUbxaSections(bytes, notes, step, voice, pan) {
  if (bytes.length !== 739 && (bytes.length !== 54 || notes !== null)) throw new Error('Formato de preset no compatible.');
  const copy = bytes.slice();
  if (notes !== null) {
    if (!Number.isInteger(step) || step < 0 || step >= copy[667] || step >= 64 ||
        notes.length > 8 || notes.some(value => !Number.isInteger(value) || value < 0 || value > 254)) {
      throw new Error('Paso no válido.');
    }
    const offset = 155 + step * 8;
    copy.fill(255, offset, offset + 8);
    copy.set(notes, offset);
  }
  if (pan !== null) {
    if (!Number.isInteger(voice) || voice < 0 || voice > 15 || !Number.isInteger(pan) || pan < 0 || pan > 255) {
      throw new Error('Panorama fuera de rango.');
    }
    copy[copy.length - 22 + voice] = pan;
  }
  return copy;
}

function encodeUbxaCopy(dump, bytes) {
  const result = [];
  let start = 0;
  let offset = 0;
  for (let end = 0; end < dump.length; end++) {
    if (dump[end] !== 247) continue;
    const frame = Array.from(dump.slice(start, end + 1));
    start = end + 1;
    if (frame[8] === 116 && frame[9] === 7 && frame[10] === 2) {
      let i = 13;
      while (i < frame.length - 2) {
        const count = Math.min(7, frame.length - i - 3);
        let mask = 0;
        for (let j = 0; j < count; j++) {
          const value = bytes[offset++] ?? 0;
          mask |= (value >> 7) << j;
          frame[i + j + 1] = value & 127;
        }
        frame[i] = mask;
        i += count + 1;
      }
      frame[frame.length - 2] = frame.slice(11, -2).reduce((a, b) => a ^ b, 0);
    }
    result.push(...frame);
  }
  if (offset < bytes.length) throw new Error('La copia SysEx está incompleta.');
  return new Uint8Array(result);
}

// Desktop 0.3.124: cross-checked against physical dumps and the UB-Xa VX
// field mapping, which omits several positions listed in the exchange guide.
const ATROPHY_FIELDS = [
  ['Velocidad máxima del LFO de interpretación',0,255],
  ['Velocidad máxima del LFO de modulación',0,255],
  ['Inversión de onda y modulación del filtro (máscara)',0,3],
  ['Oscilador 1 · ancho de pulso mínimo',0,255,
    'Con solo el oscilador 1 en onda de pulso y el mando cerca del mínimo, 120 reforzó el segundo armónico respecto a 8.'],
  ['Oscilador 1 · ancho de pulso máximo',127,255,
    'Con solo el oscilador 1 en onda de pulso y el mando cerca del máximo, 240 redujo el nivel de salida frente a 160.'],
  ['Oscilador 2 · ancho de pulso mínimo',0,255,
    'Con el oscilador 2 en onda de pulso y el mando a un valor bajo, al subir este ajuste aumentó el segundo armónico respecto al fundamental.'],
  ['Oscilador 2 · ancho de pulso máximo',127,255,
    'Con el oscilador 2 en onda de pulso y el mando a un valor alto, 255 redujo el nivel de salida respecto a 127.'],
  ['Desplazamiento de modulación de pulso',0,255,
    'Con la modulación de ancho de pulso activa, el valor alto cambió la proporción de armónicos.'],
  ['Deriva de osciladores',0,63,
    'A 63, la afinación varió más entre disparos de la misma nota que a 0.'],
  ['Error de seguimiento de osciladores',0,31],
  ['Velocidad de deriva de osciladores',0,63,
    'Con la cantidad de deriva alta, la afinación varió más durante una nota sostenida a 63 que a 0.'],
  ['Variación de seguimiento de osciladores',0,63],
  ['Nota de referencia de osciladores',0,127],
  ['Ajuste de resonancia · 2 polos',0,255,
    'Con ruido como entrada y resonancia alta, 255 elevó el nivel y concentró más energía en graves que 0.'],
  ['Ajuste de resonancia · 4 polos',0,255,
    'Con ruido como entrada y resonancia alta, 235 acentuó mucho más la banda resonante que 24.'],
  ['Frecuencia mínima · 2 polos',0,48,
    'Con el filtro de 2 polos y el cutoff al mínimo, 48 dejó pasar más señal que 0.'],
  ['Frecuencia mínima · 4 polos',0,48,
    'Con el filtro de 4 polos y el cutoff al mínimo, 48 dejó pasar más señal que 0.'],
  ['Filtro · linealidad de ataque',0,31,
    'Con la envolvente de filtro activa, 31 produjo un ataque inicial más suave que 0.'],
  ['Filtro · linealidad de caída',0,31,
    'Con la envolvente de filtro activa, 31 mantuvo más señal al final de la caída que 0.'],
  ['Filtro · variación de envolvente',0,31,
    'Con una envolvente de filtro activa, a 31 varió más entre notas cuánto se apagaba el brillo durante la caída.'],
  ['Filtro · deriva',0,63],
  ['Filtro · velocidad de deriva',0,63],
  ['Filtro · desplazamiento de seguimiento',0,63,
    'Con seguimiento de teclado activo, 63 atenuó mucho más la nota aguda de prueba que 0.'],
  ['Filtro · error de voltios por octava',0,63,
    'Con seguimiento de teclado activo, a 63 el ruido filtrado fue más brillante que a 0 al disparar una nota grave.'],
  ['Filtro · deriva de voltios por octava',0,63],
  ['Filtro · nota de referencia',0,127,
    'Con seguimiento activo, subir la referencia oscureció la nota grave de prueba y dio más brillo a la aguda.'],
  ['VCA · sesgo con filtro de 2 polos',0,255,
    'Con el filtro de 2 polos activo, 255 dio mucho más nivel de salida que 48.'],
  ['VCA · sesgo en unísono',0,255,
    'Con el unísono activo, 255 produjo más nivel de salida que 64.'],
  ['VCA · sesgo principal',0,255,
    'En la nota de prueba, 64 dejó la salida cerca del ruido de fondo y 255 recuperó el nivel sostenido.'],
  ['VCA · linealidad de ataque',0,31,
    'Con la envolvente del VCA activa, 31 produjo un ataque inicial más suave que 0.'],
  ['VCA · linealidad de caída',0,31,
    'Con la envolvente del VCA activa, 31 mantuvo más nivel al final de la caída que 0.'],
  ['VCA · variación de envolvente',0,31,
    'En dos series de 16 notas repetidas, 31 elevó la variación de nivel y el RMS mediano frente a 0; al volver a 0, ambas medidas regresaron cerca de sus controles.']
];

function inspectUbxaAtrophy(bytes, firmware) {
  if (![54,739].includes(bytes.length) || firmware.join('.') !== '0.3.124') return null;
  const base = bytes.length - 54;
  const atrophyName = String.fromCharCode(...bytes.slice(base + 48)).trim();
  return {
    atrophyName:/^[ -~]*$/.test(atrophyName) ? atrophyName : '',
    atrophyValues:Array.from(bytes.slice(base, base + ATROPHY_FIELDS.length)),
    panning:Array.from(bytes.slice(base + 32, base + 48))
  };
}

function isUbxaAtrophyProfile(profile) {
  return Array.isArray(profile) && profile.length === 54 &&
    profile.every(value => Number.isInteger(value) && value >= 0 && value <= 255);
}

function extractUbxaAtrophyProfile(bytes, firmware) {
  if (!bytes || !inspectUbxaAtrophy(bytes, firmware)) return null;
  return Array.from(bytes.slice(-54));
}

function canAssociateUbxaAtrophy(patch) {
  return hasDesktopPatchLayout(patch?.bytes, patch?.firmware, patch?.dump?.[6] === UBXA_D_FILE[6]);
}

function withUbxaAtrophyProfile(bytes, profile) {
  if (bytes.length !== 739 || !isUbxaAtrophyProfile(profile)) throw new Error('Perfil Atrophy asociado no válido.');
  const copy = bytes.slice();
  copy.set(profile, copy.length - profile.length);
  return copy;
}

function editUbxaAtrophy(bytes, firmware, field, value) {
  const definition = ATROPHY_FIELDS[field];
  const sections = inspectUbxaAtrophy(bytes, firmware);
  if (!definition || !sections || !Number.isInteger(value) || value < definition[1] || value > definition[2]) {
    throw new Error('Valor de Atrophy fuera de rango.');
  }
  const copy = bytes.slice();
  copy[copy.length - 54 + field] = value;
  return copy;
}
