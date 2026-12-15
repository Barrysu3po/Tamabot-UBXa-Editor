'use strict';
function encodeNrpn(channel, parameter, value) {
  if (![channel, parameter, value].every(Number.isInteger) || channel < 0 || channel > 15 || parameter < 0 || parameter > 16383 || value < 0 || value > 16383) throw new RangeError('Valor MIDI fuera de rango');
  const status = 0xb0 | channel;
  return [[status,99,parameter >> 7],[status,98,parameter & 127],[status,6,value >> 7],[status,38,value & 127]];
}
function createNrpnDecoder(onValue) {
  const states = Array.from({length:16}, () => ({
    msb:null, lsb:null, valueMsb:null, valueLsb:null
  }));
  function clearValue(state) {
    state.valueMsb = state.valueLsb = null;
  }
  function emit(channel, state) {
    if (state.msb === null || state.lsb === null ||
        state.valueMsb === null || state.valueLsb === null ||
        (state.msb === 127 && state.lsb === 127)) return;
    onValue(channel, (state.msb << 7) | state.lsb,
      (state.valueMsb << 7) | state.valueLsb);
    clearValue(state);
  }
  return function (data) {
    if (!data || data.length !== 3 || !Number.isInteger(data[0]) ||
        !Number.isInteger(data[1]) || !Number.isInteger(data[2]) ||
        (data[0] & 0xf0) !== 0xb0 || data[1] > 127 || data[2] > 127) return;
    const channel = data[0] & 15, s = states[channel], cc = data[1], value = data[2];
    if (cc === 99) {
      clearValue(s);
      s.msb=value;
      s.lsb=null;
    } else if (cc === 98) {
      if (s.lsb !== value) clearValue(s);
      s.lsb=value;
      if (s.msb === 127 && s.lsb === 127) clearValue(s);
    } else if (cc === 100 || cc === 101) {
      s.msb=s.lsb=null;
      clearValue(s);
    } else if (cc === 6) {
      s.valueMsb=value;
      emit(channel, s);
    } else if (cc === 38) {
      s.valueLsb=value;
      emit(channel, s);
    }
  };
}

function encodeUbxaProgramChange(channel, bank, slot) {
  const banks = ['A', 'B', 'C', 'D'];
  const bankNumber = banks.indexOf(bank);
  if (!Number.isInteger(channel) || channel < 0 || channel > 15 || bankNumber < 0 ||
      !Number.isInteger(slot) || slot < 1 || slot > 128) {
    throw new RangeError('Canal, banco o posición MIDI no válidos.');
  }
  return [0xb0 | channel, 0, 0, 0xb0 | channel, 32, bankNumber, 0xc0 | channel, slot - 1];
}
