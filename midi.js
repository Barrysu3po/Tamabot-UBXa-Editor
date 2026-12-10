'use strict';
function encodeNrpn(channel, parameter, value) {
  if (![channel, parameter, value].every(Number.isInteger) || channel < 0 || channel > 15 || parameter < 0 || parameter > 16383 || value < 0 || value > 16383) throw new RangeError('Valor MIDI fuera de rango');
  const status = 0xb0 | channel;
  return [[status,99,parameter >> 7],[status,98,parameter & 127],[status,6,value >> 7],[status,38,value & 127]];
}
function createNrpnDecoder(onValue) {
  const states = Array.from({length:16}, () => ({msb:null, lsb:null, value:null}));
  return function (data) {
    if (data.length !== 3 || (data[0] & 0xf0) !== 0xb0 || data[1] > 127 || data[2] > 127) return;
    const channel = data[0] & 15, s = states[channel], cc = data[1], value = data[2];
    if (cc === 99) { s.msb=value; s.lsb=null; s.value=null; }
    else if (cc === 98) { s.lsb=value; s.value=null; }
    else if (cc === 100 || cc === 101) { s.msb=s.lsb=s.value=null; }
    else if (cc === 6) { s.value=value; }
    else if (cc === 38 && s.msb !== null && s.lsb !== null && s.value !== null && !(s.msb === 127 && s.lsb === 127)) {
      onValue(channel, (s.msb << 7) | s.lsb, (s.value << 7) | value);
      s.value=null;
    }
  };
}
