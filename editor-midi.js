'use strict';

// UB-Xa D User Manual, MIDI Continuous Controllers.
const MANUAL_CC_CONTROLS = new Map([[3,'Afinación maestra'], [7,'Volumen maestro'], [8,'Balance']]);

function createEditorMidi({
  onReceive, onSend, onError, onManualControl = () => {},
  schedule = callback => setTimeout(callback, 30),
  cancel = clearTimeout
}) {
  let channel = 0;
  let output;
  let timer;
  let decode;
  const pending = new Map();
  const manualMsb = new Map();

  function configure(nextChannel, nextOutput) {
    if (timer !== undefined) cancel(timer);
    timer = undefined;
    pending.clear();
    manualMsb.clear();
    channel = nextChannel;
    output = nextOutput;
    decode = createNrpnDecoder((source, parameter, value) => {
      if (source === channel) onReceive(parameter, value);
    });
  }

  function flush() {
    timer = undefined;
    const changes = [...pending];
    pending.clear();
    if (output?.state !== 'connected') return;
    try {
      const bytes = changes.flatMap(([id, value]) => encodeNrpn(channel, id, value).flat());
      if (bytes.length) output.send(bytes);
      for (const [id, value] of changes) onSend(id, value, channel);
    } catch (error) {
      onError(error);
    }
  }

  configure(0);
  return {
    configure,
    receive(data) {
      decode(data);
      if (data?.length !== 3 || data[0] !== (0xb0 | channel)) return;
      const [, cc, value] = data;
      if (!Number.isInteger(value) || value < 0 || value > 127) return;
      if (MANUAL_CC_CONTROLS.has(cc)) {
        manualMsb.set(cc, value);
        onManualControl(cc, value << 7);
      } else if (manualMsb.has(cc - 32)) {
        onManualControl(cc - 32, (manualMsb.get(cc - 32) << 7) | value);
      }
    },
    discard: id => pending.delete(id),
    queue(id, value) {
      if (output?.state !== 'connected') return;
      pending.set(id, value);
      if (timer === undefined) timer = schedule(flush);
    }
  };
}
