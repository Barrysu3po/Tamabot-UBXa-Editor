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
let activeSequence;
let activeAtrophy;
let readPending = false;

const divisions = ['1/4', '1/8', '1/16', '1/32', '1/4 tresillo', '1/8 tresillo', '1/16 tresillo'];

function selectView(name, focus = false) {
  for (const tab of document.querySelectorAll('[role="tab"]')) {
    const active = tab.id === 'tab-' + name;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    $('view-' + tab.id.slice(4)).hidden = !active;
    if (active && focus) tab.focus();
  }
}
for (const tab of document.querySelectorAll('[role="tab"]')) {
  tab.onclick = () => selectView(tab.id.slice(4));
  tab.onkeydown = event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(tab);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
      (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    selectView(tabs[next].id.slice(4), true);
  };
}

function updateReadButtons(disabled = !input || !output || !!transfer) {
  disabled ||= readPending;
  for (const id of ['read-upper','read-lower','read-bank','read-atrophy']) $(id).disabled = disabled;
}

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
  $('audition-play').disabled = !!transfer || readPending || !activeSequence;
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
function showDump(patch) {
  const sections = patch.sections || {};
  activeSequence = sections.sequence || null;
  activeAtrophy = sections.atrophyValues ? sections : null;
  if (audition) endAudition('Escucha detenida al leer otro preset.', true);
  originalPanning = sections.panning ? [...sections.panning] : null;
  lastDump = patch.dump;
  editedBytes = patch.bytes;
  dumpFirmware = patch.firmware;
  $('download-dump').disabled = false;
  $('download-edited').disabled = true;
  $('dump-edit-status').textContent = 'Los cambios se aplican solo a la copia local.';
  $('sequence-card').hidden = !activeSequence?.steps;
  $('audition-play').disabled = !activeSequence?.steps;
  $('atrophy-editor').hidden = !activeAtrophy;
  $('atrophy-empty').hidden = !!activeAtrophy;
  $('atrophy-info').textContent = sections.atrophyName
    ? 'Nombre detectado: ' + sections.atrophyName
    : activeAtrophy ? 'Datos Atrophy listos para editar.' : 'El volcado no contiene datos Atrophy reconocidos.';
  $('reset-pan').disabled = !originalPanning;
  renderSequence();
  renderAtrophyFields();
  renderPanning();
  refreshDumpFields();
}

function renderSequence() {
  const sequence = activeSequence;
  if (!sequence) { $('step-grid').replaceChildren(); return; }
  $('sequence-info').textContent = sequence.steps + ' pasos · ' + divisions[sequence.division] +
    ' · Gate ' + sequence.gate + '/99 · ' + (sequence.sync ? 'Retrigger' : 'Global');
  const cards = [];
  for (let step = 0; step < sequence.steps; step++) {
    const card = document.createElement('div'); card.className = 'step-card';
    const label = document.createElement('label'); label.htmlFor = 'step-' + step;
    label.innerHTML = '<span>Paso ' + String(step + 1).padStart(2, '0') + '</span><span class="step-kind"></span>';
    const input = document.createElement('input'); input.id = 'step-' + step; input.type = 'text'; input.maxLength = 40;
    input.autocomplete = 'off'; input.setAttribute('aria-label', 'Paso ' + (step + 1) + ', notas MIDI');
    const apply = document.createElement('button'); apply.type = 'button'; apply.textContent = 'Aplicar';
    apply.onclick = () => applySequenceStep(step, input.value);
    input.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); applySequenceStep(step, input.value); } };
    card.append(label, input, apply); cards.push(card);
  }
  $('step-grid').replaceChildren(...cards);
}

const ATROPHY_GROUPS = [
  ['LFO y opciones globales',0,3], ['Osciladores',3,13], ['Filtro',13,26], ['VCA',26,32]
];

