#!/usr/bin/env node
'use strict';
// Compare two captured Upper SysEx dumps without connecting to MIDI.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const [beforePath, afterPath] = process.argv.slice(2);
if (!beforePath || !afterPath || process.argv.length !== 4) {
  console.error('Uso: node scripts/compare-upper.cjs antes.syx despues.syx');
  process.exit(2);
}
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'sysex.js'), 'utf8'), context);
const makeReader = vm.runInContext('createUbxaPatchReader', context);
function readUpper(file) {
  const bytes = fs.readFileSync(file);
  const reader = makeReader('Upper');
  let frame = [], result;
  for (const byte of bytes) {
    if (byte === 0xf0) {
      if (frame.length) throw Error('Trama interrumpida');
      frame = [byte];
    } else {
      if (!frame.length) throw Error('Datos fuera de una trama SysEx');
      frame.push(byte);
    }
    if (byte === 0xf7) {
      const parsed = reader(frame);
      if (parsed) {
        if (result) throw Error('Más de un volcado en el archivo');
        result = parsed;
      }
      frame = [];
    }
  }
  if (frame.length || !result) throw Error('Volcado Upper incompleto o incompatible');
  return result;
}
try {
  const before = readUpper(beforePath), after = readUpper(afterPath);
  if (before.byteLength !== after.byteLength || before.firmware.join('.') !== after.firmware.join('.')) {
    throw Error('Los volcados tienen distinto tamaño o firmware');
  }
  const differences = [];
  for (let i = 0; i < before.bytes.length; i++) {
    if (before.bytes[i] !== after.bytes[i]) differences.push({offset:i, before:before.bytes[i], after:after.bytes[i]});
  }
  console.log(JSON.stringify({firmware:before.firmware.join('.'), bytes:before.bytes.length, differences}, null, 2));
} catch (error) {
  console.error('No se pudo comparar: ' + error.message);
  process.exit(1);
}
