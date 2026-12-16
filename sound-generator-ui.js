'use strict';

const soundLibraryKey = 'tamabot-ubxa-generator-a-v1';
const soundUndoKey = 'tamabot-ubxa-generator-a-undo-v1';
let soundLibrary = [];
const soundUndoLimit = 16;
let soundUndoHistory = [];
let lastRestoredSound;
let soundCandidate;
const soundLibrarySelect = $('sound-generator-library');

function soundStatus(message) {
  $('sound-generator-status').textContent = message;
}

function updateSoundGeneratorUi() {
  const writeDisabled = soundGeneratorBusy || !$('sound-generator-single').checked;
  $('sound-generator-generate').disabled = writeDisabled;
  $('sound-generator-mode').disabled = soundGeneratorBusy;
  $('sound-generator-undo').disabled = writeDisabled || !soundUndoHistory.length;
  $('sound-generator-undo-levels').textContent = String(soundUndoHistory.length);
  $('sound-generator-backup').disabled = !soundUndoHistory.length && !lastRestoredSound;
  $('sound-generator-single').disabled = soundGeneratorBusy;
  $('sound-generator-save').disabled = soundGeneratorBusy || !soundCandidate || soundLibrary.length >= 128;
  $('sound-generator-load').disabled = writeDisabled || !soundLibrary.length;
  $('sound-generator-export').disabled = !soundLibrary.length;
  $('sound-generator-import').disabled = soundGeneratorBusy;
}

function showSoundGeneratorLibrary() {
  soundLibrarySelect.replaceChildren(...soundLibrary.map((item,index) => {
    const option = new Option(item.name, String(index));
    option.translate = false;
    return option;
  }));
  updateSoundGeneratorUi();
}

function saveSoundGeneratorLibrary(items) {
  localStorage.setItem(soundLibraryKey, JSON.stringify(items));
  soundLibrary = items;
  showSoundGeneratorLibrary();
}

function saveSoundGeneratorUndo(levels, lastRestored = lastRestoredSound) {
  const history = levels.slice(-soundUndoLimit);
  localStorage.setItem(soundUndoKey, JSON.stringify({version:2,levels:history,lastRestored}));
  soundUndoHistory = history;
  lastRestoredSound = lastRestored;
}

function readSoundGeneratorBackup(backup) {
  validateSoundGeneratorPreset(backup.preset);
  decodeUbxaCurrentProgramFile(Uint8Array.from(backup.dump));
  return backup;
}

try {
  const stored = JSON.parse(localStorage.getItem(soundLibraryKey) ?? '[]');
  if (Array.isArray(stored)) soundLibrary = stored.slice(0,128).map(validateSoundGeneratorPreset);
} catch (error) { soundStatus(error.message); }

try {
  const stored = JSON.parse(localStorage.getItem(soundUndoKey) ?? 'null');
  if (stored?.version === 2) {
    soundUndoHistory = stored.levels.slice(-soundUndoLimit).map(readSoundGeneratorBackup);
    lastRestoredSound = stored.lastRestored && readSoundGeneratorBackup(stored.lastRestored);
  } else if (stored) {
    const backup = readSoundGeneratorBackup(stored);
    if (backup.restored) lastRestoredSound = backup;
    else soundUndoHistory = [backup];
  }
} catch (error) { soundStatus(error.message); }
showSoundGeneratorLibrary();

function soundGeneratorSession() {
  if (input?.state !== 'connected' || output?.state !== 'connected') {
    throw new Error('Selecciona la entrada y la salida MIDI del UB-Xa D.');
  }
  return {input:input.id, output:output.id, channel:channel()};
}

function sameSoundGeneratorSession(connection) {
  const live = soundGeneratorSession();
  return live.input === connection.input && live.output === connection.output && live.channel === connection.channel;
}

function readSoundGeneratorArea(part) {
  return new Promise((resolve,reject) => {
    void readPatch(part, {capture:(result,message) => result ? resolve(result) : reject(new Error(message))});
  });
}

