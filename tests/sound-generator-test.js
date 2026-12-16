load('editor-parameters.js');
load('sysex.js');
load('sound-generator.js');
function check(condition, message) { if (!condition) throw new Error(message); }
const firmware = [0,3,124];
const bytes = new Uint8Array(1492);
const starting = [...SOUND_GENERATOR_RULES].map(([id,[min,max]]) => [id,Math.round((min + max) / 2)]);
for (let bus = 0; bus < 8; bus++) starting.push([768 + bus,8192]);
const reference = expectedSoundGeneratorProgram(bytes,firmware,starting);
const program = original => ({bytes:original, firmware, program:decodeUbxaCurrentProgram(original,firmware)});
const version = program(reference);
const attempts = [];
let seed = 31;
const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2 ** 32;
for (const mode of SOUND_GENERATOR_MODES) {
  for (let run = 0; run < 40; run++) {
    const entries = createSoundVariation(version.program.upper.values,mode,random);
    const preset = {name:'Test',mode,entries};
    const plan = prepareSoundGeneratorChange(version,preset);
    check(plan.changes.length > 0, 'genera variaciones en los tres modos');
    check(plan.expected.slice(739).every((byte,index) => byte === reference[index + 739]), 'solo Upper');
    check(entries.every(([id,value]) => soundGeneratorValue(id,value)), 'límites seguros por parámetro');
    const partial = plan.changes.slice(0,4);
    const current = program(expectedSoundGeneratorProgram(reference,firmware,partial));
    const undo = recoverableSoundGeneratorChanges(current,{bytes:reference,original:plan.original},plan.changes);
    const restored = expectedSoundGeneratorProgram(current.bytes,firmware,undo);
    check(restored.every((byte,index) => byte === reference[index]), 'deshace cambios completos o parciales');
    attempts.push(plan);
  }
}
function rejects(fn) {
  try { fn(); return false; }
  catch (_) { return true; }
}
check(rejects(()=>validateSoundGeneratorPreset({name:'Test',mode:'normal',entries:[[1664,1]]})), 'rechaza escritura de sistema');
check(rejects(()=>validateSoundGeneratorPreset({name:'Test',mode:'normal',entries:[[777,27],[776,14],[768,8200]]})), 'rechaza afinación maestra en matriz');
check(rejects(()=>validateSoundGeneratorPreset({name:'Test',mode:'normal',entries:[[777,4]]})), 'rechaza rutas incompletas');
const protectedRoute = program(expectedSoundGeneratorProgram(reference,firmware,[[777,27],[776,14]]));
const routePreset = {name:'Test',mode:'normal',entries:[[777,4],[776,14],[768,8200]]};
check(prepareSoundGeneratorChange(protectedRoute,routePreset).changes.length === 0, 'preserva rutas actuales de afinación maestra');
const foreign = attempts[0].expected.slice();
foreign[740] ^= 1;
check(rejects(()=>recoverableSoundGeneratorChanges(program(foreign),{bytes:reference,original:attempts[0].original},attempts[0].changes)),
  'deshacer se bloquea si el programa cambió');
print('Pruebas del generador A OK');
