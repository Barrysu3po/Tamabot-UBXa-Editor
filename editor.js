'use strict';
const $ = id => document.getElementById(id);
const channel = () => Number($('channel').value);
const controls = new Map();
const groups = new Map();
let access;
let input;
let output;
let transfer;
let lastDump;
let editedBytes;
let dumpFirmware;
let originalPanning;
let audition;

function endAudition(message, interrupt = false) {
  if (audition) {
    clearTimeout(audition.timer);
    if (interrupt && audition.port.state === 'connected') {
      for (const note of audition.active) {
        try { audition.port.send([0x80 | audition.channel, note, 0]); }
        catch (_) { break; }
      }
    }
    audition = undefined;
  }
  $('audition-play').disabled = !!transfer;
  $('audition-stop').disabled = true;
  $('audition-status').textContent = message;
}
$('audition-stop').onclick = () => endAudition('Escucha detenida.', true);
$('audition-play').onclick = () => {
  if (audition || transfer) return;
  if (output?.state !== 'connected') {
    $('audition-status').textContent = 'Selecciona la salida MIDI del UB-Xa D.';
    return;
  }
  try {
    const {events, duration} = buildAudition(inspectUbxaSections(editedBytes, dumpFirmware)?.sequence,
      $('audition-tempo').valueAsNumber, $('audition-tie').checked, channel());
    if (!events.length) throw new Error('La secuencia solo contiene pausas.');
    const start = performance.now() + 40;
    const port = output;
    const ch = channel();
    audition = {port, channel:ch, active:new Set(), timer:undefined};
    let position = 0;
    function tick() {
      if (port.state !== 'connected') return endAudition('Se desconectó la salida MIDI.');
      try {
        while (position < events.length && start + events[position].at <= performance.now() + 1) {
          const {bytes} = events[position++];
          port.send(bytes);
          if ((bytes[0] & 0xf0) === 0x90) audition.active.add(bytes[1]);
          else audition.active.delete(bytes[1]);
        }
        const next = position < events.length ? events[position].at : duration;
        if (position === events.length && performance.now() >= start + duration) {
          log('TX · Escucha MIDI · ' + events.length + ' mensajes de nota · canal ' + (ch + 1));
          return endAudition('Escucha terminada. ' + events.length + ' mensajes MIDI de nota.');
        }
        audition.timer = setTimeout(tick, Math.max(1, start + next - performance.now()));
      } catch (error) {
        endAudition('No se pudo completar la escucha: ' + error.message, true);
      }
    }
    $('audition-play').disabled = true;
    $('audition-stop').disabled = false;
    $('audition-status').textContent = 'Enviando notas MIDI…';
    tick();
  } catch (error) {
    endAudition(error.message, true);
  }
};
const divisions = ['1/4', '1/8', '1/16', '1/32', '1/4 tresillo', '1/8 tresillo', '1/16 tresillo'];

$('preset-part').onchange = () => {
  const selection = $('preset-part').value;
  const bank = selection === 'bank';
  $('profile-label').hidden = selection !== 'atrophy';
  $('bank-label').hidden = $('slot-label').hidden = !bank;
};

function showDump(patch) {
  const sequence = patch.sections?.sequence;
  $('sequence-info').textContent = sequence
    ? 'Secuencia: ' + sequence.steps + ' pasos · ' + divisions[sequence.division] +
      ' · Gate ' + sequence.gate + '/99 · ' + (sequence.sync ? 'Retrigger' : 'Global')
    : 'Secuencia: datos conservados en el volcado.';
  $('atrophy-info').textContent = patch.sections?.atrophyName
    ? 'Atrophy: ' + patch.sections.atrophyName
    : 'Atrophy: datos conservados en el volcado.';
  if (audition) endAudition('Escucha detenida al leer otro preset.', true);
  originalPanning = patch.sections?.panning;
  $('atrophy-field').replaceChildren(...(patch.sections?.atrophyValues || []).map((value, i) =>
    new Option(ATROPHY_FIELDS[i][0], String(i))));
  lastDump = patch.dump;
  editedBytes = patch.bytes;
  dumpFirmware = patch.firmware;
  $('dump-details').hidden = false;
  $('step-editor').hidden = !sequence?.steps;
  $('atrophy-editor').hidden = !patch.sections?.panning;
  $('download-edited').hidden = true;
  $('dump-edit-status').textContent = '';
  $('seq-step').replaceChildren(...(sequence?.notes || []).map((_, i) => new Option(String(i + 1), String(i))));
  $('pan-voice').replaceChildren(...(patch.sections?.panning || []).map((_, i) => new Option(String(i + 1), String(i))));
  refreshDumpFields();
}

