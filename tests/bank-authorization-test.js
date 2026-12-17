'use strict';
const source = readFile('editor.js');
const start = source.indexOf('async function readPatch(');
const end = source.indexOf("\n$('read-upper').onclick", start);
if (start < 0 || end < 0) throw new Error('No se encontró la solicitud de lectura');
var soundGeneratorBusy = false;
var transfer, bankScan, audition, readPending, resolveAccess, rejectAccess;
var input = {id:'in'}, output = {id:'out', send:() => { throw new Error('Una solicitud cancelada envió MIDI'); }};
var access = {sysexEnabled:false};
var channel = () => 0;
var updateReadButtons = () => {};
var liveFilePrefix = () => [];
var requestUbxaPatch = () => [0xf0,0xf7];
var endPresetRead = () => { throw new Error('Una solicitud antigua cerró la nueva lectura'); };
var finishBankScan = () => { throw new Error('Una solicitud antigua detuvo el nuevo banco'); };
var $ = () => ({disabled:false});
var navigator = {requestMIDIAccess:() => new Promise((resolve,reject) => {resolveAccess=resolve;rejectAccess=reject;})};
var readPatch = new Function('return ' + source.slice(start,end))();
function check(value,message) { if (!value) throw new Error(message); }
async function run() {
  const oldScan = {}; bankScan=oldScan;
  const old = readPatch({bank:'A',slot:1},{stored:true,scan:oldScan});
  const nextScan = {}; bankScan=nextScan;
  resolveAccess({sysexEnabled:true}); await old;
  check(bankScan===nextScan && !transfer && !access.sysexEnabled, 'La autorización anterior no debe afectar al banco nuevo');
  bankScan=oldScan;
  const failed = readPatch({bank:'A',slot:2},{stored:true,scan:oldScan});
  bankScan=nextScan; rejectAccess(new Error('Permiso denegado')); await failed;
  check(bankScan===nextScan && !transfer, 'El fallo antiguo no debe detener el banco nuevo');
  print('Pruebas de autorización de banco OK');
}
run().catch(error => { print(String(error)); quit(1); });
