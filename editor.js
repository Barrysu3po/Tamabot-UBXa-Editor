'use strict';
const $ = id => document.getElementById(id);
const channel = () => Number($('channel').value);
const controls = new Map();
const groups = new Map();
const matrixSlots = new Map();
let access;
let input;
let output;
const selectedPortIds = {in:'', out:''};
let transfer;
let lastDump;
let lastGlobalsDump;
let currentProgramDump;
let programImportRevision = 0;
let confirmedMpe;
let editedBytes;
let dumpFirmware;
let originalPanning;
let audition;
let bankScan;
let activeSequence;
let activeAtrophy;
let openedAtrophyPreset;
let atrophyAssociationBusy = false;
let readPending = false;
let hardwarePatchAtrophy = false;
let hardwareExpertAtrophy = false;
let hardwareProgramFeedback = false;

const divisions = ['1/4', '1/8', '1/16', '1/32', '1/4 tresillo', '1/8 tresillo', '1/16 tresillo'];

function selectView(name, focus = false) {
  for (const tab of document.querySelectorAll('[role="tab"]')) {
    const active = tab.id === 'tab-' + name;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    $('view-' + tab.id.slice(4)).hidden = !active;
    if (active && focus) tab.focus();
  }
  if (name === 'panel') schedulePanelLayout();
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
  disabled ||= readPending || !!bankScan;
  for (const id of ['read-panel','read-upper','read-lower','read-bank','read-atrophy','read-globals','read-program']) $(id).disabled = disabled;
  $('scan-bank').disabled = disabled || !!bankScan || !bankLibraryReady;
  $('cancel-bank-scan').disabled = !bankScan;
  $('audition-play').disabled = disabled || !!audition || !activeSequence;
  updateMpeControls(disabled || !!audition);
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
  if (audition || transfer || bankScan) return;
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
function setPanelReadout(title, detail, {presetName = false} = {}) {
  $('panel-readout-title').translate = !presetName;
  $('panel-readout-title').textContent = title;
  $('panel-readout-detail').textContent = detail;
}

function showDump(patch) {
  if (patch.bytes?.length === 739) {
    const location = patch.bank ? patch.bank + String(patch.slot).padStart(3, '0') : 'SysEx';
    setPanelReadout(patch.name || 'Sonido activo', location, {presetName:!!patch.name});
  }
  openedAtrophyPreset = patch.id && canAssociateUbxaAtrophy(patch) ? patch : undefined;
  const associated = openedAtrophyPreset && isUbxaAtrophyProfile(patch.atrophyProfile);
  editedBytes = associated ? withUbxaAtrophyProfile(patch.bytes, patch.atrophyProfile) : patch.bytes;
  const sections = associated ? inspectUbxaSections(editedBytes, patch.firmware) : patch.sections || {};
  activeSequence = sections.sequence || null;
  activeAtrophy = sections.atrophyValues ? sections : null;
  if (audition) endAudition('Escucha detenida al leer otro preset.', true);
  originalPanning = sections.panning ? [...sections.panning] : null;
  lastDump = patch.dump;
  dumpFirmware = patch.firmware;
  $('download-dump').disabled = false;
  $('download-edited').disabled = !associated;
  $('copy-panel-sysex').disabled = !hasDesktopPatchLayout(editedBytes, dumpFirmware, lastDump?.[6] === UBXA_D_FILE[6]);
  $('dump-edit-status').textContent = associated ? 'Perfil Atrophy asociado cargado en la copia local.' :
    'Los cambios se aplican solo a la copia local.';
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
  refreshAtrophyTargets(patch.id);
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
    $('atrophy-info').textContent = atrophy.atrophyName
      ? 'Nombre detectado: ' + atrophy.atrophyName : 'Datos Atrophy listos para editar.';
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

function refreshAtrophyTargets(selectedId) {
  const selector = $('atrophy-target');
  const current = selectedId || selector.value;
  const targets = bankLibraryRecords.filter(canAssociateUbxaAtrophy);
  selector.replaceChildren(new Option('— Selecciona un sonido —', ''));
  const copyCounts = new Map();
  for (const patch of targets) {
    const slot = patch.bank + String(patch.slot).padStart(3, '0');
    const count = (copyCounts.get(slot) || 0) + 1;
    copyCounts.set(slot, count);
    const copy = count > 1 ? ' · ' + count : '';
    const option = new Option(slot + ' · ' + patch.name + copy, patch.id);
    option.translate = false;
    selector.add(option);
  }
  selector.value = targets.some(patch => patch.id === current) ? current : '';
  updateAtrophyAssociation();
}

function selectedAtrophyTarget() {
  return bankLibraryRecords.find(patch => patch.id === $('atrophy-target').value && canAssociateUbxaAtrophy(patch));
}

function updateAtrophyAssociation(message) {
  const target = selectedAtrophyTarget();
  $('atrophy-target').disabled = atrophyAssociationBusy || $('atrophy-target').options.length <= 1;
  $('save-atrophy-association').disabled = atrophyAssociationBusy || !target || !activeAtrophy ||
    lastDump?.[6] !== UBXA_D_FILE[6];
  $('remove-atrophy-association').disabled = atrophyAssociationBusy || !target?.atrophyProfile;
  $('atrophy-association-status').textContent = message || (target?.atrophyProfile
    ? 'Este sonido tiene un perfil Atrophy asociado.'
    : 'Guarda el perfil que estás editando para un sonido de la biblioteca.');
}

async function changeAtrophyAssociation(remove) {
  if (atrophyAssociationBusy) return;
  const target = selectedAtrophyTarget();
  const profile = !remove && lastDump?.[6] === UBXA_D_FILE[6]
    ? extractUbxaAtrophyProfile(editedBytes, dumpFirmware) : null;
  if (!target || (!remove && !profile) || (remove && !target.atrophyProfile)) return;
  atrophyAssociationBusy = true;
  updateAtrophyAssociation();
  let status;
  try {
    await UbxaSoundLibrary.setAtrophyProfile(target.id, target.dump, profile);
    const opened = openedAtrophyPreset;
    if (opened?.id === target.id && sameDump(opened.dump, target.dump)) {
      const next = profile || extractUbxaAtrophyProfile(target.bytes, target.firmware);
      editedBytes = withUbxaAtrophyProfile(editedBytes, next);
      originalPanning = next.slice(32, 48);
      refreshDumpFields();
      markCopyEdited(remove ? 'Perfil original recuperado en la copia local.' : 'Perfil Atrophy asociado cargado en la copia local.');
    }
    await refreshBankLibrary($('sysex-patches').value);
    status = remove ? 'Perfil Atrophy desvinculado del sonido.' : 'Perfil Atrophy guardado para este sonido.';
  } catch (error) { status = error.message; }
  finally { atrophyAssociationBusy = false; updateAtrophyAssociation(status); }
}

$('atrophy-target').onchange = () => updateAtrophyAssociation();
$('save-atrophy-association').onclick = () => changeAtrophyAssociation(false);
$('remove-atrophy-association').onclick = () => changeAtrophyAssociation(true);

$('copy-panel-sysex').onclick = () => {
  if ($('copy-panel-sysex').disabled) return;
  const entries = knownValues().filter(([id]) => controls.get(id).scope === 'patch');
  const copy = editUbxaPatchCopy(editedBytes, dumpFirmware, entries);
  if (!copy.changed) {
    $('preset-status').textContent = 'La copia SysEx ya coincide con los valores compatibles del panel.';
    return;
  }
  editedBytes = copy.bytes;
  markCopyEdited('Valores del panel guardados en la copia SysEx.');
  $('preset-status').textContent = 'Copia SysEx actualizada. Puedes exportarla desde Atrophy.';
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

function renderProgramComparison() {
  const parts = currentProgramDump?.program;
  if (!parts) return;
  const differentOnly = $('program-differences-only').checked;
  const rows = [];
  for (const field of PARAMS) {
    const upper = parts.upper.values[field.id];
    const lower = parts.lower.values[field.id];
    if (upper === undefined && lower === undefined) continue;
    if (differentOnly && upper === lower) continue;
    const label = value => field.options.find(([number]) => number === value)?.[1] ?? value ?? '—';
    const row = document.createElement('tr');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = field.group + ' · ' + field.name;
    row.append(heading);
    for (const value of [upper, lower]) {
      const cell = document.createElement('td');
      cell.textContent = label(value);
      row.append(cell);
    }
    rows.push(row);
  }
  $('program-table').tBodies[0].replaceChildren(...rows);
  $('program-table').hidden = !rows.length;
  $('program-no-differences').hidden = !!rows.length;
}

function showProgramDump(result) {
  programImportRevision++;
  currentProgramDump = result;
  $('download-program').disabled = false;
  const parts = result.program;
  $('program-summary').hidden = !parts;
  $('program-details').hidden = !parts;
  if (parts) {
    $('program-upper-name').textContent = parts.upper.name || '—';
    $('program-lower-name').textContent = parts.lower.name || '—';
    renderProgramComparison();
  }
  $('program-status').textContent = parts
    ? 'Programa actual: captura disponible.'
    : 'Volcado descargable. Mapa de programa sin confirmar para este firmware.';
}
$('program-differences-only').onchange = renderProgramComparison;
$('download-program').onclick = () => {
  if (currentProgramDump) downloadDump(currentProgramDump.dump, 'UB-Xa-D-Current-Program.syx');
};
$('import-program').onchange = async () => {
  const field = $('import-program');
  const file = field.files[0];
  if (!file) return;
  const revision = ++programImportRevision;
  field.value = '';
  try {
    if (file.size > 32768) throw new Error('El archivo es demasiado grande para una copia de programa.');
    const bytes = await file.arrayBuffer();
    if (revision !== programImportRevision) return;
    showProgramDump(decodeUbxaCurrentProgramFile(bytes));
  } catch (error) {
    if (revision === programImportRevision) $('program-status').textContent = error.message;
  }
};

function updateMpeControls(busy = readPending || !!transfer || !!bankScan || !!audition) {
  const select = $('mpe-profile');
  select.disabled = busy || !input || output?.state !== 'connected' || !access?.sysexEnabled ||
    channel() !== 0 || !$('allow-global').checked || ![0,1,2].includes(confirmedMpe);
  $('apply-mpe').disabled = select.disabled || !['0','1','2'].includes(select.value) ||
    Number(select.value) === confirmedMpe;
}

$('mpe-profile').onchange = () => updateMpeControls();
$('apply-mpe').onclick = () => {
  updateMpeControls();
  if ($('apply-mpe').disabled) return;
  const expectedMpe = Number($('mpe-profile').value);
  confirmedMpe = undefined;
  updateMpeControls(true);
  $('mpe-status').textContent = 'Comprobando el perfil MPE en el sintetizador…';
  try {
    output.send(encodeNrpn(0, 1165, expectedMpe).flat());
    log('TX · Perfil MPE = ' + expectedMpe + ' · canal 1');
    readPatch('Globals', {expectedMpe});
  } catch (error) {
    $('mpe-status').textContent = 'No se pudo confirmar el perfil MPE. Vuelve a leer los ajustes globales.';
    log('Error MIDI · ' + error.message);
  }
};

function showGlobalsDump(result, expectedMpe) {
  const globals = result.globals?.values;
  hardwareExpertAtrophy = globals?.[912] === 1;
  hardwareProgramFeedback = Boolean((globals?.[1161] & 64) &&
    (globals[1159] === channel() || (globals[1159] === 16 && globals[1157] === channel())));
  updateParameterPermissions();
  confirmedMpe = result.globals?.values[1165];
  $('mpe-profile').value = confirmedMpe === undefined ? '' : String(confirmedMpe);
  $('mpe-status').textContent = expectedMpe === undefined
    ? confirmedMpe === undefined ? 'Perfil MPE sin lectura compatible.' : 'Perfil MPE leído del sintetizador.'
    : confirmedMpe === expectedMpe ? 'Cambio de perfil MPE confirmado por SysEx.'
    : 'El sintetizador respondió con un perfil MPE distinto del solicitado.';
  lastGlobalsDump = result.dump;
  $('download-globals').disabled = false;
  const list = $('globals-values');
  const entries = [];
  if (result.globals) {
    for (const id of [...GLOBAL_NRPN_TESTED, ...GLOBAL_READ_MAP_ONLY]) {
      const value = result.globals.values[id] ?? null;
      show(id, value, value === null ? '' : 'HW');
    }
    if (result.globals.atrophy !== undefined) entries.push(['Perfil Atrophy global', result.globals.atrophy]);
    for (const [id, value] of Object.entries(result.globals.values)) {
      if (id === '1165') continue;
      const field = PARAMS.find(item => item.id === Number(id));
      const label = field.options.find(([number]) => number === value)?.[1];
      entries.push([field.name, label ?? String(value)]);
    }
  }
  list.replaceChildren(...entries.flatMap(([label, value]) => {
    const term = document.createElement('dt'), description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    return [term, description];
  }));
  list.hidden = !entries.length;
  $('globals-status').textContent = entries.length
    ? 'Ajustes globales leídos · firmware ' + result.firmware.join('.')
    : 'Volcado descargable. Mapa global sin confirmar para este firmware.';
}
$('download-globals').onclick = () => {
  if (lastGlobalsDump) downloadDump(lastGlobalsDump, 'UB-Xa-D-Globals.syx');
};

function globalsDifferenceLabel(offset, firmware) {
  if (firmware.join('.') !== '0.3.124') return '';
  if (offset === 11) return 'Perfil Atrophy global';
  const id = Object.keys(GLOBAL_FIELDS_03124).find(id => GLOBAL_FIELDS_03124[id][0] === offset);
  return PARAMS.find(item => item.id === Number(id))?.name || '';
}

let globalsComparison = 0;
async function compareGlobalsCopies() {
  const revision = ++globalsComparison;
  const previous = $('globals-previous').files[0];
  const next = $('globals-next').files[0];
  const table = $('globals-differences');
  const status = $('globals-compare-status');
  table.hidden = true;
  if (!previous || !next) {
    status.textContent = 'Elige dos copias Globals para compararlas.';
    return;
  }
  try {
    if ([previous, next].some(file => file.size > 4096)) throw new Error('El archivo es demasiado grande para una copia Globals.');
    const [before, after] = await Promise.all([previous.arrayBuffer(), next.arrayBuffer()]);
    if (revision !== globalsComparison) return;
    const {firmware, differences} = compareUbxaGlobalsFiles(before, after);
    const rows = differences.map(({offset, previous, next}) => {
      const row = document.createElement('tr');
      for (const value of [offset, globalsDifferenceLabel(offset, firmware) || '—', previous, next]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      return row;
    });
    table.tBodies[0].replaceChildren(...rows);
    table.hidden = !rows.length;
    status.textContent = rows.length ? 'Diferencias detectadas: ' + rows.length : 'Las copias son idénticas.';
  } catch (error) {
    if (revision === globalsComparison) status.textContent = error.message;
  }
}
$('globals-previous').onchange = $('globals-next').onchange = compareGlobalsCopies;

function endPresetRead(message) {
  if (transfer?.expectedMpe !== undefined && confirmedMpe === undefined) $('mpe-status').textContent = 'No se pudo confirmar el perfil MPE. Vuelve a leer los ajustes globales.';
  if (transfer) {
    clearTimeout(transfer.timer);
    clearTimeout(transfer.requestTimer);
  }
  transfer = undefined;
  readPending = false;
  $('audition-play').disabled = !!audition || !activeSequence;
  updateReadButtons();
  $('preset-status').textContent = message;
}

function setBankProgress(completed, bank) {
  $('bank-progress').value = completed;
  $('bank-progress-label').textContent = completed + ' / 128' + (bank ? ' · Banco ' + bank : '');
}

function sameDump(left, right) {
  return left && right && left.length === right.length && left.every((value,index) => value === right[index]);
}

async function storeBankPatch(patch, bank, slot, {preserveExisting = false} = {}) {
  const baseId = bank + '-' + String(slot).padStart(3, '0');
  let id = patch.id || baseId;
  let prior = await UbxaSoundLibrary.get(id);
  const differentProfile = prior?.atrophyProfile && patch.atrophyProfile &&
    !sameDump(prior.atrophyProfile, patch.atrophyProfile);
  if (prior && ((preserveExisting && differentProfile) ||
      ((preserveExisting || prior.atrophyProfile) && !sameDump(prior.dump, patch.dump)))) {
    const existing = (await UbxaSoundLibrary.getAll()).find(record => record.bank === bank && record.slot === slot &&
      sameDump(record.dump, patch.dump) &&
      (!patch.atrophyProfile || !record.atrophyProfile || sameDump(record.atrophyProfile, patch.atrophyProfile)));
    if (existing) { id = existing.id; prior = existing; }
    else {
      id = baseId + '~' + Date.now();
      while (await UbxaSoundLibrary.get(id)) id += 'x';
      prior = null;
    }
  }
  return UbxaSoundLibrary.put({
      id, bank, slot,
    name:prior?.name || patch.name || bank + String(slot).padStart(3, '0'),
    presetName:patch.presetName || patch.name || '',
    firmware:patch.firmware,
    byteLength:patch.byteLength,
    bytes:patch.bytes,
    dump:patch.dump,
    values:patch.values,
    sections:patch.sections,
    atrophyProfile:patch.atrophyProfile ?? (sameDump(prior?.dump, patch.dump) ? prior.atrophyProfile : undefined)
  });
}

async function refreshBankLibrary(selectId) {
  try {
    bankLibraryRecords = await UbxaSoundLibrary.getAll();
    bankLibraryReady = true;
    const requested = selectId && bankLibraryRecords.find(patch => patch.id === selectId);
    if (requested && requested.bank !== $('library-bank').value) {
      $('library-bank').value = requested.bank;
      $('sysex-search').value = '';
      bankSlots.scrollTop = 0;
    }
    renderBankLibraryRecords(selectId);
    refreshAtrophyTargets();
    if (lcdPicker.open) renderLcdPresets();
    return bankLibraryRecords;
  } catch (error) {
    bankLibraryReady = false;
    updateReadButtons();
    $('sysex-library-status').textContent = 'No se pudo abrir la biblioteca de sonidos: ' + error.message;
    return [];
  }
}

const bankButtons = [...document.querySelectorAll('[data-library-bank]')];
const bankSlots = $('bank-slots');
const bankCopySelect = $('sysex-patches');
let bankLibraryRecords = [];
let bankLibraryReady = false;

function bankPosition(bank, slot) {
  return bank + String(slot).padStart(3, '0');
}

function renderBankLibraryRecords(selectId = bankCopySelect.value) {
  const bank = $('library-bank').value;
  const query = $('sysex-search').value.trim().toLocaleLowerCase();
  const byBank = new Map(bankButtons.map(button => [button.dataset.libraryBank, new Map()]));
  for (const patch of bankLibraryRecords) {
    const slots = byBank.get(patch.bank);
    if (!slots) continue;
    if (!slots.has(patch.slot)) slots.set(patch.slot, []);
    slots.get(patch.slot).push(patch);
  }
  for (const button of bankButtons) {
    const name = button.dataset.libraryBank;
    button.setAttribute('aria-pressed', String(name === bank));
    button.querySelector('span').textContent = byBank.get(name).size + ' / 128';
  }
  $('bank-current').textContent = bank;
  $('bank-catalog-title').firstElementChild.textContent = query ? 'Resultados' : 'Banco';
  $('bank-current').hidden = Boolean(query);
  bankSlots.toggleAttribute('data-searching', Boolean(query));

  const entries = [];
  if (query) {
    for (const [letter, slots] of byBank) {
      for (const [slot, copies] of slots) {
        const match = copies.find(patch =>
          [bankPosition(letter, slot), patch.name, patch.presetName].join(' ').toLocaleLowerCase().includes(query));
        if (match) entries.push({bank:letter, slot, copies, match});
      }
    }
  } else {
    for (let slot = 1; slot <= 128; slot++) entries.push({bank, slot, copies:byBank.get(bank).get(slot) || []});
  }
  $('bank-search-empty').hidden = !query || entries.length > 0;
  const fragment = document.createDocumentFragment();
  for (const entry of entries) {
    const {bank, slot, copies, match} = entry;
    const position = bankPosition(bank, slot);
    const button = document.createElement('button');
    const code = document.createElement('span');
    const name = document.createElement('span');
    button.type = 'button';
    button.className = 'bank-slot';
    button.dataset.position = position;
    button.disabled = !copies.length;
    button.setAttribute('aria-pressed', 'false');
    code.className = 'bank-slot-code';
    code.textContent = position;
    name.className = 'bank-slot-name';
    const displayed = match || copies[0];
    name.textContent = displayed?.name || 'Sin copia';
    if (displayed) {
      name.translate = false;
      name.title = displayed.name;
      button.addEventListener('click', () => showBankCopies(copies, displayed.id));
    }
    button.append(code, name);
    if (copies.length > 1) {
      const count = document.createElement('small');
      count.textContent = '+' + (copies.length - 1);
      button.append(count);
    }
    fragment.append(button);
  }
  bankSlots.replaceChildren(fragment);
  const selected = entries.find(entry => entry.copies.some(patch => patch.id === selectId));
  showBankCopies(selected?.copies || [], selectId);
}

function showBankCopies(copies, selectId) {
  bankCopySelect.replaceChildren(...copies.map(patch => new Option(patch.name, patch.id)));
  if (copies.some(patch => patch.id === selectId)) bankCopySelect.value = selectId;
  $('bank-copy-field').hidden = copies.length < 2;
  updateBankLibraryButtons();
}

function updateBankLibraryButtons() {
  const selected = selectedSysExPatch();
  const position = selected ? bankPosition(selected.bank, selected.slot) : '';
  $('bank-detail-empty').hidden = Boolean(selected);
  $('bank-detail-fields').hidden = !selected;
  $('bank-selected-position').textContent = position;
  $('bank-original-name').textContent = selected?.presetName || selected?.name || '';
  $('bank-firmware').textContent = selected?.firmware?.join('.') || '';
  for (const id of ['rename-sysex','open-sysex','export-sysex','delete-sysex']) $(id).disabled = !selected;
  $('export-library').disabled = bankLibraryRecords.length === 0;
  if (document.activeElement !== $('sysex-name')) $('sysex-name').value = selected?.name || '';
  const available = [...bankSlots.children].filter(button => !button.disabled);
  const current = available.find(button => button.dataset.position === position);
  for (const button of available) {
    button.tabIndex = button === (current || available[0]) ? 0 : -1;
    button.setAttribute('aria-pressed', String(button === current));
  }
}

bankSlots.onkeydown = event => {
  const tiles = [...bankSlots.children];
  const index = tiles.indexOf(event.target);
  if (index < 0) return;
  const style = getComputedStyle(bankSlots);
  const columns = Number(style.getPropertyValue('--slot-columns'));
  const searching = bankSlots.hasAttribute('data-searching');
  const offsets = searching
    ? {ArrowLeft:-1, ArrowRight:1, ArrowUp:-columns, ArrowDown:columns}
    : {ArrowLeft:-128 / columns, ArrowRight:128 / columns, ArrowUp:-1, ArrowDown:1};
  const offset = offsets[event.key];
  let next;
  if (event.key === 'Home') next = tiles.find(tile => !tile.disabled);
  else if (event.key === 'End') next = tiles.findLast(tile => !tile.disabled);
  else if (offset) {
    for (let cursor = index + offset; tiles[cursor]; cursor += offset) {
      if (!tiles[cursor].disabled) { next = tiles[cursor]; break; }
    }
  } else return;
  event.preventDefault();
  if (next) {
    for (const tile of tiles) tile.tabIndex = tile === next ? 0 : -1;
    next.focus();
  }
};

for (const button of bankButtons) {
  button.onclick = () => {
    $('library-bank').value = button.dataset.libraryBank;
    $('sysex-search').value = '';
    bankSlots.scrollTop = 0;
    renderBankLibraryRecords();
  };
}
bankCopySelect.onchange = updateBankLibraryButtons;
$('sysex-search').oninput = () => {
  bankSlots.scrollTop = 0;
  renderBankLibraryRecords();
};

const lcdPicker = $('lcd-preset-picker');
const lcdSearch = $('lcd-preset-search');

function renderLcdPresets() {
  const query = lcdSearch.value.trim().toLocaleLowerCase();
  const positions = new Map();
  for (const patch of bankLibraryRecords) {
    const position = bankPosition(patch.bank, patch.slot);
    if (!positions.has(position) || patch.id === patch.bank + '-' + position.slice(1)) positions.set(position, patch);
  }
  const options = [];
  for (const [position, patch] of positions) {
    const name = input && output ? patch.presetName || patch.name : patch.name;
    if (query && ![position, name, patch.name].join(' ').toLocaleLowerCase().includes(query)) continue;
    const button = document.createElement('button');
    const code = document.createElement('span');
    const title = document.createElement('span');
    button.type = 'button';
    code.textContent = position;
    title.textContent = name;
    title.translate = false;
    button.append(code, title);
    button.onclick = () => selectLcdPreset(patch);
    options.push(button);
  }
  $('lcd-preset-mode').textContent = input && output
    ? 'Activa la posición guardada en el UB-Xa D y lee Upper.'
    : input || output ? 'Selecciona la entrada y la salida MIDI del UB-Xa D.' : 'Sin conexión MIDI: abre una copia local.';
  $('lcd-preset-list').replaceChildren(...options);
  $('lcd-preset-empty').hidden = options.length > 0;
  $('lcd-preset-empty').textContent = query ? 'No hay coincidencias' : 'Biblioteca SysEx vacía';
}

function selectLcdPreset(patch) {
  lcdPicker.open = false;
  lcdPicker.querySelector('summary').focus();
  if (transfer || readPending || bankScan || audition) {
    $('preset-status').textContent = 'Termina la lectura o escucha MIDI antes de cambiar de sonido.';
    return;
  }
  if (!input && !output) {
    openLocalSysExPatch(patch);
    $('preset-status').textContent = 'Copia abierta en el editor. No se ha enviado ningún valor MIDI.';
    return;
  }
  if (!input || !output) {
    $('preset-status').textContent = 'Selecciona la entrada y la salida MIDI del UB-Xa D.';
    return;
  }
  void readPatch('Upper', {recall:patch});
}

lcdPicker.addEventListener('toggle', () => {
  if (!lcdPicker.open) return;
  renderLcdPresets();
  lcdSearch.focus();
});
lcdSearch.oninput = renderLcdPresets;
lcdPicker.addEventListener('keydown', event => {
  if (event.key === 'Escape' && lcdPicker.open) {
    event.preventDefault();
    lcdPicker.open = false;
    lcdPicker.querySelector('summary').focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (lcdPicker.open && !lcdPicker.contains(event.target)) lcdPicker.open = false;
});

function finishBankScan(message) {
  if (!bankScan) return;
  const scan = bankScan;
  if (scan.timer) clearTimeout(scan.timer);
  bankScan = undefined;
  updateReadButtons();
  $('sysex-library-status').textContent = message ||
    'Banco ' + scan.bank + ': ' + scan.received + ' posiciones leídas ahora; ' + scan.skipped + ' ya estaban guardadas (' + scan.completed + ' / 128).';
  refreshBankLibrary();
}

function requestNextBankSlot(scan, slot) {
  while (slot <= 128 && !scan.refreshSaved && scan.existing.has(slot)) {
    scan.completed++;
    scan.skipped++;
    slot++;
  }
  setBankProgress(scan.completed, scan.bank);
  if (slot > 128) return finishBankScan();
  scan.slot = slot;
  scan.timer = setTimeout(() => {
    if (bankScan === scan) readPatch({bank:scan.bank,slot},{stored:true,scan});
  }, 90);
}

function cancelBankScan({disconnected = false} = {}) {
  if (!bankScan) return;
  const scan = bankScan;
  if (scan.timer) clearTimeout(scan.timer);
  if (transfer?.scan) endPresetRead('Lectura del banco cancelada.');
  if (readPending && !transfer) readPending = false;
  bankScan = undefined;
  updateReadButtons();
  $('sysex-library-status').textContent = disconnected
    ? 'Se desconectó el MIDI durante la lectura del banco ' + scan.bank + ' (' + scan.completed + ' / 128). Vuelve a conectar y pulsa Leer banco completo para continuar.'
    : 'Lectura cancelada en ' + scan.completed + ' / 128 posiciones. Se guardaron ' + scan.received + ' sonidos en esta sesión; ' + scan.skipped + ' ya estaban guardados.';
  refreshBankLibrary();
}
$('cancel-bank-scan').onclick = cancelBankScan;
$('scan-bank').onclick = async () => {
  if (!input || !output || bankScan || transfer || audition || readPending) return;
  const bank = $('library-bank').value;
  const source = input.id, target = output.id, ch = channel();
  readPending = true;
  updateReadButtons();
  try {
    if (!access.sysexEnabled) {
      const upgraded = await navigator.requestMIDIAccess({sysex:true});
      if (input?.id !== source || output?.id !== target || channel() !== ch) throw new Error('La selección MIDI cambió durante la autorización.');
      access.onstatechange = null; access = upgraded; access.onstatechange = updatePorts; updatePorts();
    }
    if (!access.sysexEnabled || input?.id !== source || output?.id !== target) throw new Error('Comprueba los puertos y el permiso SysEx.');
    const saved = await UbxaSoundLibrary.getAll();
    if (input?.id !== source || output?.id !== target || channel() !== ch) throw new Error('La selección MIDI cambió antes de iniciar la lectura.');
    const existing = new Set(saved.filter(patch => patch.bank === bank).map(patch => patch.slot));
    bankScan = {bank, completed:0, received:0, skipped:0, slot:1, timer:undefined,
      existing,refreshSaved:$('refresh-saved-bank').checked};
    $('sysex-library-status').textContent = 'Preparando lectura del banco ' + bank + '…';
    updateReadButtons();
    setBankProgress(0, bank);
    requestNextBankSlot(bankScan, 1);
  } catch (error) { $('sysex-library-status').textContent = 'No se inició el escaneo: ' + error.message; }
  finally { readPending = false; updateReadButtons(); }
};

async function receivePreset(data) {
  if (!transfer) return;
  const pending = transfer;
  if (pending.done || pending.requestTimer !== undefined) return;
  function finishRead(message) {
    const [next, ...followup] = pending.followup || [];
    endPresetRead(pending.panelRead && !next ? 'Lectura del panel completada.' : message);
    if (next) void readPatch(next, {panelRead:true, followup});
  }
  try {
    const patch = pending.read(data);
    if (!patch) return;
    pending.done = true;
    if (pending.scan) {
      await storeBankPatch(patch, pending.bank, pending.slot);
      const scan = pending.scanState;
      if (transfer !== pending || bankScan !== scan) {
        refreshBankLibrary();
        return;
      }
      scan.completed++;
      scan.received++;
      setBankProgress(scan.completed, scan.bank);
      endPresetRead('Leído ' + pending.bank + String(pending.slot).padStart(3, '0') + ' · ' + patch.name);
      requestNextBankSlot(bankScan, pending.slot + 1);
      return;
    }
    if (pending.label === 'Current Program') {
      showProgramDump(patch);
      if (patch.program) updateHardwarePatchAtrophy(patch.bytes.subarray(0, 739), patch.firmware);
      else updateHardwarePatchAtrophy();
      for (const id of PATCH_ATROPHY_NRPN_TESTED) {
        const value = patch.program?.upper.values[id] ?? null;
        show(id, value, value === null ? '' : 'HW');
      }
      for (const id of PROGRAM_NRPN_TESTED) {
        const value = patch.program?.values?.[id] ?? null;
        show(id, value, value === null ? '' : 'HW');
      }
      log('RX SysEx · Current Program · ' + patch.byteLength + ' bytes');
      finishRead('Lectura del programa actual completada.');
      return;
    }
    if (pending.label === 'Globals') {
      showGlobalsDump(patch, pending.expectedMpe);
      log('RX SysEx · Globals · ' + patch.byteLength + ' bytes');
      finishRead('Lectura de ajustes globales completada.');
      return;
    }
    if (pending.label === 'Upper') updateHardwarePatchAtrophy(patch.bytes, patch.firmware);
    if (pending.stored) updateHardwarePatchAtrophy();
    if (patch.values) {
      showPatchValues(patch.values, 'HW');
      if (patch.name) $('patch-name').value = patch.name;
    }
    if (pending.stored) {
      patch.bank = pending.bank;
      patch.slot = pending.slot;
      const saved = await storeBankPatch(patch, pending.bank, pending.slot);
      if (transfer !== pending) { refreshBankLibrary(); return; }
      await refreshBankLibrary(saved.id);
      if (transfer !== pending) return;
      showDump(saved);
    } else {
      showDump(patch);
    }
    if (pending.recall) {
      const expected = pending.recall;
      const position = bankPosition(expected.bank, expected.slot);
      const name = patch.name || 'Upper';
      const originalName = expected.presetName || expected.name;
      const exact = sameDump(expected.bytes, patch.bytes);
      const agrees = exact || name === originalName;
      setPanelReadout(name, agrees ? position + ' · Upper' : 'Upper', {presetName:!!patch.name});
      log('RX SysEx · Upper · ' + patch.byteLength + ' bytes');
      endPresetRead(agrees ? 'Upper leído tras solicitar ' + position + ' · ' + name
        : 'No se confirmó ' + position + '. Upper devolvió ' + name + '. Comprueba Program Change Rx y el canal MIDI.');
      return;
    }
    const label = patch.name || pending.label;
    if (pending.stored) log('El volcado completo se guardó en la biblioteca local.');
    log('RX SysEx · ' + label + ' · ' + patch.byteLength + ' bytes');
    finishRead((pending.profile ? 'Perfil Atrophy leído: ' : pending.stored ? 'Preset guardado en la biblioteca: ' : 'Preset leído: ') + label);
  } catch (error) {
    if (transfer !== pending) return;
    endPresetRead(error.message);
    if (pending.scan && bankScan === pending.scanState) finishBankScan('Lectura detenida en ' + pending.bank + String(pending.slot).padStart(3, '0') + ': ' + error.message + '. Los sonidos anteriores se conservaron.');
  }
}

async function readPatch(part, {stored = false, profile = false, scan = false, expectedMpe, recall, panelRead = false, followup = []} = {}) {
  if (!input || !output || audition || transfer || readPending) return;
  const source = input.id, target = output.id, ch = channel();
  const label = stored ? part.bank + String(part.slot).padStart(3, '0') : profile ? 'Atrophy ' + part.profile : part;
  readPending = true;
  $('audition-play').disabled = true;
  updateReadButtons(true);
  try {
    const request = requestUbxaPatch(part);
    if (!access.sysexEnabled) {
      const upgraded = await navigator.requestMIDIAccess({sysex:true});
      if (scan && bankScan !== scan) return;
      if (input?.id !== source || output?.id !== target || channel() !== ch) throw new Error('La selección MIDI cambió durante la autorización.');
      access.onstatechange = null; access = upgraded; access.onstatechange = updatePorts; updatePorts();
    }
    if (!access.sysexEnabled || input?.id !== source || output?.id !== target || channel() !== ch) throw new Error('Comprueba los puertos y el permiso SysEx.');
    if (scan && bankScan !== scan) return;
    transfer = {label,stored,profile,expectedMpe,recall,panelRead,followup,scan:!!scan,scanState:scan || undefined,bank:part.bank,slot:part.slot,
      read:createUbxaPatchReader(part),timer:setTimeout(() => {
        const timedOut = transfer;
        endPresetRead('El UB-Xa D no completó la respuesta SysEx.');
        if (timedOut?.scan) finishBankScan('Lectura detenida en ' + timedOut.bank + String(timedOut.slot).padStart(3, '0') + ': no llegó la respuesta SysEx. Los sonidos anteriores se conservaron.');
      },5000)};
    readPending = false;
    $('preset-status').textContent = 'Leyendo ' + label + '…';
    const delay = recall ? 180 : panelRead && part !== 'Upper' ? 95 : 0;
    if (delay) {
      const pending = transfer;
      pending.requestTimer = setTimeout(() => {
        if (transfer !== pending) return;
        pending.requestTimer = undefined;
        try { output.send(request); }
        catch (error) { endPresetRead('No se pudo leer: ' + error.message); }
      }, delay);
    } else output.send(request);
    if (recall) {
      const position = bankPosition(recall.bank, recall.slot);
      midi.configure(ch, output);
      output.send(encodeUbxaProgramChange(ch, recall.bank, recall.slot));
      updateHardwarePatchAtrophy();
      showPatchValues({}, '');
      setPanelReadout(position, 'Leyendo Upper…');
      log('TX · cambio de programa · ' + position + ' · canal ' + (ch + 1));
    }
  } catch (error) {
    if (scan && bankScan !== scan) return;
    if (expectedMpe !== undefined) $('mpe-status').textContent = 'No se pudo confirmar el perfil MPE. Vuelve a leer los ajustes globales.';
    endPresetRead('No se pudo leer: ' + error.message);
    if (scan) finishBankScan('Lectura detenida: ' + error.message + '. Los sonidos anteriores se conservaron.');
  }
}
$('read-panel').onclick = () => readPatch('Upper', {panelRead:true, followup:['Current Program', 'Globals']});
$('read-program').onclick = () => readPatch('Current Program');
$('read-globals').onclick = () => readPatch('Globals');
$('read-upper').onclick = () => readPatch('Upper');
$('read-lower').onclick = () => readPatch('Lower');
$('read-bank').onclick = () => readPatch({bank:$('preset-bank').value,slot:$('preset-slot').valueAsNumber},{stored:true});
$('read-atrophy').onclick = () => readPatch({profile:Number($('atrophy-profile').value)},{profile:true});

function log(message) {
  const monitor = $('log');
  monitor.textContent = (message + '\n' + monitor.textContent).slice(0, 10000);
}

function showPatchValues(values, source) {
  clearVariations();
  for (const [id, control] of controls) {
    if (control.scope === 'patch' || control.scope === 'program' || control.scope === 'patch+global' || Object.hasOwn(values, id)) {
      const value = values[id] ?? null;
      show(id, value, value === null ? '' : source);
    }
  }
}

function showPanelSwitches(control, value) {
  for (const {button, selected, requiresValue} of control.switches) {
    button.disabled = control.range.disabled || (requiresValue && value === null);
    if (selected) {
      button.setAttribute('aria-pressed', value === null ? 'mixed' : String(selected(value)));
    }
  }
}

function show(id, value, source) {
  const control = controls.get(id);
  if (!control) return;
  if (source !== 'SIM') control.value = value;
  control.root.dataset.known = String(value !== null);
  control.root.dataset.source = source;
  control.range.value = value ?? (control.type === 'enum' ? '' : Math.round((control.min + control.max) / 2));
  if (control.dial) {
    const ratio = (Number(control.range.value) - control.min) / Math.max(1, control.max - control.min);
    const angle = -135 + Math.max(0, Math.min(1, ratio)) * 270;
    control.dial.style.setProperty('--angle', angle + 'deg');
  }
  showPanelSwitches(control, value);
  const label = control.switches.length && control.options.find(([number]) => number === value)?.[1];
  control.readout.textContent = value === null ? '—' : (label || value) + ' · ' + source;
}

const midi = createEditorMidi({
  onReceive(id, value) {
    const control = controls.get(id);
    if (!control) return;
    if (id === 912) {
      hardwareExpertAtrophy = value === 1;
      updateParameterPermissions();
    }
    if ([1157, 1159, 1161].includes(id)) {
      hardwareProgramFeedback = false;
      updateParameterPermissions();
    }
    show(id, value, 'HW');
    setPanelReadout(control.label, String(value) + ' · HW');
    log('RX · ' + control.label + ' = ' + value + ' · canal ' + (channel() + 1));
  },
  onSend(id, value, ch) {
    log('TX · ' + controls.get(id).label + ' = ' + value + ' · canal ' + (ch + 1));
  },
  onError(error) { log('Error MIDI · ' + error.message); }
});

function applyValue(id, value) {
  if (parameterWriteBlocked(controls.get(id))) return;
  if (id === 912 && output) {
    hardwareExpertAtrophy = false;
    updateParameterPermissions();
  }
  if ([1157, 1159, 1161].includes(id) && output) {
    hardwareProgramFeedback = false;
    updateParameterPermissions();
  }
  if (value !== null && !canApplyLiveParameter(id, value)) {
    if (!output) show(id, value, 'LIB');
    return;
  }
  if (bankScan) cancelBankScan();
  if (transfer) endPresetRead('Lectura cancelada al editar un parámetro.');
  show(id, value, 'WEB');
  setPanelReadout(controls.get(id).label, value === null ? '—' : value + ' · WEB');
  if (value === null) midi.discard(id);
  else midi.queue(id, value);
}

function edit(id, value) {
  applyChanges([[id, value]], 'control:' + id);
}

function resetConnection({disconnected = false} = {}) {
  setPanelReadout('UB-Xa D', 'Sin lectura de preset');
  confirmedMpe = undefined;
  hardwareExpertAtrophy = false;
  hardwareProgramFeedback = false;
  updateHardwarePatchAtrophy();
  $('mpe-profile').value = '';
  $('mpe-status').textContent = 'Lee los ajustes globales para ver el perfil actual.';
  if (bankScan) cancelBankScan({disconnected});
  if (audition) endAudition('Escucha detenida por un cambio de puerto o canal.', true);
  if (transfer) endPresetRead('Lectura cancelada por un cambio de puerto o canal.');
  clearVariations();
  midi.configure(channel(), output);
  for (const id of controls.keys()) show(id, null, '');
}

function updatePorts() {
  for (const [key, items] of [['in', access.inputs], ['out', access.outputs]]) {
    const select = $(key);
    const previous = selectedPortIds[key] || select.value;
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
    const disconnected = (input && !nextInput && selectedPortIds.in && access.inputs.get(selectedPortIds.in)?.state !== 'connected') ||
      (output && !nextOutput && selectedPortIds.out && access.outputs.get(selectedPortIds.out)?.state !== 'connected');
    if (input) input.onmidimessage = null;
    input = nextInput;
    output = nextOutput;
    resetConnection({disconnected});
    if (input) input.onmidimessage = event => {
      const data = event.data;
      if (data[0] === 0xf0) {
        receivePreset(data);
        return;
      }
      if (data.length === 2 && data[0] === (0xc0 | channel())) {
        if (transfer?.recall && data[1] === transfer.recall.slot - 1) return;
        resetConnection();
        log('RX · cambio de programa · valores pendientes de lectura');
        return;
      }
      midi.receive(data);
    };
  }
  updateReadButtons();
  if (lcdPicker.open) renderLcdPresets();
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
for (const key of ['in', 'out']) {
  $(key).onchange = () => {
    selectedPortIds[key] = $(key).value;
    bindPorts();
  };
}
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
    knobs.className = name.startsWith('Matriz de modulación') ? 'knobs matrix-slots' : 'knobs';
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
$('parameter-validation').addEventListener('toggle', event => {
  const body = $('parameter-validation-rows');
  if (!event.target.open || body.childElementCount) return;
  const rows = [...PARAMS].sort((a, b) => a.id - b.id).map(parameter => {
    const {evidence, feedback, rangeNote} = parameterValidation(parameter.id);
    const row = document.createElement('tr');
    const address = document.createElement('th');
    address.scope = 'row';
    address.textContent = parameter.id;
    const name = document.createElement('td');
    name.textContent = parameter.name;
    const group = document.createElement('small');
    group.textContent = parameter.group;
    name.append(group);
    const proof = document.createElement('td');
    proof.textContent = evidence;
    if (rangeNote) {
      const note = document.createElement('small');
      note.textContent = rangeNote;
      proof.append(note);
    }
    const result = document.createElement('td');
    result.textContent = feedback;
    row.append(address, name, proof, result);
    return row;
  });
  body.replaceChildren(...rows);
});
for (const parameter of displayParameters) {
  const {group,id,name,min,max,scope,type,options} = parameter;
  if (id === 1165) continue;
  const root = document.createElement('div');
  const label = document.createElement('label');
  const isMatrixParameter = group.startsWith('Matriz de modulación');
  const isMatrixAmount = isMatrixParameter && id >= 768 && id <= 775;
  const switchBits = PANEL_SWITCH_BITS.get(id);
  const waveformButtons = id === 518 || id === 520;
  const cycle = id === 133 || id === 262 || id === 519;
  const binary = type === 'enum' && options.length === 2 && options[0][0] === 0 && options[1][0] === 1;
  const dial = type === 'enum' || isMatrixAmount || switchBits ? null : document.createElement('div');
  const switches = [];
  const range = document.createElement(type === 'enum' ? 'select' : 'input');
  const readout = document.createElement('output');
  root.className = 'control';
  root.title = parameterValidation(id).evidence;
  label.className = 'control-label';
  if (group === 'Ajustes globales · extendido') {
    const title = document.createElement('span');
    title.textContent = name;
    label.append(title);
  } else {
    label.textContent = name;
  }
  if (dial) { dial.className = 'dial'; dial.setAttribute('aria-hidden', 'true'); }
  if (type === 'enum') {
    range.add(new Option('—', ''));
    for (const [value,labelText] of options) {
      const option = new Option(labelText, String(value));
      option.disabled = !canApplyLiveParameter(id, value);
      range.add(option);
    }
    range.className = 'parameter-select';
  } else {
    range.type = 'range'; range.min = min; range.max = max; range.step = 1;
  }
  range.setAttribute('aria-label', group + ' ' + name);
  range.disabled = parameterWriteBlocked(parameter);
  if (GLOBAL_READ_MAP_ONLY.has(id)) range.title = 'Disponible para lectura desde el editor.';
  if (scope === 'patch+global') range.title = 'La edición MIDI de los mandos de Atrophy requiere Atrophy del preset, modo avanzado y Program Change Tx en el canal del editor.';
  if (isMatrixDestination(id)) range.title = 'Envío MIDI disponible para destinos 0–33.';
  label.append(range);
  const makeSwitch = (text, next, selected, requiresValue = false) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panel-toggle';
    button.setAttribute('aria-label', text);
    if (cycle) button.setAttribute('aria-describedby', readout.id);
    button.onclick = () => {
      const current = controls.get(id).value;
      if (button.disabled || (requiresValue && current === null)) return;
      edit(id, next(current));
    };
    switches.push({button, selected, requiresValue});
    return button;
  };
  if (switchBits || waveformButtons) {
    root.classList.add('panel-switch-control');
    const strip = document.createElement('div');
    strip.className = 'panel-switches';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', group + ' ' + name);
    const addSwitch = (text, next, selected, requiresValue) => {
      const cell = document.createElement('div');
      const caption = document.createElement('span');
      caption.textContent = text;
      caption.setAttribute('aria-hidden', 'true');
      cell.append(makeSwitch(text, next, selected, requiresValue), caption);
      strip.append(cell);
    };
    if (switchBits) {
      for (const [mask, text] of switchBits) {
        addSwitch(text, value => value ^ mask, value => Boolean(value & mask), true);
      }
    } else {
      for (const value of [1, 0, 2]) {
        const text = options.find(([option]) => option === value)[1];
        addSwitch(text, () => value, current => current === value);
      }
    }
    root.append(strip);
  } else if (binary) {
    root.append(makeSwitch(group + ' ' + name, value => value === 1 ? 0 : 1, value => value === 1));
  } else if (cycle) {
    readout.id = 'panel-value-' + id;
    root.append(makeSwitch(group + ' ' + name, value => {
      const index = options.findIndex(([option]) => option === value);
      return options[(index + 1) % options.length][0];
    }));
  }
  range.hidden = switches.length > 0;
  if (dial) root.append(dial);
  root.append(label, readout);
  if (isMatrixParameter) {
    const bus = id <= 775 ? id - 768 : Math.floor((id - 776) / 2);
    let slot = matrixSlots.get(bus);
    if (!slot) {
      slot = document.createElement('div');
      slot.className = 'matrix-slot'; slot.dataset.bus = String(bus + 1);
      groupPanel(group).append(slot); matrixSlots.set(bus, slot);
    }
    root.classList.add(isMatrixAmount ? 'matrix-intensity' : id % 2 === 0 ? 'matrix-source' : 'matrix-destination');
    slot.append(root);
  } else groupPanel(group).append(root);
  controls.set(id, {id, root, dial, switches, range, readout, group, label: group + ' ' + name,min,max,type,scope,options});
  show(id, null, '');
  range.oninput = () => { if (range.value !== '') edit(id, Number(range.value)); };
  range.onchange = () => { if (range.value !== '') edit(id, Number(range.value)); };
  if (!dial) continue;
  let drag;
  dial.onpointerdown = event => {
    if (drag || event.button !== 0 || range.disabled) return;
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
function parameterWriteBlocked(control) {
  if (GLOBAL_READ_MAP_ONLY.has(control.id)) return true;
  if (control.scope !== 'global' && control.scope !== 'patch+global') return false;
  return !allowGlobal.checked || Boolean(output && control.scope === 'patch+global' &&
    (!hardwarePatchAtrophy || !hardwareExpertAtrophy || !hardwareProgramFeedback));
}

function updateHardwarePatchAtrophy(bytes, firmware) {
  hardwarePatchAtrophy = usesPatchAtrophy(bytes, firmware);
  updateParameterPermissions();
}

function updateParameterPermissions() {
  for (const control of controls.values()) {
    if (control.scope !== 'global' && control.scope !== 'patch+global') continue;
    control.range.disabled = parameterWriteBlocked(control);
    showPanelSwitches(control, control.value);
  }
  updateMpeControls();
}

allowGlobal.onchange = updateParameterPermissions;

$('demo').onclick = () => {
  for (const id of [640, 641]) {
    const value = Math.floor(Math.random() * 16384);
    show(id, value, 'SIM');
    setPanelReadout(controls.get(id).label, value + ' · SIM');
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

function applyChanges(entries, key, resend = false) {
  const changes = entries.flatMap(([id, next]) => {
    const control = controls.get(id);
    if (!control || parameterWriteBlocked(control) || (next !== null && !canApplyLiveParameter(id, next))) return [];
    const previous = control.value;
    if (previous !== next) return [{id, previous, next}];
    if (resend) applyValue(id, next);
    return [];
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
    control.value === null || parameterWriteBlocked(control)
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
      const choices = control.options.filter(([value]) => canApplyLiveParameter(id, value));
      return [id, choices[Math.floor(Math.random() * choices.length)][0]];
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
    const control = controls.get(Number(id)) || (id === '1165' && PARAMS.find(field => field.id === 1165));
    return String(Number(id)) !== id || !control || !Number.isInteger(value) || value < control.min || value > control.max ||
      (control.type === 'enum' && !control.options.some(([option]) => option === value));
  })) throw new Error('El sonido contiene parámetros o valores fuera de rango.');
  return values;
}

function refreshPatches() {
  const options = patches.map((patch, i) => {
    const option = new Option(patch.name, String(i));
    option.translate = false;
    return option;
  });
  $('patches').replaceChildren(...options);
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
  const entries = Object.entries(patch.values).map(([id, value]) => [Number(id), value]);
  applyChanges(entries, undefined, true);
  patchStatus(entries.some(([id, value]) => !canApplyLiveParameter(id, value))
    ? 'Se omitieron los destinos de matriz superiores a 33 al aplicar el sonido.'
    : 'Aplicado al editor: ' + patch.name);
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

function selectedSysExPatch() {
  return bankLibraryRecords.find(patch => patch.id === $('sysex-patches').value);
}
$('rename-sysex').onclick = async () => {
  const patch = selectedSysExPatch();
  const name = $('sysex-name').value.trim();
  if (!patch || !name) { $('sysex-library-status').textContent = 'Elige un sonido y escribe un nombre.'; return; }
  try {
    await UbxaSoundLibrary.put({...patch,name});
    await refreshBankLibrary(patch.id);
    $('sysex-library-status').textContent = 'Nombre local actualizado. El volcado original permanece intacto.';
  } catch (error) { $('sysex-library-status').textContent = error.message; }
};
function openLocalSysExPatch(patch) {
  updateHardwarePatchAtrophy();
  // IndexedDB records can predate the current decoder.
  const values = patch.bytes
    ? decodeUbxaPatch(patch.bytes, patch.firmware, patch.dump?.[6] === UBXA_D_FILE[6]).values
    : patch.values || {};
  showPatchValues(values, 'LIB');
  showDump(patch);
  $('patch-name').value = patch.name;
}
$('open-sysex').onclick = () => {
  const patch = selectedSysExPatch();
  if (!patch) return;
  openLocalSysExPatch(patch);
  selectView(activeAtrophy ? 'atrophy' : 'panel');
  $('sysex-library-status').textContent = 'Copia abierta en el editor. No se ha enviado ningún valor MIDI.';
};
$('export-sysex').onclick = () => {
  const patch = selectedSysExPatch();
  if (patch?.dump) downloadDump(patch.dump, patch.bank + String(patch.slot).padStart(3, '0') + '-' +
    (patch.name || 'preset').replace(/[^\p{L}\p{N}_-]+/gu, '-') + '.syx');
};
$('delete-sysex').onclick = async () => {
  const patch = selectedSysExPatch();
  if (!patch) return;
  try {
    await UbxaSoundLibrary.remove(patch.id);
    await refreshBankLibrary();
    $('sysex-library-status').textContent = 'Copia eliminada de este navegador. El sintetizador no se ha modificado.';
  } catch (error) { $('sysex-library-status').textContent = error.message; }
};
$('import-sysex').onchange = async () => {
  const files = [...$('import-sysex').files];
  if (!files.length) return;
  try {
    if (files.length > 512 || files.some(file => file.size > 2_000_000)) throw new Error('Elige hasta 512 archivos SysEx de máximo 2 MB cada uno.');
    const imported = [];
    for (const file of files) {
      const decoded = decodeUbxaSysexFile(new Uint8Array(await file.arrayBuffer()));
      imported.push(...decoded);
    }
    let lastSaved;
    for (const patch of imported) lastSaved = await storeBankPatch(patch, patch.bank, patch.slot, {preserveExisting:true});
    await refreshBankLibrary(lastSaved?.id);
    $('sysex-library-status').textContent = 'Importados ' + imported.length + ' sonidos SysEx completos. Si una ubicación ya tenía otro volcado, se guardó una segunda copia.';
  } catch (error) { $('sysex-library-status').textContent = 'No se importó el archivo: ' + error.message; }
  finally { $('import-sysex').value = ''; }
};
$('export-library').onclick = async () => {
  try {
    const records = await UbxaSoundLibrary.getAll();
    const backup = {format:'Tamabot UB-Xa D sound library',version:1,presets:records.map(patch => ({
      id:patch.id,bank:patch.bank,slot:patch.slot,name:patch.name,presetName:patch.presetName,
      dump:Array.from(patch.dump),atrophyProfile:patch.atrophyProfile
    }))};
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type:'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = 'Tamabot-UBXa-biblioteca.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('sysex-library-status').textContent = 'Copia de seguridad exportada con ' + records.length + ' volcados SysEx completos.';
  } catch (error) { $('sysex-library-status').textContent = error.message; }
};
$('import-library').onchange = async () => {
  const file = $('import-library').files[0];
  if (!file) return;
  try {
    if (file.size > 20_000_000) throw new Error('La copia JSON supera el límite de 20 MB.');
    const backup = JSON.parse(await file.text());
    if (backup.format !== 'Tamabot UB-Xa D sound library' || backup.version !== 1 ||
        !Array.isArray(backup.presets) || backup.presets.length > 2048) throw new Error('Formato de biblioteca no compatible.');
    const imported = [];
    for (const item of backup.presets) {
      if (!Array.isArray(item.dump) || item.dump.length > 100_000 ||
          item.dump.some(value => !Number.isInteger(value) || value < 0 || value > 255)) {
        throw new Error('La copia contiene un volcado SysEx no válido.');
      }
      const decoded = decodeUbxaSysexFile(Uint8Array.from(item.dump));
      if (decoded.length !== 1 || decoded[0].bank !== item.bank || decoded[0].slot !== item.slot) {
        throw new Error('La ubicación de un sonido no coincide con su volcado.');
      }
      const baseId = item.bank + '-' + String(item.slot).padStart(3, '0');
      if (item.id !== undefined && (typeof item.id !== 'string' || (item.id !== baseId && !item.id.startsWith(baseId + '~')))) {
        throw new Error('La copia contiene un identificador de biblioteca no válido.');
      }
      if (item.atrophyProfile !== undefined) {
        if (!canAssociateUbxaAtrophy(decoded[0]) || !isUbxaAtrophyProfile(item.atrophyProfile)) {
          throw new Error('Perfil Atrophy asociado no válido.');
        }
        decoded[0].atrophyProfile = item.atrophyProfile;
      }
      if (item.id) decoded[0].id = item.id;
      decoded[0].presetName = decoded[0].name;
      decoded[0].name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0,80) : decoded[0].name;
      imported.push(decoded[0]);
    }
    let lastSaved;
    for (const patch of imported) lastSaved = await storeBankPatch(patch, patch.bank, patch.slot, {preserveExisting:true});
    await refreshBankLibrary(lastSaved?.id);
    $('sysex-library-status').textContent = 'Restaurados ' + imported.length + ' sonidos. Los volcados diferentes de una misma ubicación se conservaron como copias separadas.';
  } catch (error) { $('sysex-library-status').textContent = 'No se restauró la copia: ' + error.message; }
  finally { $('import-library').value = ''; }
};

refreshBankLibrary();


// Editable ADSR diagrams for the two front-panel envelopes.
const envelopeGraphs = new Map();
const svgElement = (tag, attributes = {}) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
};
const ENVELOPE_SPECS = [
  {name:'Filtro', title:'Envolvente de filtro', ids:{attack:384,decay:385,sustain:386,release:387}},
  {name:'Amplificador', title:'Envolvente del amplificador', ids:{attack:388,decay:389,sustain:390,release:391}}
];
// Horizontal distances represent relative knob values, not milliseconds.
const ENVELOPE_GEOMETRY = {start:18, gate:236, end:302, peak:20, floor:124, attack:94, decay:94};

function getEnvelopeCoordinates(values) {
  const {start, gate, end, peak, floor, attack, decay} = ENVELOPE_GEOMETRY;
  const attackX = start + attack * values.attack;
  const decayX = attackX + decay * values.decay;
  const sustainY = floor - (floor - peak) * values.sustain;
  const releaseX = gate + (end - gate) * values.release;
  // Separate colliding targets without adding a delay to the curve itself.
  const height = sustainY - peak;
  const decayHandleX = Math.max(decayX, attackX + Math.sqrt(Math.max(0, 14 ** 2 - height ** 2)));
  return {attackX, decayX, sustainY, releaseX, decayHandleX, sustainX:(decayX + gate) / 2};
}

function buildEnvelopeGraphs() {
  const rack = document.createElement('div'); rack.className = 'envelope-graphs';
  for (const spec of ENVELOPE_SPECS) {
    const card = document.createElement('div'), title = document.createElement('h3'), status = document.createElement('span'), hint = document.createElement('p');
    const svg = svgElement('svg',{viewBox:'0 0 320 158',role:'group','aria-label':spec.title+' · gráfica interactiva'});
    card.className = 'envelope-graph-card'; title.textContent = spec.title; status.className = 'envelope-state'; title.append(status);
    hint.className = 'envelope-graph-hint'; hint.textContent = 'Visualización relativa (no a escala de tiempo) · arrastra los puntos o usa ↑ ↓ ← →'; svg.classList.add('envelope-svg');
    svg.append(svgElement('path',{class:'envelope-gridline',d:'M18 124 H302'}),svgElement('path',{class:'envelope-gridline envelope-gate',d:'M236 20 V137'}),svgElement('text',{class:'envelope-axis-label',x:20,y:145}),svgElement('text',{class:'envelope-axis-label',x:237,y:145}));
    svg.lastElementChild.previousElementSibling.textContent='NOTE ON'; svg.lastElementChild.textContent='NOTE OFF';
    const line=svgElement('path',{class:'envelope-line'}); svg.append(line); const handles={};
    for (const key of ['attack','decay','sustain','release']) {
      const circle=svgElement('circle',{class:'envelope-handle',r:6,tabindex:0,role:'slider','aria-valuemin':0,'aria-valuemax':16383,'data-stage':key});
      let drag;
      circle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag) return;
        event.preventDefault();
        circle.setPointerCapture(event.pointerId);
        drag = {id:event.pointerId, x:event.clientX, y:event.clientY, value:Number(controls.get(spec.ids[key]).range.value)};
      });
      circle.addEventListener('pointermove', event => {
        if (drag?.id === event.pointerId) moveEnvelopeHandle(spec, key, event, drag);
      });
      const finish = event => { if (drag?.id === event.pointerId) drag = undefined; };
      circle.addEventListener('pointerup', event => {
        if (drag?.id !== event.pointerId) return;
        moveEnvelopeHandle(spec, key, event, drag);
        finish(event);
      });circle.addEventListener('pointercancel',finish);circle.addEventListener('lostpointercapture',finish);
      circle.addEventListener('keydown',event=>{const direction={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[event.key];if(!direction)return;event.preventDefault();const control=controls.get(spec.ids[key]);if(control)edit(spec.ids[key],Math.max(control.min,Math.min(control.max,Number(control.range.value)+direction*Math.max(1,Math.round((control.max-control.min)/100)))));});
      handles[key]=circle;svg.append(circle);
    }
    card.append(title,svg,hint);rack.append(card);envelopeGraphs.set(spec.name,{spec,card,svg,line,handles,status});
  }
  return rack;
}
function moveEnvelopeHandle(spec, stage, event, drag) {
  const rect = envelopeGraphs.get(spec.name).svg.getBoundingClientRect();
  const control = controls.get(spec.ids[stage]);
  if (!rect.width || !rect.height || !control) return;
  const {gate, end, peak, floor, attack, decay} = ENVELOPE_GEOMETRY;
  const travel = {attack, decay, release:end - gate};
  const delta = stage === 'sustain' ? (drag.y - event.clientY) * 158 / rect.height / (floor - peak)
    : (event.clientX - drag.x) * 320 / rect.width / travel[stage];
  const next = Math.round(drag.value + delta * (control.max - control.min));
  edit(spec.ids[stage], Math.max(control.min, Math.min(control.max, next)));
}

function envelopeCoordinates(spec) {
  const values = {};
  for (const [stage, id] of Object.entries(spec.ids)) {
    const control = controls.get(id);
    const normalized = control ? (Number(control.range.value) - control.min) / Math.max(1, control.max - control.min) : .5;
    values[stage] = Math.max(0, Math.min(1, normalized));
  }
  return getEnvelopeCoordinates(values);
}

function updateEnvelopeGraphs() {
  const {start, gate, peak, floor} = ENVELOPE_GEOMETRY;
  for (const {spec, card, line, handles, status} of envelopeGraphs.values()) {
    const points = envelopeCoordinates(spec);
    const known = Object.values(spec.ids).every(id => controls.get(id)?.root.dataset.known === 'true');
    card.dataset.known = String(known);
    status.textContent = known ? 'Leída' : 'Valores no leídos';
    const {attackX, decayX, sustainY, releaseX, decayHandleX, sustainX} = points;
    line.setAttribute('d', `M${start} ${floor} L${attackX} ${peak} L${decayX} ${sustainY} H${gate} L${releaseX} ${floor}`);
    const locations = {attack:[attackX,peak], decay:[decayHandleX,sustainY],
      sustain:[sustainX,sustainY], release:[releaseX,floor]};
    for (const [stage, handle] of Object.entries(handles)) {
      const control = controls.get(spec.ids[stage]);
      const [x,y] = locations[stage];
      handle.setAttribute('cx', x);
      handle.setAttribute('cy', y);
      handle.setAttribute('aria-label', spec.title + ' · ' + stage);
      handle.setAttribute('aria-valuenow', control?.range.value ?? '0');
      handle.setAttribute('aria-valuetext', control?.root.dataset.known === 'true' ? control.range.value : '—');
      handle.setAttribute('aria-valuemin', control?.min ?? '0');
      handle.setAttribute('aria-valuemax', control?.max ?? '16383');
    }
  }
}
const originalEnvelopeShow=show;
show=function(id,value,source){originalEnvelopeShow(id,value,source);updateEnvelopeGraphs();};
const envelopePanel=document.querySelector('.control-section[data-group="Envolventes"]');
if(envelopePanel)envelopePanel.insertBefore(buildEnvelopeGraphs(),envelopePanel.querySelector('.knobs'));
updateEnvelopeGraphs();


// Keep each ADSR graph beside its own four editable stages.
for (const spec of ENVELOPE_SPECS) {
  const graph = envelopeGraphs.get(spec.name);
  const knobs = document.createElement('div');
  knobs.className = 'knobs envelope-knobs';
  for (const id of Object.values(spec.ids)) {
    const control = controls.get(id);
    if (control) knobs.append(control.root);
  }
  graph.card.append(knobs);
}


const instrumentPanel = $('panel');
const panelView = $('view-panel');
const panelBrand = instrumentPanel.querySelector('.instrument-brand');
const findPanelSection = name => instrumentPanel.querySelector(`[data-group="${name}"]`);
const envelopeSection = findPanelSection('Envolventes');
const keyboardSection = findPanelSection('MIDI y teclado · extendido');
const extendedFilterSection = findPanelSection('Filtro · extendido');
const matrixSection = findPanelSection('Matriz de modulación · extendido');

if (envelopeSection && keyboardSection && extendedFilterSection) {
  envelopeSection.after(keyboardSection, extendedFilterSection);
}
if (matrixSection) instrumentPanel.append(matrixSection);
const panelSections = [...instrumentPanel.querySelectorAll('.control-section')];

function layoutInstrumentPanel() {
  const panel = instrumentPanel, view = panelView;
  if (!view.clientWidth) return;

  const stacked = view.clientWidth < 1000;
  const caption = view.querySelector('.panel-caption');
  panel.classList.toggle('panel-stacked', stacked);
  if (stacked) {
    panel.style.zoom = panel.style.display = panel.style.minHeight = '';
    if (caption) { caption.style.zoom = ''; caption.style.width = '100%'; }
    for (const section of panelSections) {
      for (const property of ['position','left','top','width','height','min-height','margin']) {
        section.style.removeProperty(property);
      }
    }
    return;
  }
  const scale = Math.min(1, view.clientWidth / 1560);
  panel.style.zoom = String(scale);
  if (caption) { caption.style.zoom = String(scale); caption.style.width = ''; }
  panel.style.display = 'block';

  const style = getComputedStyle(panel);
  const leftPadding = parseFloat(style.paddingLeft);
  const rightPadding = parseFloat(style.paddingRight);
  const topPadding = parseFloat(style.paddingTop);
  const bottomPadding = parseFloat(style.paddingBottom);
  const gap = 10;
  const columns = 12;
  const unit = (panel.clientWidth - leftPadding - rightPadding - gap * (columns - 1)) / columns;
  const bottoms = Array(columns).fill(topPadding + panelBrand.offsetHeight + gap);

  const frontColumns = {
    'Control': 0, 'Oscilador 1': 2, 'Oscilador 2': 4, 'Filtro': 6,
    'Envolventes': 8, 'Modulación': 2
  };
  const extendedColumns = {
    'LFO y modulación · extendido': 0,
    'Oscilador 1 · extendido': 4,
    'Oscilador 2 · extendido': 4,
    'MIDI y teclado · extendido': 8
  };
  const closingColumns = new Map([
    ['Envolventes · extendido', 0],
    ['Arpegiador · extendido', 4],
    ['Filtro · extendido', 8]
  ]);
  const closingSections = [];
  const fullWidth = [];

  function placeSection(section, column, span) {
    const top = Math.max(...bottoms.slice(column, column + span));
    section.style.position = 'absolute';
    section.style.left = `${leftPadding + column * (unit + gap)}px`;
    section.style.top = `${top}px`;
    section.style.width = `${span * unit + (span - 1) * gap}px`;
    section.style.height = 'auto';
    section.style.minHeight = '0';
    section.style.margin = '0';
    bottoms.fill(top + section.offsetHeight + gap, column, column + span);
    return top;
  }

  for (const section of panelSections) {
    const group = section.dataset.group;
    if (section.dataset.frontPanel === 'true') {
      placeSection(section, frontColumns[group], section === envelopeSection ? 4 : 2);
    } else if (section === matrixSection || group === 'Ajustes globales · extendido') {
      fullWidth.push(section);
    } else if (closingColumns.has(group)) {
      closingSections.push(section);
    } else {
      placeSection(section, extendedColumns[group] ?? 0, 4);
    }
  }

  const closingPositions = closingSections.map(section => ({
    section,
    top: placeSection(section, closingColumns.get(section.dataset.group), 4)
  }));
  const commonBottom = Math.max(...bottoms) - gap;
  for (const {section, top} of closingPositions) {
    section.style.height = `${commonBottom - top}px`;
  }
  for (const section of fullWidth) placeSection(section, 0, columns);
  panel.style.minHeight = `${Math.max(...bottoms) + bottomPadding}px`;
}
let panelLayoutFrame;
function schedulePanelLayout() {
  if (panelLayoutFrame !== undefined) return;
  panelLayoutFrame = requestAnimationFrame(() => {
    panelLayoutFrame = undefined;
    layoutInstrumentPanel();
  });
}

window.addEventListener('resize', schedulePanelLayout);
document.getElementById('language-toggle')?.addEventListener('click', schedulePanelLayout);

const panelSizeObserver = new ResizeObserver(entries => {
  for (const entry of entries) {
    if (entry.target !== panelView) {
      schedulePanelLayout();
      continue;
    }
    const width = entry.contentRect.width;
    if (width !== lastPanelWidth) {
      lastPanelWidth = width;
      schedulePanelLayout();
    }
  }
});
let lastPanelWidth;
panelSizeObserver.observe(panelView);
for (const element of [panelBrand, ...panelSections]) panelSizeObserver.observe(element, {box:'border-box'});
schedulePanelLayout();
