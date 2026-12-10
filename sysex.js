'use strict';

const UBXA_D_FILE = [0xf0, 0, 0x20, 0x32, 0, 1, 0x3a, 0x7f, 0x74, 7];
const UBXA_BIN = [0x42, 0x49, 0x4e, 0x20];
const PATCH_WORDS = {
  0:0, 2:4, 3:6, 128:8,
  257:12, 258:14, 259:16, 260:18,
  384:20, 385:22, 386:24, 387:26,
  388:28, 389:30, 390:32, 391:34,
  512:46, 513:48, 514:50, 515:52,
  640:54, 641:56, 642:58, 643:60
};

function patchFileName(part) {
  if (part !== 'Upper' && part !== 'Lower') throw new Error('Parte no válida.');
  return (part + ' Patch').padEnd(16);
}

function requestUbxaPatch(part) {
  return [...UBXA_D_FILE, 3, 0x7f, ...UBXA_BIN,
    ...Array.from(patchFileName(part), char => char.charCodeAt(0)), 0xf7];
}

function decodeUbxaPatch(bytes) {
  if (bytes.length < 108) throw new Error('El volcado no contiene un preset completo.');
  const word = offset => bytes[offset] | (bytes[offset + 1] << 8);
  const values = Object.fromEntries(Object.entries(PATCH_WORDS).map(([id, offset]) => [id, word(offset) >>> 2]));
  let name = '';
  for (let offset = 78; offset < 94; offset += 2) {
    const pair = word(offset);
    name += String.fromCharCode((pair >> 7) & 127, pair & 127);
  }
  return {name:name.replace(/[^\x20-\x7e]/g, '').trim(), values};
}

function createUbxaPatchReader(part) {
  const expectedName = patchFileName(part);
  let length;
  let previous;
  let next = 0;
  let firmware = [];
  const data = [];
  return function receive(message) {
    const eof = message.length === 6 && message[0] === 0xf0 &&
      message[1] === 0x7e && message[3] === 0x7b && message[5] === 0xf7;
    if (eof) {
      if (length === undefined) return;
      if (data.length !== length) throw new Error('Volcado SysEx incompleto.');
      return {...decodeUbxaPatch(data), firmware, byteLength:length};
    }
    if (!UBXA_D_FILE.every((byte, index) => byte === message[index])) return;
    if (message.at(-1) !== 0xf7 || message.slice(1, -1).some(value => value > 127)) {
      throw new Error('Trama SysEx no válida.');
    }
    if (message[10] === 1) {
      const file = String.fromCharCode(...message.slice(20, 36));
      if (file !== expectedName) return;
      if (length !== undefined && data.length) throw new Error('Se interrumpió el volcado SysEx.');
      if (![37,40].includes(message.length) || !UBXA_BIN.every((value, i) => value === message[12 + i])) {
        throw new Error('Cabecera SysEx no compatible.');
      }
      length = message.slice(16, 20).reduce((size, value, i) => size + value * 128 ** i, 0);
      if (length < 108 || length > 16384) throw new Error('Tamaño de preset no compatible.');
      firmware = Array.from(message.slice(36, -1));
      return;
    }
    if (message[10] !== 2 || length === undefined) return;
    const packet = message[11];
    const payload = message.slice(13, -2);
    const checksum = message.slice(11, -2).reduce((sum, value) => sum ^ value, 0);
    if (payload.length < 2 || payload.length !== message[12] + 1 ||
        payload.length % 8 === 1 || checksum !== message.at(-2)) {
      throw new Error('Paquete SysEx dañado.');
    }
    if (previous && packet === ((next - 1) & 127) &&
        previous.length === message.length && previous.every((byte, i) => byte === message[i])) return;
    if (data.length === length || packet !== (next & 127)) throw new Error('Paquete SysEx fuera de orden.');
    for (let i = 0; i < payload.length; i += 8) {
      for (let j = 0; j < Math.min(7, payload.length - i - 1); j++) {
        data.push(payload[i + j + 1] | (((payload[i] >> j) & 1) << 7));
      }
    }
    if (data.length > length) {
      // The Desktop pads the last group to seven bytes with zeros.
      const paddedLength = Math.ceil(length / 7) * 7;
      if (data.length !== paddedLength || data.slice(length).some(Boolean)) {
        throw new Error('El volcado supera el tamaño anunciado.');
      }
      data.length = length;
    }
    previous = Array.from(message);
    next++;
  };
}