function renderAtrophyFields() {
  if (!activeAtrophy) { $('atrophy-fields').replaceChildren(); return; }
  const groups = ATROPHY_GROUPS.map(([title,start,end]) => {
    const section = document.createElement('div'); section.className = 'group-fields';
    const heading = document.createElement('h3'); heading.textContent = title;
    const grid = document.createElement('div'); grid.className = 'field-grid';
    for (let id = start; id < end; id++) {
      const [name,min,max,effect] = ATROPHY_FIELDS[id];
      const card = document.createElement('div'); card.className = 'atrophy-field ' + (effect ? 'confirmed' : 'pending');
      const label = document.createElement('label'); label.htmlFor = 'atrophy-' + id; label.textContent = name;
      const input = document.createElement('input'); input.id = 'atrophy-' + id; input.type = 'number';
      input.min = min; input.max = max; input.step = 1; input.inputMode = 'numeric';
      input.setAttribute('aria-label', name + ', Atrophy');
      input.onchange = () => applyAtrophyField(id, input.valueAsNumber);
      const status = document.createElement('span'); status.className = 'field-status';
      status.textContent = effect ? 'Efecto medido' : 'Efecto pendiente';
      const hint = document.createElement('p'); hint.textContent = effect || 'Parámetro identificado; efecto acústico aún no confirmado.';
      card.append(label, input, status, hint); grid.append(card);
    }
    section.append(heading, grid); return section;
  });
  $('atrophy-fields').replaceChildren(...groups);
}

function renderPanning() {
  if (!activeAtrophy?.panning) { $('pan-grid').replaceChildren(); return; }
  const voices = activeAtrophy.panning.map((_, voice) => {
    const card = document.createElement('div'); card.className = 'pan-voice';
    const label = document.createElement('label'); label.htmlFor = 'pan-' + voice; label.textContent = 'Voz ' + String(voice + 1).padStart(2, '0');
    const input = document.createElement('input'); input.id = 'pan-' + voice; input.type = 'range'; input.min = 0; input.max = 255; input.step = 1;
    input.setAttribute('aria-label', 'Panorama voz ' + (voice + 1));
    const output = document.createElement('output'); output.id = 'pan-value-' + voice;
    input.oninput = () => applyPan(voice, Number(input.value));
    card.append(label, input, output); return card;
  });
  $('pan-grid').replaceChildren(...voices);
}

function refreshDumpFields() {
  if (!editedBytes) return;
  const sections = inspectUbxaSections(editedBytes, dumpFirmware);
  const atrophy = sections || inspectUbxaAtrophy(editedBytes, dumpFirmware);
  if (sections?.sequence) {
    activeSequence = sections.sequence;
    sections.sequence.notes.forEach((notes, step) => {
      const input = $('step-' + step);
      if (input && document.activeElement !== input) input.value = formatUbxaStep(notes);
      const type = input?.parentElement.querySelector('.step-kind');
      if (type) type.textContent = !notes.length ? 'PAUSA' : notes.every(n => n === 127) ? 'LIGADURA' : '';
    });
  }
  if (atrophy?.atrophyValues) {
    activeAtrophy = atrophy;
    atrophy.atrophyValues.forEach((value,id) => { const input = $('atrophy-' + id); if (input && document.activeElement !== input) input.value = value; });
    atrophy.panning.forEach((value,voice) => {
      const input = $('pan-' + voice), readout = $('pan-value-' + voice);
      if (input) input.value = value;
      if (readout) readout.value = readout.textContent = value;
    });
  }
}

function markCopyEdited(message) {
  $('download-edited').disabled = false;
  $('dump-edit-status').textContent = message;
}
function applySequenceStep(step, text) {
  try {
    editedBytes = editUbxaSections(editedBytes, parseUbxaStep(text), step, 0, null);
    refreshDumpFields(); markCopyEdited('Paso ' + (step + 1) + ' aplicado a la copia local.');
  } catch (error) { $('dump-edit-status').textContent = error.message; }
}
function applyAtrophyField(id, value) {
  try {
    editedBytes = editUbxaAtrophy(editedBytes, dumpFirmware, id, value);
    refreshDumpFields(); markCopyEdited('Parámetro Atrophy aplicado a la copia local.');
  } catch (error) { $('dump-edit-status').textContent = error.message; refreshDumpFields(); }
}
function applyPan(voice, pan) {
  try {
    editedBytes = editUbxaSections(editedBytes, null, 0, voice, pan);
    refreshDumpFields(); markCopyEdited('Panorama de la voz ' + (voice + 1) + ' aplicado a la copia.');
  } catch (error) { $('dump-edit-status').textContent = error.message; }
}
$('reset-pan').onclick = () => {
  if (!originalPanning || !editedBytes) return;
  originalPanning.forEach((value, voice) => { editedBytes = editUbxaSections(editedBytes, null, 0, voice, value); });
  refreshDumpFields(); $('dump-edit-status').textContent = 'Panorama original restaurado en la copia.';
};

