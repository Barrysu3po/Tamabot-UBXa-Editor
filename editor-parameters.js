'use strict';

// UB-Xa D User Manual, MIDI NRPNs, pp. 24–25. Patch values, 0–16383.
const PARAMS = [
 ['Oscillator 1',512,'Pulse width'],['Oscillator 1',513,'Transpose'],
 ['Oscillator 2',514,'Pulse width'],['Oscillator 2',515,'Transpose'],
 ['Filter',640,'Cutoff'],['Filter',641,'Resonance'],['Filter',642,'Envelope amount'],['Filter',643,'Noise'],
 ['Filter envelope',384,'Attack'],['Filter envelope',385,'Decay'],['Filter envelope',386,'Sustain'],['Filter envelope',387,'Release'],
 ['Amp envelope',388,'Attack'],['Amp envelope',389,'Decay'],['Amp envelope',390,'Sustain'],['Amp envelope',391,'Release'],
 ['Modulation',257,'LFO rate'],['Modulation',258,'LFO phase'],['Modulation',259,'Channel 1'],['Modulation',260,'Channel 2'],
 ['Performance',0,'Portamento'],['Performance',2,'Detune'],['Performance',3,'Voice detune'],['Performance',128,'Patch volume']
];
