'use strict';

function createEditorMidi({
  onReceive, onSend, onError,
  schedule = callback => setTimeout(callback, 30),
  cancel = clearTimeout
}) {
  let channel = 0;
  let output;
  let timer;
  let decode;
  const pending = new Map();

  function configure(nextChannel, nextOutput) {
    if (timer !== undefined) cancel(timer);
    timer = undefined;
    pending.clear();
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
    receive: data => decode(data),
    discard: id => pending.delete(id),
    queue(id, value) {
      if (output?.state !== 'connected') return;
      pending.set(id, value);
      if (timer === undefined) timer = schedule(flush);
    }
  };
}
