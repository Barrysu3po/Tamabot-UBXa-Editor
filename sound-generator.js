'use strict';

const SOUND_GENERATOR_FORMAT = 'Tamabot UB-Xa D Sound Generator A';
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

function soundGeneratorParameter(id) {
  return SOUND_GENERATOR_RULES.has(id) || (Number.isInteger(id) && id >= 768 && id <= 791);
}

function soundGeneratorValue(id, value) {
  if (!Number.isInteger(value) || !soundGeneratorParameter(id)) return false;
  const range = SOUND_GENERATOR_RULES.get(id);
  if (range) return value >= range[0] && value <= range[1];
  if (id < 776) return value >= 4200 && value <= 12184;
  return (id % 2 ? SOUND_GENERATOR_MATRIX_DESTINATIONS : SOUND_GENERATOR_MATRIX_SOURCES).has(value);
}

function validateSoundGeneratorPreset(record) {
  if (!record || typeof record.name !== 'string' || !record.name.trim() || record.name.length > 80 ||
      !SOUND_GENERATOR_MODES.includes(record.mode) || !Array.isArray(record.entries) ||
      !record.entries.length || record.entries.length > SOUND_GENERATOR_RULES.size + 24) {
    throw new Error('Ajustes del generador A no válidos.');
  }
  const ids = new Set();
  for (const entry of record.entries) {
    if (!Array.isArray(entry) || entry.length !== 2 || !soundGeneratorValue(...entry) || ids.has(entry[0])) {
      throw new Error('Ajustes del generador A no válidos.');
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
      if (intensity && random() < [0, .38, .8][intensity]) {
        entries.push([id,choose(id === 262 ? (intensity === 1 ? [0,1,2,5] : [2,3,4,6,7]) : [0,1,2])]);
      }
      continue;
    }
    if (intensity === 0 && ![257,259,384,385,387,388,389,391,512,514,640,641,642].includes(id)) continue;
    if (current < min || current > max) continue;
    const spread = [0.075,0.27,0.73][intensity] * (max - min);
    const step = Math.round((random() - random()) * spread);
    const next = Math.max(min, Math.min(max, current + step));
    if (next !== current) entries.push([id,next]);
  }

  const routes = [
    [[14,4],[28,4],[14,19]],
    [[14,4],[28,8],[17,19],[10,21],[14,23],[28,5]],
    [[39,22],[41,17],[16,8],[18,23],[40,20],[15,31],[29,30]]
  ];
  const buses = Array.from({length:8}, (_,index) => index)
    .filter(bus => [768 + bus,776 + 2 * bus,777 + 2 * bus].every(id => Number.isInteger(values[id])))
    .filter(bus => SOUND_GENERATOR_MATRIX_DESTINATIONS.has(values[777 + bus * 2]));
  const empty = buses.filter(bus => !values[776 + 2 * bus] || !values[777 + 2 * bus]);
  for (let count = 0; count <= intensity; count++) {
    const choices = empty.filter(bus => buses.includes(bus));
    const bus = choose(choices.length ? choices : buses);
    if (bus === undefined) break;
    buses.splice(buses.indexOf(bus), 1);
    const depth = Math.round([350,1100,3400][intensity] * (.45 + .55 * random()));
    if (!choices.length && intensity < 2) {
      const current = values[768 + bus];
      const next = current + Math.round((random() - random()) * depth);
      if (next !== current && soundGeneratorValue(768 + bus,current) && soundGeneratorValue(768 + bus,next)) {
        entries.push([768 + bus,next]);
      }
      continue;
    }
    const [source,destination] = choose(routes[intensity]);
    entries.push([776 + 2 * bus,source],[777 + 2 * bus,destination],
      [768 + bus,8192 + (intensity === 2 && random() < .5 ? -depth : depth)]);
  }
  return entries;
}

function prepareSoundGeneratorChange(program, preset) {
  const values = program.program?.upper.values;
  if (!values) throw new Error('El firmware no es compatible con el generador A.');
  const {entries} = validateSoundGeneratorPreset(preset);
  const safeEntries = entries.filter(([id]) => {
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
  if (!values) throw new Error('El firmware no es compatible con el generador A.');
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
