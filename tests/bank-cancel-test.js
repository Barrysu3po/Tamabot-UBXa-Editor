'use strict';
// Exercise the real asynchronous receive handler with a delayed library write.
const source = readFile('editor.js');
const start = source.indexOf('async function receivePreset(data) {');
const end = source.indexOf('\nasync function readPatch(', start);
if (start < 0 || end < 0) throw new Error('No se encontró el lector de presets');
var transfer, bankScan, saveResolve, saveReject, completed = 0, refreshed = 0;
var storeBankPatch = () => new Promise((resolve, reject) => { saveResolve = resolve; saveReject = reject; });
var refreshBankLibrary = () => { refreshed++; return Promise.resolve(); };
var setBankProgress = () => { throw new Error('Una transferencia antigua cambió el progreso'); };
var endPresetRead = () => { completed++; transfer = undefined; };
var finishBankScan = () => { throw new Error('Una transferencia antigua detuvo el nuevo escaneo'); };
var requestNextBankSlot = () => { throw new Error('Una transferencia antigua solicitó otra posición'); };
var receivePreset = new Function('return ' + source.slice(start, end))();
function check(value, message) { if (!value) throw new Error(message); }
async function run() {
  const scan = {completed:0, received:0, bank:'A'};
  transfer = {scan:true, scanState:scan, bank:'A', slot:1, read:() => ({name:'Test'})};
  bankScan = scan;
  const old = receivePreset([]);
  const next = {read:() => null};
  transfer = next; bankScan = {bank:'B'};
  saveResolve();
  await old;
  check(transfer === next && completed === 0 && refreshed === 1, 'No debe cancelar la lectura siguiente');
  const scan2 = {completed:0, received:0, bank:'A'};
  transfer = {scan:true, scanState:scan2, bank:'A', slot:2, read:() => ({name:'Test'})};
  bankScan = scan2;
  const oldError = receivePreset([]);
  transfer = next; bankScan = {bank:'B'};
  saveReject(new Error('Escritura cancelada'));
  await oldError;
  check(transfer === next && completed === 0, 'Un fallo antiguo no debe cerrar la lectura siguiente');
  print('Pruebas de cancelación de banco OK');
}
run().catch(error => { print(String(error)); quit(1); });
