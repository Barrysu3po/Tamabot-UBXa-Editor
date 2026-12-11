load('sysex.js');
const input = new Uint8Array(54);
input[0] = 220;
input[4] = 232;
input.fill(127, 32, 48);
input.set([77,111,100,101,114,110], 48);
const version = [0,3,124];
const profile = inspectUbxaAtrophy(input, version);
if (profile.atrophyName !== 'Modern' || profile.atrophyValues[0] !== 220 || profile.panning.length !== 16) throw Error('Lectura Atrophy');
const updated = editUbxaAtrophy(input, version, 0, 210);
if (updated[0] !== 210 || updated.some((value, i) => i !== 0 && value !== input[i])) throw Error('Edición aislada');
if (editUbxaSections(input, null, 0, 15, 180)[47] !== 180) throw Error('Panorama de perfil');
let rejected = false;
try { editUbxaAtrophy(input, version, 4, 126); } catch (_) { rejected = true; }
if (!rejected) throw Error('Límite inferior de ancho de pulso');
print('Pruebas de perfiles Atrophy OK');
if (profile.atrophyValues.length !== 32) throw Error('Tamaño del bloque de parámetros');
const amp = editUbxaAtrophy(input, version, 30, 96);
if (amp[30] !== 96 || amp[32] !== 127 || amp[48] !== 77) throw Error('Atrophy sin tocar panorama o nombre');
