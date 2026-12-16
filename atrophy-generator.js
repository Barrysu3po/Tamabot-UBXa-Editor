'use strict';

// Desktop 0.3.124: all included controls have MIDI and acoustic evidence.
const ATROPHY_GENERATOR_RULES = new Map([
  [521,[8,184]], [522,[140,255]], [523,[8,184]], [524,[140,255]],
  [527,[24,232]], [528,[0,56]], [530,[0,56]],
  [645,[12,224]], [646,[12,224]], [648,[0,42]], [649,[0,42]],
  [665,[0,31]], [666,[0,31]], [652,[0,28]], [656,[0,48]]
]);

const ATROPHY_PAN_FIRST = 2176;
const ATROPHY_PAN_RULES = new Map(Array.from({length:16}, (_, voice) => [ATROPHY_PAN_FIRST + voice,[0,255]]));

function createAtrophyVariation(values, mode, random = Math.random) {
  const intensity = SOUND_GENERATOR_MODES.indexOf(mode);
  if (intensity < 0) throw new Error('Elige una intensidad válida.');
  const entries = [];
  for (const [id,[min,max]] of ATROPHY_GENERATOR_RULES) {
    const current = values[id];
    if (!Number.isInteger(current)) continue;
    if (intensity === 0 && ![521,522,523,524,527,528,530,665,666].includes(id)) continue;
    if (intensity < 2 && (current < min || current > max)) continue;
    const spread = [0.07,0.24,0.75][intensity] * (max - min);
    const delta = Math.round((random() - random()) * spread);
    const next = Math.max(min, Math.min(max, current + delta));
    if (next !== current) entries.push([id,next]);
  }
  return entries;
}

function createAtrophyPanning(panning, mode, random = Math.random) {
  const intensity = SOUND_GENERATOR_MODES.indexOf(mode);
  if (intensity < 0 || panning?.length !== ATROPHY_PAN_RULES.size) {
    throw new Error('Panorama de voces no disponible.');
  }
  const voices = Array.from(panning.keys());
  for (let index = voices.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [voices[index],voices[other]] = [voices[other],voices[index]];
  }
  const clamp = value => Math.max(0,Math.min(255,Math.round(value)));
  return voices.map((voice,index) => {
    const direction = index % 2 ? 1 : -1;
    const value = intensity === 0 ? panning[voice] + direction * (4 + 8 * random())
      : intensity === 1 ? panning[voice] * .55 + (128 + direction * (42 + 35 * random())) * .45
      : direction > 0 ? 205 + 50 * random() : 50 * random();
    return [ATROPHY_PAN_FIRST + voice,clamp(value)];
  });
}

function isolatedAtrophyUpper(upper, profile) {
  if (!hasDesktopPatchLayout(upper?.bytes,upper?.firmware)) {
    throw new Error('El firmware no es compatible con este generador.');
  }
  if (usesPatchAtrophy(upper.bytes,upper.firmware)) return upper.bytes.slice();
  if (upper.bytes[151] !== 0) throw new Error('No se pudo identificar el perfil Atrophy global.');
  const copy = withUbxaAtrophyProfile(upper.bytes,profile);
  copy[151] = 1;
  return copy;
}

function prepareAtrophyGeneratorUpper(upper, base, preset) {
  const {entries} = validateSoundGeneratorPreset(preset,'C');
  let bytes = editUbxaPatchCopy(base,upper.firmware,entries).bytes;
  for (const [id,value] of entries) {
    if (ATROPHY_PAN_RULES.has(id)) bytes = editUbxaSections(bytes,null,0,id - ATROPHY_PAN_FIRST,value);
  }
  return bytes;
}

// Only the non-addressed Upper edit buffer may be sent by this generator.
function atrophyUpperFrames(template, bytes) {
  const invalid = 'El generador C solo puede enviar el búfer Upper Patch.';
  const current = decodeUbxaSnapshotFile(template,'Upper',invalid);
  if (!hasDesktopPatchLayout(current.bytes,current.firmware) ||
      !hasDesktopPatchLayout(bytes,current.firmware)) throw new Error(invalid);
  const frames = splitUbxaSysexFrames(encodeUbxaCopy(current.dump,bytes));
  const result = decodeUbxaSnapshotFile(Uint8Array.from(frames.flatMap(frame => [...frame])),'Upper',invalid);
  if (!result.bytes.every((value,index) => value === bytes[index])) throw new Error(invalid);
  return frames;
}
