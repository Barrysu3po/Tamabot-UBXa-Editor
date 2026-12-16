'use strict';

const soundLibraryKey = 'tamabot-ubxa-generator-a-v1';
const soundUndoKey = 'tamabot-ubxa-generator-a-undo-v1';
let soundLibrary = [];
let soundUndo;
let soundPreview;
let soundCandidate;
const soundReview = $('sound-generator-changes');
const soundLibrarySelect = $('sound-generator-library');

function soundStatus(message) {
  $('sound-generator-status').textContent = message;
}

function updateSoundGeneratorUi() {
  $('sound-generator-preview').disabled = soundGeneratorBusy;
  $('sound-generator-mode').disabled = soundGeneratorBusy;
  $('sound-generator-apply').disabled = soundGeneratorBusy || !soundPreview || !$('sound-generator-single').checked;
  $('sound-generator-undo').disabled = soundGeneratorBusy || !soundUndo || soundUndo.restored || !$('sound-generator-single').checked;
  $('sound-generator-backup').disabled = !soundUndo;
  $('sound-generator-single').disabled = soundGeneratorBusy;
  $('sound-generator-save').disabled = soundGeneratorBusy || !soundCandidate || soundLibrary.length >= 128;
  $('sound-generator-load').disabled = soundGeneratorBusy || !soundLibrary.length;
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

function saveSoundGeneratorUndo(record) {
  localStorage.setItem(soundUndoKey, JSON.stringify(record));
  soundUndo = record;
}

try {
  const stored = JSON.parse(localStorage.getItem(soundLibraryKey) ?? '[]');
  if (Array.isArray(stored)) soundLibrary = stored.slice(0,128).map(validateSoundGeneratorPreset);
  const undo = JSON.parse(localStorage.getItem(soundUndoKey) ?? 'null');
  if (undo) {
    validateSoundGeneratorPreset(undo.preset);
    decodeUbxaCurrentProgramFile(Uint8Array.from(undo.dump));
    soundUndo = undo;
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

function showSoundPreview(program, preset, connection) {
  const plan = prepareSoundGeneratorChange(program,preset);
  if (!plan.changes.length) throw new Error('No hay cambios compatibles para este sonido.');
  soundPreview = {preset, connection, bytes:program.bytes};
  soundCandidate = preset;
  $('sound-generator-rows').replaceChildren(...plan.changes.map(([id,value],index) => {
    const control = controls.get(id);
    const original = plan.original[index][1];
    const row = document.createElement('tr');
    const display = number => control.options.find(([id])=>id === number)?.[1] ?? String(number);
    for (const text of [control.label, display(original), display(value)]) {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.append(cell);
    }
    return row;
  }));
  soundReview.hidden = false;
  soundStatus('Vista previa lista. Pulsa Aplicar por MIDI para probarla.');
}

async function previewSoundGenerator(preset) {
  await runSoundGenerator(async (connection,revision) => {
    soundPreview = undefined;
    soundCandidate = undefined;
    soundReview.hidden = true;
    const program = await readSoundGeneratorArea('Current Program');
    requireSoundGeneratorConnection(connection,revision);
    if (!program.program) throw new Error('El firmware no es compatible con el generador A.');
    const mode = $('sound-generator-mode').value;
    const selected = preset || {name:program.program.upper.name || 'Variación A', mode,
      entries:createSoundVariation(program.program.upper.values,mode)};
    showSoundPreview(program,selected,connection);
  });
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

$('sound-generator-single').onchange = updateSoundGeneratorUi;
$('sound-generator-mode').onchange = () => {
  if (!soundPreview) return;
  soundPreview = undefined;
  soundCandidate = undefined;
  soundReview.hidden = true;
  soundStatus('Previsualiza la nueva intensidad antes de aplicarla.');
  updateSoundGeneratorUi();
};
$('sound-generator-preview').onclick = () => previewSoundGenerator();
$('sound-generator-load').onclick = () => {
  const preset = soundLibrary[Number(soundLibrarySelect.value)];
  if (preset) {
    $('sound-generator-mode').value = preset.mode;
    void previewSoundGenerator(preset);
  }
};
$('sound-generator-apply').onclick = () => runSoundGenerator(async (connection,revision) => {
  const preview = soundPreview;
  if (!preview || !sameSoundGeneratorSession(preview.connection)) throw new Error('Vuelve a previsualizar con la conexión MIDI actual.');
  soundStatus('Comprobando el sonido activo y guardando el respaldo…');
  const globals = await readSoundGeneratorArea('Globals');
  assertSoundGeneratorMode(globals,connection);
  const before = await readSoundGeneratorArea('Current Program');
  requireSoundGeneratorConnection(connection,revision);
  if (!sameDump(before.bytes,preview.bytes)) throw new Error('El sonido cambió. Vuelve a previsualizar antes de aplicar.');
  const plan = prepareSoundGeneratorChange(before,preview.preset);
  saveSoundGeneratorUndo({dump:Array.from(before.dump),globals:Array.from(globals.bytes),connection,preset:preview.preset});
  soundPreview = undefined;
  soundReview.hidden = true;
  await sendSoundGeneratorValues(plan.changes,connection,revision);
  const after = await readSoundGeneratorArea('Current Program');
  const checkedGlobals = await readSoundGeneratorArea('Globals');
  requireSoundGeneratorConnection(connection,revision);
  if (!sameDump(after.bytes,plan.expected) || !sameDump(globals.bytes,checkedGlobals.bytes)) {
    throw new Error('La lectura no coincide con la variación. El respaldo está disponible.');
  }
  showSoundGeneratorValues(plan.changes);
  soundStatus('Variación aplicada y comprobada por SysEx. Deshacer está disponible.');
});

$('sound-generator-undo').onclick = () => runSoundGenerator(async (connection,revision) => {
  const backup = soundUndo;
  if (!backup || backup.restored || !sameSoundGeneratorSession(backup.connection)) {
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
  saveSoundGeneratorUndo({...backup,restored:true});
  soundPreview = undefined;
  soundReview.hidden = true;
  showSoundGeneratorValues(restore);
  soundStatus('Restauración comprobada por SysEx.');
});

$('sound-generator-backup').onclick = () => {
  if (soundUndo) downloadDump(Uint8Array.from(soundUndo.dump),'Tamabot-Generador-A-respaldo.syx');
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