function requireSoundGeneratorConnection(connection, revision) {
  if (!sameSoundGeneratorSession(connection) || revision !== soundGeneratorConnection) {
    throw new Error('Cambió la conexión o el programa MIDI durante la operación.');
  }
}

function pauseSoundGenerator(ms) {
  return new Promise(resolve => setTimeout(resolve,ms));
}

async function runSoundGenerator(action) {
  if (soundGeneratorBusy) return;
  if (transfer || readPending || bankScan || audition) {
    soundStatus('El MIDI está ocupado o desconectado.');
    return;
  }
  soundGeneratorBusy = true;
  updateReadButtons();
  updateSoundGeneratorUi();
  try {
    const connection = soundGeneratorSession(), revision = soundGeneratorConnection;
    await pauseSoundGenerator(45);
    requireSoundGeneratorConnection(connection, revision);
    await action(connection, revision);
  } catch (error) {
    soundStatus(error.message);
  } finally {
    soundGeneratorBusy = false;
    updateReadButtons();
    updateSoundGeneratorUi();
  }
}

function assertSoundGeneratorMode(globals, connection) {
  const values = globals.globals?.values;
  if (!$('sound-generator-single').checked) throw new Error('Confirma que Split y Double están apagados.');
  if (!values || !(values[1163] & 2) || ![16, connection.channel].includes(values[1157])) {
    throw new Error('Comprueba el canal Upper RX y la recepción NRPN por USB.');
  }
  const upperTx = values[1159] === 16 ? values[1157] : values[1159];
  if (upperTx !== connection.channel || !(values[1161] & 64)) {
    throw new Error('Activa Program Change Tx en el canal del editor para detectar cambios de sonido.');
  }
}

async function sendSoundGeneratorValues(entries, connection, revision) {
  for (let index = 0; index < entries.length; index += 3) {
    requireSoundGeneratorConnection(connection,revision);
    const batch = entries.slice(index,index + 3);
    output.send(batch.flatMap(([id,value]) => encodeNrpn(connection.channel,id,value).flat()));
    await pauseSoundGenerator(28);
  }
  await pauseSoundGenerator(140);
}

function showSoundGeneratorValues(entries) {
  for (const [id,value] of entries) show(id,value,'HW');
}

async function applySoundGeneratorVariation(preset) {
  await runSoundGenerator(async (connection,revision) => {
    soundStatus('Comprobando el sonido activo y guardando el respaldo…');
    const globals = await readSoundGeneratorArea('Globals');
    assertSoundGeneratorMode(globals,connection);
    const before = await readSoundGeneratorArea('Current Program');
    requireSoundGeneratorConnection(connection,revision);
    if (!before.program) throw new Error('El firmware no es compatible con el generador A.');
    const mode = $('sound-generator-mode').value;
    const candidate = preset || {name:before.program.upper.name || 'Variación A', mode,
      entries:createSoundVariation(before.program.upper.values,mode)};
    if (!candidate.entries.length) throw new Error('No hay cambios compatibles para este sonido.');
    const plan = prepareSoundGeneratorChange(before,candidate);
    if (!plan.changes.length) throw new Error('No hay cambios compatibles para este sonido.');
    const backup = {dump:Array.from(before.dump),globals:Array.from(globals.bytes),connection,preset:candidate};
    saveSoundGeneratorUndo([...soundUndoHistory,backup]);
    soundCandidate = undefined;
    await sendSoundGeneratorValues(plan.changes,connection,revision);
    const after = await readSoundGeneratorArea('Current Program');
    const checkedGlobals = await readSoundGeneratorArea('Globals');
    requireSoundGeneratorConnection(connection,revision);
    if (!sameDump(after.bytes,plan.expected) || !sameDump(globals.bytes,checkedGlobals.bytes)) {
      throw new Error('La lectura no coincide con la variación. El respaldo está disponible.');
    }
    soundCandidate = candidate;
    showSoundGeneratorValues(plan.changes);
    soundStatus('Variación aplicada y comprobada por SysEx. Deshacer está disponible.');
  });
}

