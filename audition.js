'use strict';

function buildAudition(sequence, tempo, tieRepeated, channel) {
  const divisions = [1, 1/2, 1/4, 1/8, 2/3, 1/3, 1/6];
  if (!sequence?.notes.length || !Number.isInteger(tempo) || tempo < 40 || tempo > 240 ||
      !Number.isInteger(channel) || channel < 0 || channel > 15) {
    throw new Error('Selecciona una secuencia y un tempo de 40 a 240 BPM.');
  }
  const stepTime = 60000 * divisions[sequence.division] / tempo;
  const gate = Math.max(0.01, Math.min(0.99, sequence.gate / 100));
  const steps = [];
  const tiedSteps = new Set();
  let lastSoundingStep = -1;
  let notesToHold = new Set();
  for (const [step, rawNotes] of sequence.notes.entries()) {
    const notes = new Set(rawNotes.map(value => value & 127));
    if (!notes.has(127)) {
      steps.push(notes);
      if (notes.size) {
        lastSoundingStep = step;
        // The high bit releases that note in this step, even in a partially tied chord.
        notesToHold = new Set(rawNotes.filter(value => value < 128));
      }
      continue;
    }

    if (notes.size !== 1 || notesToHold.size !== rawNotes.length) {
      throw new Error('El paso ' + (step + 1) + ' contiene marcadores 127 sin interpretar.');
    }
    // A group of 127 markers ends the hold, including any intervening empty steps.
    for (let held = lastSoundingStep + 1; held <= step; held++) {
      steps[held] = notesToHold;
      tiedSteps.add(held);
    }
    lastSoundingStep = step;
  }
  const events = [];
  const pitches = new Set(steps.flatMap(notes => [...notes]));
  for (const note of pitches) {
    for (let step = 0; step < steps.length; step++) {
      if (!steps[step].has(note)) continue;
      const start = step;
      while ((tieRepeated || tiedSteps.has(step + 1)) && steps[step + 1]?.has(note)) step++;
      events.push({at:start * stepTime, bytes:[0x90 | channel, note, 72]});
      events.push({at:(step + gate) * stepTime, bytes:[0x80 | channel, note, 0]});
    }
  }
  events.sort((a, b) => a.at - b.at || a.bytes[0] - b.bytes[0]);
  return {events, duration:steps.length * stepTime};
}