function downloadDump(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], {type:'application/octet-stream'}));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('download-dump').onclick = () => { if (lastDump) downloadDump(lastDump, 'UB-Xa-D.syx'); };
$('download-edited').onclick = () => {
  try { if (lastDump && editedBytes) downloadDump(encodeUbxaCopy(lastDump, editedBytes), 'UB-Xa-D-editado.syx'); }
  catch (error) { $('dump-edit-status').textContent = error.message; }
};

function endPresetRead(message) {
  if (transfer) clearTimeout(transfer.timer);
  transfer = undefined;
  readPending = false;
  $('audition-play').disabled = !!audition || !activeSequence;
  updateReadButtons();
  $('preset-status').textContent = message;
}

function receivePreset(data) {
  if (!transfer) return;
  try {
    const pending = transfer;
    const patch = pending.read(data);
    if (!patch) return;
    if (patch.values) {
      clearVariations();
      for (const [id, value] of Object.entries(patch.values)) show(Number(id), value, 'HW');
      if (patch.name) $('patch-name').value = patch.name;
    }
    showDump(patch);
    const label = patch.name || pending.label;
    if (pending.stored) log('El volcado del banco se cargó en el editor.');
    log('RX SysEx · ' + label + ' · ' + patch.byteLength + ' bytes');
    endPresetRead((pending.profile ? 'Perfil Atrophy leído: ' : 'Preset leído: ') + label);
  } catch (error) { endPresetRead(error.message); }
}

async function readPatch(part, {stored = false, profile = false} = {}) {
  if (!input || !output || audition || transfer) return;
  const source = input.id, target = output.id, ch = channel();
  const label = stored ? part.bank + String(part.slot).padStart(3, '0') : profile ? 'Atrophy ' + part.profile : part;
  readPending = true;
  $('audition-play').disabled = true;
  updateReadButtons(true);
  try {
    const request = requestUbxaPatch(part);
    if (!access.sysexEnabled) {
      const upgraded = await navigator.requestMIDIAccess({sysex:true});
      if (input?.id !== source || output?.id !== target || channel() !== ch) throw new Error('La selección MIDI cambió durante la autorización.');
      access.onstatechange = null; access = upgraded; access.onstatechange = updatePorts; updatePorts();
    }
    if (!access.sysexEnabled || input?.id !== source || output?.id !== target) throw new Error('Comprueba los puertos y el permiso SysEx.');
    transfer = {label,stored,profile,read:createUbxaPatchReader(part),timer:setTimeout(() => endPresetRead('El UB-Xa D no completó la respuesta SysEx.'),5000)};
    readPending = false;
    $('preset-status').textContent = 'Leyendo ' + label + '…';
    output.send(request);
  } catch (error) { endPresetRead('No se pudo leer: ' + error.message); }
}
$('read-upper').onclick = () => readPatch('Upper');
$('read-lower').onclick = () => readPatch('Lower');
$('read-bank').onclick = () => readPatch({bank:$('preset-bank').value,slot:$('preset-slot').valueAsNumber},{stored:true});
$('read-atrophy').onclick = () => readPatch({profile:Number($('atrophy-profile').value)},{profile:true});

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
  control.range.value = value ?? (control.type === 'enum' ? '' : Math.round((control.min + control.max) / 2));
  if (control.dial) control.dial.style.setProperty('--angle', (-135 + 270 * (Number(control.range.value) - control.min) / Math.max(1,control.max-control.min)) + 'deg');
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
  updateReadButtons();
  $('midi-led').dataset.connected = String(!!input && !!output);
  $('status').replaceChildren($('midi-led'), document.createTextNode('Entrada: ' + (input?.name || 'sin seleccionar') +
    ' · Salida: ' + (output?.name || 'sin seleccionar')));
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
    section.className = 'control-section';
    section.dataset.group = name;
    section.dataset.frontPanel = String(['Control','Oscilador 1','Oscilador 2','Filtro','Envolventes','Modulación'].includes(name));
    knobs.className = 'knobs';
    section.append(heading, knobs);
    $('panel').append(section);
    groups.set(name, knobs);
  }
  return groups.get(name);
}