function refreshDumpFields() {
  const sections = inspectUbxaSections(editedBytes, dumpFirmware);
  const atrophy = sections || inspectUbxaAtrophy(editedBytes, dumpFirmware);
  const id = Number($('atrophy-field').value);
  const definition = atrophy?.atrophyValues && ATROPHY_FIELDS[id];
  if (definition) {
    const field = $('atrophy-value');
    const [, min, max] = definition;
    field.min = min;
    field.max = max;
    field.value = atrophy.atrophyValues[id];
  }
  const effect = $('atrophy-effect');
  effect.textContent = definition?.[3] || '';
  effect.hidden = !effect.textContent;
  const notes = sections?.sequence?.notes[Number($('seq-step').value)];
  $('seq-notes').value = notes ? formatUbxaStep(notes) : '';
  $('pan-value').value = atrophy?.panning[Number($('pan-voice').value)] ?? '';
}

function changeDump(notes, pan) {
  editedBytes = editUbxaSections(editedBytes, notes, Number($('seq-step').value), Number($('pan-voice').value), pan);
  refreshDumpFields();
  $('download-edited').hidden = false;
  $('dump-edit-status').textContent = 'Cambio aplicado a la copia local.';
}
$('seq-step').onchange = $('pan-voice').onchange = $('atrophy-field').onchange = refreshDumpFields;
$('edit-atrophy').onclick = () => {
  try {
    editedBytes = editUbxaAtrophy(editedBytes, dumpFirmware,
      Number($('atrophy-field').value), $('atrophy-value').valueAsNumber);
    refreshDumpFields();
    $('download-edited').hidden = false;
    $('dump-edit-status').textContent = 'Parámetro Atrophy aplicado a la copia local.';
  } catch (error) {
    $('dump-edit-status').textContent = error.message;
  }
};
$('edit-step').onclick = () => {
  try { changeDump(parseUbxaStep($('seq-notes').value), null); }
  catch (error) { $('dump-edit-status').textContent = error.message; }
};
$('reset-pan').onclick = () => {
  originalPanning.forEach((value, voice) => {
    editedBytes = editUbxaSections(editedBytes, null, 0, voice, value);
  });
  refreshDumpFields();
  $('dump-edit-status').textContent = 'Panorama original restaurado en la copia.';
};
$('edit-pan').onclick = () => {
  try { changeDump(null, $('pan-value').valueAsNumber); }
  catch (error) { $('dump-edit-status').textContent = error.message; }
};

