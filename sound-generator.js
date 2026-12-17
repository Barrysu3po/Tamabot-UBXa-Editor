'use strict';

const SOUND_GENERATOR_MODES = ['subtle', 'normal', 'extreme'];
const SOUND_GENERATOR_RULES = new Map([
  [0, [0, 3400]], [2, [7800, 8584]], [3, [0, 2300]],
  [257, [300, 13700]], [258, [0, 16383]], [259, [0, 6900]], [260, [0, 5100]],
  [262, [0, 7]], [384, [0, 12500]], [385, [120, 14200]], [386, [1800, 16000]], [387, [0, 13000]],
  [388, [0, 10800]], [389, [150, 14300]], [390, [2500, 16000]], [391, [0, 11000]],
  [512, [2200, 14100]], [514, [2200, 14100]], [518, [0, 2]], [520, [0, 2]],
  [640, [1900, 15500]], [641, [0, 11500]], [642, [0, 15000]], [643, [0, 3800]]
]);
const SOUND_GENERATOR_MATRIX_SOURCES = new Set([0, 1, 2, 10, 13, 14, 15, 16, 17, 18, 19, 28, 29, 39, 40, 41]);
const SOUND_GENERATOR_MATRIX_DESTINATIONS = new Set([0, 4, 5, 6, 8, 16, 17, 19, 20, 21, 22, 23, 30, 31, 33]);

const EXTENDED_GENERATOR_RULES = new Map([
  [263, [0,7]], [264, [0,3]], [266, [0,3]],
  [392, [0,10240]], [393, [0,7900]], [394, [0,10240]], [395, [0,7900]], [396, [0,10500]],
  [533, [8,48]], [647, [8,104]], [657, [0,48]],
  [1025, [0,11]], [1027, [0,6]], [1028, [16,95]], [1029, [0,1]],
  [1030, [1,5]], [1031, [0,10]], [1032, [0,10]]
]);

function soundGeneratorParameter(id, kind = 'A') {
  if (kind === 'C') return ATROPHY_GENERATOR_RULES.has(id) || ATROPHY_PAN_RULES.has(id);
  if (kind === 'B') return EXTENDED_GENERATOR_RULES.has(id);
  return SOUND_GENERATOR_RULES.has(id) || (Number.isInteger(id) && id >= 768 && id <= 791);
}

function soundGeneratorValue(id, value, kind = 'A') {
  if (!Number.isInteger(value) || !soundGeneratorParameter(id,kind)) return false;
  const rules = kind === 'C' ? ATROPHY_GENERATOR_RULES : kind === 'B' ? EXTENDED_GENERATOR_RULES : SOUND_GENERATOR_RULES;
  const range = rules.get(id) || (kind === 'C' ? ATROPHY_PAN_RULES.get(id) : undefined);
  if (range) return value >= range[0] && value <= range[1];
  if (id < 776) return value >= 4200 && value <= 12184;
  return (id % 2 ? SOUND_GENERATOR_MATRIX_DESTINATIONS : SOUND_GENERATOR_MATRIX_SOURCES).has(value);
}

function validateSoundGeneratorPreset(record, kind = 'A') {
  const invalidMessage = kind === 'C' ? 'Ajustes del generador C no válidos.'
    : kind === 'B' ? 'Ajustes del generador B no válidos.' : 'Ajustes del generador A no válidos.';
  const maxEntries = kind === 'C' ? ATROPHY_GENERATOR_RULES.size + ATROPHY_PAN_RULES.size
    : kind === 'B' ? EXTENDED_GENERATOR_RULES.size : SOUND_GENERATOR_RULES.size + 24;
  if (!record || typeof record.name !== 'string' || !record.name.trim() || record.name.length > 80 ||
      !SOUND_GENERATOR_MODES.includes(record.mode) || !Array.isArray(record.entries) ||
      !record.entries.length || record.entries.length > maxEntries) {
    throw new Error(invalidMessage);
  }
  const ids = new Set();
  for (const entry of record.entries) {
    if (!Array.isArray(entry) || entry.length !== 2 || !soundGeneratorValue(entry[0],entry[1],kind) || ids.has(entry[0])) {
      throw new Error(invalidMessage);
    }
    ids.add(entry[0]);
  }
  for (let bus = 0; bus < 8; bus++) {
    const source = 776 + bus * 2;
    if ((ids.has(source) || ids.has(source + 1)) &&
        !(ids.has(source) && ids.has(source + 1) && ids.has(768 + bus))) {
      throw new Error('La ruta de modulación debe incluir fuente, destino e intensidad.');
    }
  }
  return {name:record.name.trim(), mode:record.mode, entries:record.entries};
}