const allowGlobal = $('allow-global');
const frontPanelIds = new Map([
  ...[0,1,2,3,4,5,6,7,11,12,128,129,130,131,132,133,134,135].map(id=>[id,'Control']),
  ...[512,513,517,518,525,526,535].map(id=>[id,'Oscilador 1']),
  ...[514,515,516,519,520,534,536,537].map(id=>[id,'Oscilador 2']),
  ...[640,641,642,643,644,650,653,664].map(id=>[id,'Filtro']),
  ...[384,385,386,387,388,389,390,391].map(id=>[id,'Envolventes']),
  ...[256,257,258,259,260,261,262].map(id=>[id,'Modulación'])
]);
const frontOrder = ['Control','Oscilador 1','Oscilador 2','Filtro','Envolventes','Modulación'];
const frontRank = new Map(frontOrder.map((name,index)=>[name,index]));
const displayParameters = PARAMS.map(parameter => ({
  ...parameter,
  group: frontPanelIds.get(parameter.id) ||
    (parameter.group === 'Performance' ? 'Rendimiento · extendido' : parameter.group + ' · extendido')
})).sort((a,b) => {
  const rank = parameter => frontRank.has(parameter.group) ? frontRank.get(parameter.group) : 6 + PARAMS.findIndex(item=>item.group===parameter.group);
  return rank(a)-rank(b);
});
for (const parameter of displayParameters) {
  const {group,id,name,min,max,scope,type,options} = parameter;
  const root = document.createElement('div');
  const label = document.createElement('label');
  const dial = type === 'enum' ? null : document.createElement('div');
  const range = document.createElement(type === 'enum' ? 'select' : 'input');
  const readout = document.createElement('output');
  root.className = 'control';
  label.className = 'control-label';
  label.textContent = name;
  if (dial) { dial.className = 'dial'; dial.setAttribute('aria-hidden', 'true'); }
  if (type === 'enum') {
    range.add(new Option('—', ''));
    for (const [value,labelText] of options) range.add(new Option(labelText, String(value)));
    range.className = 'parameter-select';
  } else {
    range.type = 'range'; range.min = min; range.max = max; range.step = 1;
  }
  range.setAttribute('aria-label', group + ' ' + name);
  if (scope === 'global' || scope === 'patch+global') range.disabled = !allowGlobal.checked;
  if (scope === 'patch+global') range.title = 'El manual indica alcance global y de preset; requiere habilitar ajustes globales.';
  label.append(range);
  if (dial) root.append(dial);
  root.append(label, readout);
  groupPanel(group).append(root);
  controls.set(id, {root, dial, range, readout, group, label: group + ' ' + name,min,max,type,scope});
  show(id, null, '');
  range.oninput = () => { if (range.value !== '') edit(id, Number(range.value)); };
  range.onchange = () => { if (range.value !== '') edit(id, Number(range.value)); };
  if (!dial) continue;
  let drag;
  dial.onpointerdown = event => {
    if (drag || event.button !== 0) return;
    dial.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, y:event.clientY, value:Number(range.value)};
  };
  dial.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const span = max - min;
    const precision = event.shiftKey ? .08 : 1;
    const value = drag.value + (drag.y - event.clientY) * span / 100 * precision;
    edit(id, Math.max(min, Math.min(max, Math.round(value))));
  };
  dial.onlostpointercapture = () => { drag = undefined; };
}
allowGlobal.onchange = () => { for (const control of controls.values()) if (control.scope === 'global' || control.scope === 'patch+global') control.range.disabled = !allowGlobal.checked; };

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
    const control = controls.get(id);
    if ((control.scope === 'global' || control.scope === 'patch+global') && !allowGlobal.checked) return [];
    const previous = control.value;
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
    control.value === null || ((control.scope === 'global' || control.scope === 'patch+global') && !allowGlobal.checked)
      ? [] : [[id, control.value]]);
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
  applyChanges(entries.map(([id, value]) => {
    const control = controls.get(id);
    if (control.type === 'enum') {
      const choices = control.range.options.length - 1;
      return [id, Math.floor(Math.random() * choices)];
    }
    const delta = Math.round((Math.random() * 2 - 1) * Math.max(1,(control.max-control.min)*.12));
    return [id, Math.max(control.min, Math.min(control.max, value + delta))];
  }));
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
  if (!entries.length || entries.some(([id, value]) => {
    const control = controls.get(Number(id));
    return String(Number(id)) !== id || !control || !Number.isInteger(value) || value < control.min || value > control.max ||
      (control.type === 'enum' && !control.options.some(([option]) => option === value));
  })) throw new Error('El sonido contiene parámetros o valores fuera de rango.');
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