function downloadDump(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], {type:'application/octet-stream'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('download-dump').onclick = () => downloadDump(lastDump, 'UB-Xa-D.syx');
$('download-edited').onclick = () => {
  try { downloadDump(encodeUbxaCopy(lastDump, editedBytes), 'UB-Xa-D-editado.syx'); }
  catch (error) { $('dump-edit-status').textContent = error.message; }
};

function endPresetRead(message) {
  if (transfer) clearTimeout(transfer.timer);
  transfer = undefined;
  $('read-preset').disabled = !input || !output;
  $('preset-part').disabled = false;
  $('preset-status').textContent = message;
}

function receivePreset(data) {
  if (!transfer) return;
  try {
    const patch = transfer.read(data);
    if (!patch) return;
    if (patch.values) {
      clearVariations();
      for (const [id, value] of Object.entries(patch.values)) show(Number(id), value, 'HW');
      if (patch.name) $('patch-name').value = patch.name;
    }
    showDump(patch);
    const label = patch.name || transfer.label;
    if (transfer.stored) log('El volcado del banco se cargó en el editor.');
    log('RX SysEx · ' + label + ' · ' + patch.byteLength + ' bytes');
    endPresetRead((transfer.profile ? 'Perfil Atrophy leído: ' : 'Preset leído: ') + label);
  } catch (error) {
    endPresetRead(error.message);
  }
}

$('read-preset').onclick = async () => {
  if (!input || !output || audition || transfer || $('read-preset').disabled) return;
  const source = input.id;
  const target = output.id;
  const ch = channel();
  const selection = $('preset-part').value;
  const stored = selection === 'bank';
  const profile = selection === 'atrophy';
  let part = selection;
  if (stored) part = {bank:$('preset-bank').value, slot:$('preset-slot').valueAsNumber};
  if (profile) part = {profile:$('atrophy-profile').valueAsNumber};
  const label = stored ? part.bank + String(part.slot).padStart(3, '0') :
    profile ? 'Atrophy ' + part.profile : part;
  $('read-preset').disabled = $('preset-part').disabled = true;
  try {
    const request = requestUbxaPatch(part);
    if (!access.sysexEnabled) {
      const upgraded = await navigator.requestMIDIAccess({sysex:true});
      if (input?.id !== source || output?.id !== target || channel() !== ch) {
        throw new Error('La selección MIDI cambió durante la autorización.');
      }
      access.onstatechange = null;
      access = upgraded;
      access.onstatechange = updatePorts;
      updatePorts();
    }
    if (!access.sysexEnabled || input?.id !== source || output?.id !== target) {
      throw new Error('Comprueba los puertos y el permiso SysEx.');
    }
    $('read-preset').disabled = true;
    transfer = {
      label, stored, profile,
      read:createUbxaPatchReader(part),
      timer:setTimeout(() => endPresetRead('El UB-Xa D no completó la respuesta SysEx.'), 5000)
    };
    $('preset-status').textContent = 'Leyendo el preset ' + label + '…';
    output.send(request);
  } catch (error) {
    endPresetRead('No se pudo leer el preset: ' + error.message);
  }
};

function log(message) {
  const monitor = $('log');
  monitor.textContent = (message + '\n' + monitor.textContent).slice(0, 10000);
}

function show(id, value, source) {
  const control = controls.get(id);
  if (!control) return;
  if (source !== 'SIM') control.value = value;
  control.root.dataset.known = String(value !== null);
  control.root.dataset.source = source;
  control.range.value = value ?? 8192;
  control.dial.style.setProperty('--angle', (-135 + 270 * Number(control.range.value) / 16383) + 'deg');
  control.readout.textContent = value === null ? '—' : value + ' · ' + source;
}

const midi = createEditorMidi({
  onReceive(id, value) {
    const control = controls.get(id);
    if (!control) return;
    show(id, value, 'HW');
    log('RX · ' + control.label + ' = ' + value + ' · canal ' + (channel() + 1));
  },
  onSend(id, value, ch) {
    log('TX · ' + controls.get(id).label + ' = ' + value + ' · canal ' + (ch + 1));
  },
  onError(error) { log('Error MIDI · ' + error.message); }
});

function applyValue(id, value) {
  if (transfer) endPresetRead('Lectura cancelada al editar un parámetro.');
  show(id, value, 'WEB');
  if (value === null) midi.discard(id);
  else midi.queue(id, value);
}

function edit(id, value) {
  applyChanges([[id, value]], 'control:' + id);
}

function resetConnection() {
  if (audition) endAudition('Escucha detenida por un cambio de puerto o canal.', true);
  if (transfer) endPresetRead('Lectura cancelada por un cambio de puerto o canal.');
  clearVariations();
  midi.configure(channel(), output);
  for (const id of controls.keys()) show(id, null, '');
}

function updatePorts() {
  for (const [key, items] of [['in', access.inputs], ['out', access.outputs]]) {
    const select = $(key);
    const previous = select.value;
    select.replaceChildren(new Option('— elegir —', ''));
    for (const port of items.values()) {
      if (port.state === 'connected') select.add(new Option(port.name || port.id, port.id));
    }
    if (Array.from(select.options).some(option => option.value === previous)) select.value = previous;
    select.disabled = false;
  }
  bindPorts();
}

function bindPorts() {
  const nextInput = access.inputs.get($('in').value);
  const nextOutput = access.outputs.get($('out').value);
  if (input !== nextInput || output !== nextOutput) {
    if (input) input.onmidimessage = null;
    input = nextInput;
    output = nextOutput;
    resetConnection();
    if (input) input.onmidimessage = event => {
      const data = event.data;
      if (data[0] === 0xf0) {
        receivePreset(data);
        return;
      }
      if (data.length === 2 && data[0] === (0xc0 | channel())) {
        resetConnection();
        log('RX · cambio de programa · valores pendientes de lectura');
        return;
      }
      midi.receive(data);
    };
  }
  $('read-preset').disabled = !!transfer || !input || !output;
  $('status').textContent = 'Entrada: ' + (input?.name || 'sin seleccionar') +
    ' · Salida: ' + (output?.name || 'sin seleccionar');
}

$('connect').onclick = async () => {
  $('connect').disabled = true;
  try {
    if (!navigator.requestMIDIAccess) throw new Error('Web MIDI requiere un navegador compatible y HTTPS o localhost.');
    access = await navigator.requestMIDIAccess({sysex:false});
    access.onstatechange = updatePorts;
    updatePorts();
  } catch (error) {
    $('status').textContent = error.message;
    $('connect').disabled = false;
  }
};
$('in').onchange = $('out').onchange = bindPorts;
$('channel').onchange = resetConnection;
for (let ch = 1; ch <= 16; ch++) $('channel').add(new Option(String(ch), String(ch - 1)));

function groupPanel(name) {
  if (!groups.has(name)) {
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    const knobs = document.createElement('div');
    heading.textContent = name;
    knobs.className = 'knobs';
    section.append(heading, knobs);
    $('panel').append(section);
    groups.set(name, knobs);
  }
  return groups.get(name);
}

for (const [group, id, name] of PARAMS) {
  const root = document.createElement('div');
  const label = document.createElement('label');
  const dial = document.createElement('div');
  const range = document.createElement('input');
  const readout = document.createElement('output');
  root.className = 'control';
  label.textContent = name;
  dial.className = 'dial';
  dial.setAttribute('aria-hidden', 'true');
  range.type = 'range';
  range.min = 0;
  range.max = 16383;
  range.setAttribute('aria-label', group + ' ' + name);
  label.append(range);
  root.append(dial, label, readout);
  groupPanel(group).append(root);
  controls.set(id, {root, dial, range, readout, group, label: group + ' ' + name});
  show(id, null, '');
  range.oninput = () => edit(id, Number(range.value));
  let drag;
  dial.onpointerdown = event => {
    if (drag || event.button !== 0) return;
    dial.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, y:event.clientY, value:Number(range.value)};
  };
  dial.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const value = drag.value + (drag.y - event.clientY) * (event.shiftKey ? 8 : 100);
    edit(id, Math.max(0, Math.min(16383, Math.round(value))));
  };
  dial.onlostpointercapture = () => { drag = undefined; };
}