$('sound-generator-single').onchange = updateSoundGeneratorUi;
$('sound-generator-generate').onclick = () => applySoundGeneratorVariation();
$('sound-generator-load').onclick = () => {
  const preset = soundLibrary[Number(soundLibrarySelect.value)];
  if (preset) {
    $('sound-generator-mode').value = preset.mode;
    void applySoundGeneratorVariation(preset);
  }
};

$('sound-generator-undo').onclick = () => runSoundGenerator(async (connection,revision) => {
  const backup = soundUndoHistory.at(-1);
  if (!backup || !sameSoundGeneratorSession(backup.connection)) {
    throw new Error('Usa la conexión MIDI con la que se guardó el respaldo.');
  }
  const original = decodeUbxaCurrentProgramFile(Uint8Array.from(backup.dump));
  const globals = await readSoundGeneratorArea('Globals');
  assertSoundGeneratorMode(globals,connection);
  if (!sameDump(globals.bytes,backup.globals)) throw new Error('Los ajustes globales cambiaron desde el respaldo.');
  const actual = await readSoundGeneratorArea('Current Program');
  requireSoundGeneratorConnection(connection,revision);
  const plan = prepareSoundGeneratorChange(original,backup.preset);
  const restore = recoverableSoundGeneratorChanges(actual,{bytes:original.bytes,original:plan.original},plan.changes);
  await sendSoundGeneratorValues(restore,connection,revision);
  const restored = await readSoundGeneratorArea('Current Program');
  const checkedGlobals = await readSoundGeneratorArea('Globals');
  requireSoundGeneratorConnection(connection,revision);
  if (!sameDump(restored.bytes,original.bytes) || !sameDump(checkedGlobals.bytes,backup.globals)) {
    throw new Error('La restauración no coincide con el respaldo. El respaldo sigue disponible.');
  }
  saveSoundGeneratorUndo(soundUndoHistory.slice(0,-1),backup);
  soundCandidate = undefined;
  showSoundGeneratorValues(restore);
  soundStatus('Restauración comprobada por SysEx.');
});

$('sound-generator-backup').onclick = () => {
  const backup = soundUndoHistory.at(-1) || lastRestoredSound;
  if (backup) downloadDump(Uint8Array.from(backup.dump),'Tamabot-Generador-A-respaldo.syx');
};

$('sound-generator-save').onclick = () => {
  if (!soundCandidate || soundLibrary.length >= 128) return;
  try {
    const name = $('sound-generator-name').value.trim() || soundCandidate.name;
    const preset = validateSoundGeneratorPreset({...soundCandidate,name});
    saveSoundGeneratorLibrary([...soundLibrary,preset]);
    soundLibrarySelect.value = String(soundLibrary.length - 1);
    soundStatus('Variación guardada en la biblioteca A.');
  } catch (error) { soundStatus(error.message); }
};

$('sound-generator-export').onclick = () => {
  const bytes = new TextEncoder().encode(JSON.stringify({format:SOUND_GENERATOR_FORMAT,version:1,presets:soundLibrary},null,2));
  downloadDump(bytes,'Tamabot-Generador-A.json');
};

$('sound-generator-import').onchange = async () => {
  const field = $('sound-generator-import'), file = field.files[0];
  field.value = '';
  if (!file) return;
  try {
    if (file.size > 400000) throw new Error('La biblioteca del generador A es demasiado grande.');
    const backup = JSON.parse(await file.text());
    if (backup.format !== SOUND_GENERATOR_FORMAT || backup.version !== 1 || !Array.isArray(backup.presets)) {
      throw new Error('Formato de biblioteca del generador A no compatible.');
    }
    const items = backup.presets.map(validateSoundGeneratorPreset);
    const unique = new Map([...soundLibrary,...items].map(item => [JSON.stringify(item),item]));
    if (unique.size > 128) throw new Error('La biblioteca del generador A admite 128 ajustes.');
    saveSoundGeneratorLibrary([...unique.values()]);
    soundStatus('Biblioteca del generador A importada.');
  } catch (error) { soundStatus(error.message); }
};