function createSoundVariation(values, mode, random = Math.random) {
  if (!SOUND_GENERATOR_MODES.includes(mode)) throw new Error('Elige una intensidad válida.');
  const intensity = SOUND_GENERATOR_MODES.indexOf(mode);
  const choose = options => options[Math.floor(random() * options.length)];
  const entries = [];
  for (const [id, [min, max]] of SOUND_GENERATOR_RULES) {
    const current = values[id];
    if (!Number.isInteger(current)) continue;
    if (id === 262 || id === 518 || id === 520) {
      if (random() < [.38,.8,1][intensity]) {
        const shapes = [[0,1,2,5],[2,3,4,6,7],[3,4,6,7]][intensity];
        entries.push([id,choose(id === 262 ? shapes : [0,1,2])]);
      }
      continue;
    }
    if (current < min || current > max) continue;
    const spread = [.27,.73,1][intensity] * (max - min);
    const step = Math.round((random() - random()) * spread);
    const next = intensity === 2 && random() < .4
      ? choose([min,max]) : Math.max(min, Math.min(max, current + step));
    if (next !== current) entries.push([id,next]);
  }

  const routes = [
    [[14,4],[28,8],[17,19],[10,21],[14,23],[28,5]],
    [[39,22],[41,17],[16,8],[18,23],[40,20],[15,31],[29,30]],
    [[39,22],[41,17],[16,8],[18,23],[40,20],[15,31],[29,30],[40,33],[16,6],[41,16]]
  ];
  const buses = Array.from({length:8}, (_,index) => index)
    .filter(bus => [768 + bus,776 + 2 * bus,777 + 2 * bus].every(id => Number.isInteger(values[id])))
    .filter(bus => SOUND_GENERATOR_MATRIX_DESTINATIONS.has(values[777 + bus * 2]));
  const empty = buses.filter(bus => !values[776 + 2 * bus] || !values[777 + 2 * bus]);
  for (let count = 0; count < [2,3,5][intensity]; count++) {
    const choices = empty.filter(bus => buses.includes(bus));
    const bus = choose(choices.length ? choices : buses);
    if (bus === undefined) break;
    buses.splice(buses.indexOf(bus), 1);
    const depth = Math.round([1100,3400,3992][intensity] * (intensity === 2 ? .72 + .28 * random() : .45 + .55 * random()));
    if (!choices.length && intensity === 0) {
      const current = values[768 + bus];
      const next = current + Math.round((random() - random()) * depth);
      if (next !== current && soundGeneratorValue(768 + bus,current) && soundGeneratorValue(768 + bus,next)) {
        entries.push([768 + bus,next]);
      }
      continue;
    }
    const [source,destination] = choose(routes[intensity]);
    entries.push([776 + 2 * bus,source],[777 + 2 * bus,destination],
      [768 + bus,8192 + (intensity > 0 && random() < .5 ? -depth : depth)]);
  }
  return entries;
}