$('demo').onclick = () => {
  for (const id of [640, 641]) {
    const value = Math.floor(Math.random() * 16384);
    show(id, value, 'SIM');
    log('SIM · ' + controls.get(id).label + ' = ' + value);
  }
};

const undoStack = [];
const redoStack = [];
const snapshots = {};
let lastEdit;

function updateHistory() {
  $('undo').disabled = undoStack.length === 0;
  $('redo').disabled = redoStack.length === 0;
}

function applyChanges(entries, key) {
  const changes = entries.flatMap(([id, next]) => {
    const previous = controls.get(id).value;
    return previous === next ? [] : [{id, previous, next}];
  });
  if (!changes.length) return;
  const now = performance.now();
  if (key && key === lastEdit?.key && now - lastEdit.time < 300) {
    const batch = undoStack.at(-1);
    for (const change of changes) {
      const first = batch.find(item => item.id === change.id);
      if (first) first.next = change.next;
      else batch.push(change);
    }
  } else {
    undoStack.push(changes);
    if (undoStack.length > 100) undoStack.shift();
  }
  lastEdit = key ? {key, time:now} : undefined;
  redoStack.length = 0;
  for (const {id, next} of changes) applyValue(id, next);
  updateHistory();
}

function replay(from, into, direction) {
  const batch = from.pop();
  if (!batch) return;
  lastEdit = undefined;
  for (const change of batch) applyValue(change.id, change[direction]);
  into.push(batch);
  updateHistory();
}

function knownValues() {
  return [...controls].flatMap(([id, control]) =>
    control.value === null ? [] : [[id, control.value]]);
}

function updateSnapshotButtons() {
  $('apply-a').disabled = !snapshots.a;
  $('apply-b').disabled = !snapshots.b;
  $('morph').disabled = !snapshots.a || !snapshots.b ||
    !snapshots.a.some(([id]) => snapshots.b.some(([other]) => id === other));
}

function clearVariations() {
  undoStack.length = redoStack.length = 0;
  lastEdit = undefined;
  delete snapshots.a;
  delete snapshots.b;
  $('morph').value = 0;
  $('variation-status').textContent = 'La mezcla usa los parámetros presentes en A y B.';
  updateHistory();
  updateSnapshotButtons();
}

