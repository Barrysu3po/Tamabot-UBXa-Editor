'use strict';

function buildAudition(sequence, tempo, tieRepeated, channel) {
  const divisions = [1, 1/2, 1/4, 1/8, 2/3, 1/3, 1/6];
  if (!sequence?.notes.length || !Number.isInteger(tempo) || tempo < 40 || tempo > 240 ||
      !Number.isInteger(channel) || channel < 0 || channel > 15) {
    throw new Error('Selecciona una secuencia y un tempo de 40 a 240 BPM.');
  }
  const stepTime = 60000 * divisions[sequence.division] / tempo;
  const gate = Math.max(0.01, Math.min(0.99, sequence.gate / 100));
  const steps = sequence.notes.map(notes => new Set(notes.map(value => {
    const note = value & 127;
    if (note === 127) throw new Error('La secuencia contiene un marcador 127 sin interpretar. Retíralo de la copia para escucharla.');
    return note;
  })));
  const events = [];
  const pitches = new Set(steps.flatMap(notes => [...notes]));
  for (const note of pitches) {
    for (let step = 0; step < steps.length; step++) {
      if (!steps[step].has(note)) continue;
      const start = step;
      while (tieRepeated && steps[step + 1]?.has(note)) step++;
      events.push({at:start * stepTime, bytes:[0x90 | channel, note, 72]});
      events.push({at:(step + gate) * stepTime, bytes:[0x80 | channel, note, 0]});
    }
  }
  events.sort((a, b) => a.at - b.at || a.bytes[0] - b.bytes[0]);
  return {events, duration:steps.length * stepTime};
}
