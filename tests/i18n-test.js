// Minimal DOM shell for the dependency-free translation layer.
const languageButton = { textContent:'', setAttribute(){}, addEventListener(){} };
const document = { documentElement:{}, body:{}, getElementById(){ return languageButton; }, createTreeWalker(){ return { nextNode(){ return null; } }; }, querySelectorAll(){ return []; } };
const NodeFilter = { SHOW_TEXT:4 };
const Node = { ELEMENT_NODE:1, TEXT_NODE:3 };
const localStorage = { getItem(){ return 'es'; }, setItem(){} };
const MutationObserver = class { observe(){} };
function check(actual, expected, message) { if (actual !== expected) throw new Error(message + ': ' + actual); }
load('i18n.js');
check(englishText('Panel'), 'Panel', 'exact translation');
check(englishText('Oscilador 1 · extendido'), 'Oscillator 1 · extended', 'extended section');
check(englishText('Preparando lectura del banco B…'), 'Preparing to read bank B…', 'bank progress');
check(englishText('Paso 12 aplicado a la copia local.'), 'Step 12 applied to the local copy.', 'sequence status');
check(englishText('Capturado A (180 parámetros).'), 'Captured A (180 parameters).', 'A/B status');
check(englishText('Lectura cancelada en 12 / 128 posiciones. Se guardaron 4 sonidos en esta sesión; 8 ya estaban guardados.'),
  'Read cancelled at 12 / 128 slots. Saved 4 sounds in this session; 8 were already saved.', 'scan cancellation');
check(englishText('Banco C: 128 posiciones leídas ahora; 0 ya estaban guardadas (128 / 128).'),
  'Bank C: 128 slots read now; 0 were already saved (128 / 128).', 'scan completion');
check(englishText('Guardado en este navegador: Brass Pad'), 'Saved in this browser: Brass Pad', 'saved preset status');
check(englishText('Lectura detenida en A035: no llegó la respuesta SysEx. Los sonidos anteriores se conservaron.'),
  'Read stopped at A035: the SysEx response did not arrive. Previously read sounds were kept.', 'interrupted bank read');
check(englishText('RX SysEx · A035 · 739 bytes'), 'RX SysEx · A035 · 739 bytes', 'SysEx monitor');
check(englishText('Se desconectó el MIDI durante la lectura del banco B (41 / 128). Vuelve a conectar y pulsa Leer banco completo para continuar.'),
  'MIDI disconnected while reading bank B (41 / 128). Reconnect, then choose Read full bank to continue.', 'bank reconnect');
check(englishText('No se restauró la copia: Formato de biblioteca no compatible.'),
  'Could not restore the backup: Unsupported library backup format.', 'nested backup error');
check(englishText('42 / 128 · Banco D'), '42 / 128 · Bank D', 'live scan progress');
check(englishText('Leído A035 · Filtro y ruido'), 'Read A035 · Filtro y ruido', 'scan status preserves preset name');
check(englishText('No se importó el archivo: El archivo termina con una trama SysEx incompleta.'),
  'Could not import the file: The file ends with an incomplete SysEx frame.', 'nested SysEx import error');
check(englishText('Lectura detenida en B096: Paquete SysEx dañado.. Los sonidos anteriores se conservaron.'),
  'Read stopped at B096: Corrupt SysEx packet. Previously read sounds were kept.', 'scan protocol error');
check(englishText('Oscilador 1 · ancho de pulso mínimo, Atrophy'), 'Oscillator 1 · minimum pulse width, Atrophy', 'Atrophy accessible label');
check(englishText('Panorama voz 16'), 'Voice 16 panning', 'panning accessible label');
check(englishText('Valor de Atrophy fuera de rango.'), 'Atrophy value out of range.', 'Atrophy edit error');
print('Pruebas de idioma OK');
