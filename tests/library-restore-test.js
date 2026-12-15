'use strict';
// Exercise the real restore handler and storage adapter with a simulated library.
const source = readFile('editor.js');
const storeStart = source.indexOf('async function storeBankPatch(');
const storeEnd = source.indexOf('\nasync function refreshBankLibrary(', storeStart);
const handlerStart = source.indexOf("$('import-library').onchange = async () => {");
const handlerEnd = source.indexOf('\n\nrefreshBankLibrary();', handlerStart);
if (storeStart < 0 || storeEnd < 0 || handlerStart < 0 || handlerEnd < 0) throw new Error('No se encontró el restaurador');
var records = new Map(), elements = new Map();
var $ = id => { if (!elements.has(id)) elements.set(id, {files:[],value:'',textContent:''}); return elements.get(id); };
var sameDump = (a,b) => a && b && a.length === b.length && a.every((value,index) => value === b[index]);
var UbxaSoundLibrary = {get:async id => records.get(id), getAll:async () => [...records.values()], put:async patch => {records.set(patch.id,patch);return patch;}};
var refreshBankLibrary = async () => {};
var canAssociateUbxaAtrophy = () => true;
var isUbxaAtrophyProfile = value => Array.isArray(value) && value.length === 54 &&
  value.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255);
var decodeUbxaSysexFile = bytes => [{bank:'A',slot:1,name:'Original',dump:bytes,firmware:[0,3,124],values:{}}];
var storeBankPatch = new Function('return ' + source.slice(storeStart,storeEnd))();
new Function(source.slice(handlerStart,handlerEnd))();
function check(value,message) { if (!value) throw new Error(message); }
async function run() {
  const backup = {format:'Tamabot UB-Xa D sound library',version:1,presets:[{id:'A-001',bank:'A',slot:1,name:'Mi sonido',dump:[240,247]}]};
  $('import-library').files=[{size:100,text:async()=>JSON.stringify(backup)}];
  await $('import-library').onchange();
  let saved=records.get('A-001');
  check(saved && saved.name==='Mi sonido' && saved.presetName==='Original', 'Conserva nombre local y nombre original');
  backup.presets[0].dump=[240,1,247];
  $('import-library').files=[{size:100,text:async()=>JSON.stringify(backup)}];
  await $('import-library').onchange();
  check(records.size===2 && records.get('A-001').dump.length===2, 'Conserva ambos volcados diferentes');
  backup.presets[0].dump = [240,247];
  backup.presets[0].atrophyProfile = Array(54).fill(10);
  await $('import-library').onchange();
  check(records.get('A-001').atrophyProfile[0] === 10, 'restaura la asociación en el volcado original');
  delete backup.presets[0].atrophyProfile;
  await $('import-library').onchange();
  check(records.get('A-001').atrophyProfile[0] === 10, 'restaurar una copia anterior conserva el perfil existente');
  backup.presets[0].atrophyProfile = Array(54).fill(20);
  await $('import-library').onchange();
  await $('import-library').onchange();
  check(records.size === 3 && records.get('A-001').atrophyProfile[0] === 10 &&
    [...records.values()].some(patch => patch.atrophyProfile?.[0] === 20),
    'conserva dos asociaciones distintas sin duplicarlas al importar de nuevo');
  backup.presets[0].atrophyProfile[5] = 256;
  await $('import-library').onchange();
  check(records.size === 3 && $('sysex-library-status').textContent.startsWith('No se restauró'),
    'rechaza un perfil inválido sin modificar la biblioteca');
  delete backup.presets[0].atrophyProfile;
  backup.presets[0].slot=2;
  $('import-library').files=[{size:100,text:async()=>JSON.stringify(backup)}];
  await $('import-library').onchange();
  check(records.size===3 && $('sysex-library-status').textContent.startsWith('No se restauró'), 'Rechaza ubicaciones inconsistentes');
  print('Pruebas de restauración de biblioteca OK');
}
run().catch(error=>{print(String(error));quit(1);});