function createExtendedVariation(values, mode, random = Math.random) {
  const intensity = SOUND_GENERATOR_MODES.indexOf(mode);
  if (intensity < 0) throw new Error('Elige una intensidad válida.');
  const entries = [];
  const choose = options => options[Math.floor(random() * options.length)];
  const change = (id,value) => {
    if (Number.isInteger(values[id]) && value !== values[id] && soundGeneratorValue(id,value,'B')) entries.push([id,value]);
  };
  const nudge = (id, radius) => {
    const current = values[id];
    if (!soundGeneratorValue(id,current,'B')) return;
    const [min,max] = EXTENDED_GENERATOR_RULES.get(id);
    change(id, Math.max(min, Math.min(max, current + Math.round((random() - random()) * radius))));
  };

  for (const id of [392,393,394,395,396]) nudge(id,[1600,6100,10240][intensity]);
  for (const id of [533,647,657]) nudge(id,[13,35,72][intensity]);
  if (intensity > 0) {
    // Change oscillator/filter LFO routes without introducing volume modulation.
    change(263, choose([1,2,4,5,6,7]));
    change(264, choose([0,1,2,3]));
    change(266, choose([0,1,2,3]));
  }

  if (values[1024] === 1) {
    if (intensity > 0) {
      change(1025, choose(intensity === 1 ? [3,4,5,8,11] : [4,5,9,10,11]));
      change(1027, choose(intensity === 1 ? [0,2,4,5,6] : [0,3,5,6]));
      change(1028, choose(intensity === 1 ? [16,29,53,88,95] : [16,22,91,95]));
      change(1029, choose([0,1]));
      change(1030, choose(intensity === 1 ? [2,3,4,5] : [4,5]));
      change(1031, choose(intensity === 1 ? [0,3,7,10] : [0,9,10]));
      change(1032, choose(intensity === 1 ? [2,5,8,10] : [8,9,10]));
    } else {
      nudge(1028,24);
      nudge(1031,4);
      nudge(1032,2);
      change(1025,choose([0,1,2,3,6,7]));
      change(1027,choose([0,1,2,4,5]));
      nudge(1030,1);
    }
  }
  return entries;
}

function prepareSoundGeneratorChange(program, preset, kind = 'A') {
  const values = program.program?.upper.values;
  if (!values) throw new Error('El firmware no es compatible con este generador.');
  const {entries} = validateSoundGeneratorPreset(preset,kind);
  const safeEntries = kind === 'B' ? entries : entries.filter(([id]) => {
    if (id < 768) return true;
    const bus = id < 776 ? id - 768 : Math.floor((id - 776) / 2);
    return SOUND_GENERATOR_MATRIX_DESTINATIONS.has(values[777 + 2 * bus]);
  });
  const changes = safeEntries.filter(([id,value]) => values[id] !== value);
  const original = changes.map(([id]) => {
    const value = values[id];
    const field = PARAMS.find(item => item.id === id);
    if (!Number.isInteger(value) || !field || value < field.min || value > field.max ||
        !canApplyLiveParameter(id,value)) throw new Error('Falta una lectura restaurable para algún parámetro.');
    return [id,value];
  });
  return {original, changes, expected:expectedSoundGeneratorProgram(program.bytes, program.firmware, changes)};
}

function expectedSoundGeneratorProgram(bytes, firmware, entries) {
  const result = bytes.slice();
  result.set(editUbxaPatchCopy(bytes.slice(0,739), firmware, entries).bytes, 0);
  return result;
}

function recoverableSoundGeneratorChanges(program, previous, changes) {
  const values = program.program?.upper.values;
  if (!values) throw new Error('El firmware no es compatible con este generador.');
  const initial = new Map(previous.original);
  const applied = changes.filter(([id,value]) => {
    if (values[id] === value) return true;
    if (values[id] === initial.get(id)) return false;
    throw new Error('El sonido activo cambió desde la copia de seguridad.');
  });
  const expected = expectedSoundGeneratorProgram(Uint8Array.from(previous.bytes),program.firmware,applied);
  if (!expected.every((byte,index) => program.bytes[index] === byte)) {
    throw new Error('El sonido activo cambió desde la copia de seguridad.');
  }
  return applied.map(([id]) => [id,initial.get(id)]);
}