$('undo').onclick = () => replay(undoStack, redoStack, 'previous');
$('redo').onclick = () => replay(redoStack, undoStack, 'next');
for (const name of groups.keys()) $('vary-group').add(new Option(name));
$('randomize').onclick = () => {
  const entries = knownValues().filter(([id]) => controls.get(id).group === $('vary-group').value);
  if (!entries.length) {
    $('variation-status').textContent = 'Mueve un mando de esta sección para conocer su valor.';
    return;
  }
  applyChanges(entries.map(([id, value]) => [
    id, Math.max(0, Math.min(16383, value + Math.round((Math.random() * 2 - 1) * 1024)))
  ]));
  $('variation-status').textContent = 'Variación aplicada a ' + $('vary-group').value + '.';
};
for (const slot of ['a', 'b']) {
  $('capture-' + slot).onclick = () => {
    const values = knownValues();
    if (!values.length) {
      $('variation-status').textContent = 'Mueve un control antes de capturar.';
      return;
    }
    snapshots[slot] = values;
    updateSnapshotButtons();
    $('variation-status').textContent = 'Capturado ' + slot.toUpperCase() + ' (' + values.length + ' parámetros).';
  };
  $('apply-' + slot).onclick = () => {
    applyChanges(snapshots[slot]);
    $('morph').value = slot === 'a' ? 0 : 100;
    $('variation-status').textContent = 'Aplicado ' + slot.toUpperCase() + '.';
  };
}
$('morph').oninput = () => {
  const mix = Number($('morph').value) / 100;
  const b = new Map(snapshots.b);
  applyChanges(snapshots.a.filter(([id]) => b.has(id)).map(([id, a]) =>
    [id, Math.round(a + (b.get(id) - a) * mix)]), 'morph');
  $('variation-status').textContent = Math.round(mix * 100) + '% B';
};

const storageKey = 'tamabot-ubxa-patches-v1';
let patches = [];
function patchStatus(message) { $('patch-status').textContent = message; }

function validateValues(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('Valores de sonido no válidos.');
  const entries = Object.entries(values);
  if (!entries.length || entries.some(([id, value]) =>
    String(Number(id)) !== id || !controls.has(Number(id)) || !Number.isInteger(value) || value < 0 || value > 16383
  )) throw new Error('El sonido contiene parámetros o valores no válidos.');
  return values;
}

function refreshPatches() {
  $('patches').replaceChildren(...patches.map((patch, i) => new Option(patch.name, String(i))));
  $('load').disabled = $('export').disabled = patches.length === 0;
}

function addPatch(patch) {
  const updated = [...patches, patch];
  localStorage.setItem(storageKey, JSON.stringify(updated));
  patches = updated;
  refreshPatches();
  $('patches').value = String(patches.length - 1);
}

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  patches = stored.map(patch => ({name:String(patch.name), values:validateValues(patch.values)}));
} catch (error) { patchStatus('No se pudo leer la biblioteca local: ' + error.message); }
refreshPatches();

$('save').onclick = () => {
  try {
    const name = $('patch-name').value.trim();
    if (!name) throw new Error('Escribe un nombre para el sonido.');
    const values = Object.fromEntries(knownValues());
    addPatch({name, values:validateValues(values)});
    patchStatus('Guardado en este navegador: ' + name);
  } catch (error) { patchStatus(error.message); }
};
$('load').onclick = () => {
  const patch = patches[Number($('patches').value)];
  if (!patch) return;
  applyChanges(Object.entries(patch.values).map(([id, value]) => [Number(id), value]));
  patchStatus('Aplicado al editor: ' + patch.name);
};
$('export').onclick = () => {
  const patch = patches[Number($('patches').value)];
  if (!patch) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify({version:1, ...patch}, null, 2)], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = patch.name.replace(/[^\p{L}\p{N}_-]+/gu, '-') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('import').onchange = async () => {
  const file = $('import').files[0];
  if (!file) return;
  try {
    if (file.size > 65536) throw new Error('El archivo de sonido es demasiado grande.');
    const {version, name, values} = JSON.parse(await file.text());
    if (version !== 1 || typeof name !== 'string' || !name.trim() || name.length > 80) throw new Error('Formato de sonido no válido.');
    addPatch({name:name.trim(), values:validateValues(values)});
    patchStatus('Importado a la biblioteca: ' + name);
  } catch (error) { patchStatus(error.message); }
  finally { $('import').value = ''; }
};
