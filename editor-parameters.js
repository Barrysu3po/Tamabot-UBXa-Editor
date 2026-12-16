'use strict';
// Catálogo basado en la tabla MIDI NRPN del manual oficial UB-Xa D, pp. 24–32.
// Formato: sección, NRPN, etiqueta, mínimo, máximo, alcance, tipo, opciones.
const PARAMS = [];
const add = (group,id,name,min=0,max=16383,scope='patch',type='continuous',options=[]) =>
  PARAMS.push({group,id,name,min,max,scope,type,options});
const rows = (group, entries, defaultScope='patch') => entries.forEach(([id,name,min=0,max=16383,type='continuous',options=[],ownScope]) => {
  let scope=ownScope||defaultScope;
  if(['global','program','patch+global'].includes(type)){scope=type;type='continuous';}
  add(group,id,name,min,max,scope,type,Array.isArray(options)?options:[]);
});
const enumOptions = labels => labels.map((label,value)=>[value,label]);
rows('Performance',[[0,'Portamento'],[1,'Portamento bend'],[2,'Detune',0,16383,'continuous'],[3,'Detune de voces'],[4,'Unison',0,1,'enum',enumOptions(['No','Sí'])],[5,'Voces polifónicas',1,8],[6,'Voces en unísono',1,16],[7,'Opciones de portamento',0,15,'bitmask'],[11,'Separación de portamento',0,255],[12,'Rango de portamento',0,255]]);
rows('Performance',[[128,'Volumen del preset',0,16383],[129,'Opciones de pitch bend',0,63,'bitmask'],[130,'Sensibilidad pitch bend'],[131,'Transposición',0,16383,'signed'],[132,'Velocidad LFO performance'],[133,'Forma LFO performance',0,7,'enum',enumOptions(['Seno','Diente de sierra','Cuadrada','Sierra inversa','S&H','Triángulo','Sample & Hold','Ruido'])],[134,'Cantidad LFO performance'],[135,'Modos LFO performance',0,15,'bitmask']], 'program');
rows('LFO y modulación',[[256,'Punto de disparo LFO'],[257,'Velocidad LFO'],[258,'Fase LFO'],[259,'Cantidad canal 1'],[260,'Cantidad canal 2'],[261,'Modos LFO',0,15,'bitmask'],[262,'Forma LFO',0,7,'enum',enumOptions(['Seno','Diente de sierra','Cuadrada','Sierra inversa','S&H','Triángulo','Sample & Hold','Ruido'])],[263,'Envíos canal 1',0,7,'bitmask'],[264,'Modos canal 1',0,3,'bitmask'],[265,'Envíos canal 2',0,7,'bitmask'],[266,'Modos canal 2',0,3,'bitmask']]);
rows('Envolventes',[[384,'Filtro · ataque'],[385,'Filtro · caída'],[386,'Filtro · sustain'],[387,'Filtro · release'],[388,'Amplificador · ataque'],[389,'Amplificador · caída'],[390,'Amplificador · sustain'],[391,'Amplificador · release'],[392,'Canal 1 · ataque'],[393,'Canal 1 · delay'],[394,'Canal 2 · ataque'],[395,'Canal 2 · delay'],[396,'Pedal · release'],[397,'Modos envolvente filtro',0,31,'bitmask'],[398,'Modos envolvente amplificador',0,31,'bitmask']]);
rows('Oscilador 1',[[512,'Ancho de pulso'],[513,'Transposición',0,16383,'signed'],[517,'Estado',0,7,'bitmask'],[518,'Forma',0,2,'enum',enumOptions(['Pulso','Sierra','Triángulo'])],[521,'Trim PWM izquierda',0,255,'patch+global'],[522,'Trim PWM derecha',127,255,'patch+global'],[525,'Profundidad de modulación',6,63],[526,'Profundidad PWM',0,255],[527,'Desplazamiento PWM',0,255,'patch+global'],[528,'Caos',0,63,'patch+global'],[529,'Error VPO',0,31,'patch+global'],[530,'Velocidad de deriva',0,63,'patch+global'],[531,'Caos error VPO',0,63,'patch+global'],[532,'Frecuencia inicial automática',0,127,'patch+global'],[533,'Rango envolvente filtro',1,63],[535,'Cuantización',0,5,'enum',enumOptions(['Octavas','Semitonos','Libre','± octavas','± semitonos','± libre'])]]);
rows('Oscilador 2',[[514,'Ancho de pulso'],[515,'Transposición',0,16383,'signed'],[516,'Modo',0,3,'bitmask'],[519,'Estado',0,2,'enum',enumOptions(['Medio','Completo','Apagado'])],[520,'Forma',0,2,'enum',enumOptions(['Pulso','Sierra','Triángulo'])],[523,'Trim PWM izquierda',0,255,'patch+global'],[524,'Trim PWM derecha',127,255,'patch+global'],[534,'Profundidad de modulación',6,63],[536,'Cuantización',0,5,'enum',enumOptions(['Octavas','Semitonos','Libre','± octavas','± semitonos','± libre'])],[537,'Profundidad PWM 2',0,255]]);
rows('Filtro',[[640,'Cutoff'],[641,'Resonancia'],[642,'Cantidad de envolvente'],[643,'Ruido'],[644,'Modos filtro',0,3,'bitmask'],[645,'Trim resonancia',0,255,'patch+global'],[646,'Trim resonancia 4 polos',0,255,'patch+global'],[647,'Rango frecuencia',0,127],[648,'Offset cero 2 polos',0,48,'patch+global'],[649,'Offset cero 4 polos',0,48,'patch+global'],[650,'Rango de modulación',0,127],[652,'Caos envolvente filtro',0,31,'patch+global'],[653,'Rango LFO',0,127],[654,'Caos filtro',0,63,'patch+global'],[655,'Velocidad deriva filtro',0,63,'patch+global'],[656,'Offset seguimiento',0,63,'patch+global'],[657,'Rango pedal',0,96],[658,'Error VPO filtro',0,63,'patch+global'],[659,'Caos error VPO filtro',0,63,'patch+global'],[660,'Frecuencia inicial',0,127,'patch+global'],[664,'Cantidad seguimiento',0,64],[665,'Linealidad ataque envolvente',0,31,'patch+global'],[666,'Linealidad caída envolvente',0,31,'patch+global']]);
const sources=['Vacío','Presión canal','Aftertouch polifónico','Soplo','Envolvente canal 1','Envolvente canal 2','Canal 1','Canal 2','Expresión','Cutoff','Envolvente filtro','Seguimiento teclado','Seguimiento polifónico','Envolvente volumen','LFO principal','LFO secundario','Ruido','Rueda modulación','Oscilador 1','Oscilador 2','Pulso 1','Pulso 2','Pitch bend','Resonancia','Slew voz','Canal performance','Pan izquierda','Pan derecha','Velocidad tecla','Spread','General 1','General 2','General 3','General 4','Rueda arriba','Rueda abajo','MPE timbre','MPE pitch','MPE presión','8L8R','Flip-flop','Spiral','Deriva OSC1','Deriva OSC2','Deriva filtro'];
const destinations=['Vacío','Entrada Butter','Envolvente filtro ataque','Envolvente filtro caída','Frecuencia filtro','Modulación filtro','Ruido filtro','Envolvente filtro release','Resonancia','Envolvente filtro sustain','Envolvente amp ataque','Envolvente amp caída','Envolvente amp release','Envolvente amp sustain','Cantidad canal 1','Cantidad canal 2','Fase LFO','Velocidad LFO','Ancho pulso OSC1','Transposición OSC1','Detune','Ancho pulso OSC2','Transposición OSC2','Pan','Portamento','Cantidad LFO performance','Velocidad LFO performance','Afinación maestra','Detune de voces','Volumen','LFO cutoff','Modulación OSC1','Envolvente OSC1','Modulación OSC2','Envolvente OSC2','Modulación pulso 1','Modulación pulso 2','Modulación pan izquierda','Modulación pan derecha','Cantidad deriva osciladores','Velocidad deriva osciladores','Cantidad deriva filtro','Velocidad deriva filtro'];
for(let bus=0;bus<8;bus++){
  const base=768+bus;
  add('Matriz de modulación',base,`Bus ${bus+1} · cantidad`,0,16383,'patch','signed');
  add('Matriz de modulación',776+bus*2,`Bus ${bus+1} · fuente`,0,44,'patch','enum',enumOptions(sources));
  // El manual contradice el rango 0–33 con una enumeración explícita que llega a 42.
  // Se conservan las 43 opciones para leer y exportar copias existentes.
  add('Matriz de modulación',777+bus*2,`Bus ${bus+1} · destino`,0,42,'patch','enum',enumOptions(destinations));
}
rows('Arpegiador',[[1024,'Activado',0,1,'enum',enumOptions(['No','Sí'])],[1025,'Modo',0,11,'enum',enumOptions(['Arriba','Abajo','Inclusivo','Exclusivo','Aleatorio','Orden','Arriba ×2','Abajo ×2','Arriba ×3','Abajo ×3','Arriba ×2/×3','Abajo ×2/×3'])],[1026,'Retención',0,1,'enum',enumOptions(['No','Sí'])],[1027,'División',0,6,'enum',enumOptions(['1/4','1/8','1/16','1/32','1/4 tresillo','1/8 tresillo','1/16 tresillo'])],[1028,'Gate',0,99],[1029,'Sincronía',0,1,'enum',enumOptions(['Global','Retrigger'])],[1030,'Octavas',1,6],[1031,'Swing',0,10],[1032,'Repetición',0,10]]);
rows('MIDI y teclado',[[1152,'Transposición MIDI',0,127],[1153,'Tempo del preset',40,240],[1280,'Punto de split',0,127]],'program');
// Ajustes de programa/globales del manual. Se muestran aparte y requieren habilitación explícita.
rows('Ajustes globales',[[8,'Suavizado aftertouch',0,127,'global'],[9,'Prioridad unísono',0,2,'enum',enumOptions(['Abajo','Arriba','Última']),'global'],[10,'Prioridad acorde',0,2,'enum',enumOptions(['Abajo','Arriba','Última']),'global'],[136,'Rango MPE inferior',0,96,'global'],[137,'Rango MPE superior',0,96,'global'],[904,'Estilo de mandos',0,1,'enum',enumOptions(['Extendido','Purista']),'global'],[911,'Opciones UI',0,7,'bitmask','global'],[912,'Modo Atrophy',0,1,'enum',enumOptions(['Solo lectura','Edición avanzada']),'global'],[1154,'Tempo global',40,240,'global'],[1155,'Sincronía MIDI',0,2,'enum',enumOptions(['Interna','USB','DIN']),'global'],[1156,'Opciones Song',0,31,'bitmask','global'],[1157,'Canal Upper RX',0,17,'enum',enumOptions([...Array.from({length:16},(_,i)=>'Canal '+(i+1)),'Todos','Ninguno']),'global'],[1158,'Canal Lower RX',0,17,'enum',enumOptions([...Array.from({length:16},(_,i)=>'Canal '+(i+1)),'Todos','Ninguno']),'global'],[1159,'Canal Upper TX',0,16,'enum',enumOptions([...Array.from({length:16},(_,i)=>'Canal '+(i+1)),'Canal RX']),'global'],[1160,'Canal Lower TX',0,16,'enum',enumOptions([...Array.from({length:16},(_,i)=>'Canal '+(i+1)),'Canal RX']),'global'],[1161,'Control MIDI local',0,255,'bitmask','global'],[1162,'Reenvío MIDI',0,255,'bitmask','global'],[1163,'Control USB',0,15,'bitmask','global'],[1164,'Control DIN',0,15,'bitmask','global'],[1165,'Perfil MPE',0,2,'enum',enumOptions(['Desactivado','Simple','Zonas']),'global'],[1166,'Transposición global',0,127,'global'],[1281,'Curva de velocidad',0,2,'enum',enumOptions(['Suave','Media','Dura']),'global'],[1282,'Escala de velocidad',0,127,'global'],[1283,'Asignación aftertouch',0,1,'enum',enumOptions(['Presión canal','Aftertouch polifónico']),'global'],[1284,'Curva aftertouch',0,2,'enum',enumOptions(['Suave','Media','Dura']),'global'],[1536,'ID SysEx',0,15,'global']], 'global');
rows('Ajustes globales',[[267,'Trim LFO',0,255,'patch+global'],[268,'Opciones de comportamiento LFO',0,3,'patch+global','bitmask'],[1408,'Asignación pedal sustain',0,6,'enum',enumOptions(['Patch +','Patch −','Programa +','Programa −','Sustain','Hold','Sostenuto'])],[1409,'Polaridad pedal sustain',0,2,'enum',enumOptions(['Negativa','Positiva','Desactivada'])],[1410,'Latch interno sustain',0,1,'enum',enumOptions(['Desactivado','Activado'])],[1411,'Asignación pedal programa',0,6,'enum',enumOptions(['Patch +','Patch −','Programa +','Programa −','Sustain','Hold','Sostenuto'])],[1412,'Polaridad pedal programa',0,2,'enum',enumOptions(['Negativa','Positiva','Desactivada'])],[1413,'Latch interno programa',0,1,'enum',enumOptions(['Desactivado','Activado'])],[1414,'Asignación pedal hold',0,6,'enum',enumOptions(['Patch +','Patch −','Programa +','Programa −','Sustain','Hold','Sostenuto'])],[1415,'Polaridad pedal hold',0,2,'enum',enumOptions(['Negativa','Positiva','Desactivada'])],[1416,'Latch interno hold',0,1,'enum',enumOptions(['Desactivado','Activado'])],[1417,'Asignación pedal vibrato',0,8,'enum',enumOptions(['Filtro','Vibrato','Ataque','Release','Decay','General 1','General 2','General 3','General 4'])],[1418,'Polaridad pedal vibrato',0,2,'enum',enumOptions(['Negativa','Positiva','Desactivada'])],[1419,'Límite inferior pedal vibrato',0,255],[1420,'Límite superior pedal vibrato',0,255],[1421,'Asignación pedal filtro',0,8,'enum',enumOptions(['Filtro','Vibrato','Ataque','Release','Decay','General 1','General 2','General 3','General 4'])],[1422,'Polaridad pedal filtro',0,2,'enum',enumOptions(['Negativa','Positiva','Desactivada'])],[1423,'Límite inferior pedal filtro',0,255],[1424,'Límite superior pedal filtro',0,255],[1664,'Desactivar voces 1–8',0,255,'bitmask'],[1665,'Desactivar voces 9–16',0,255,'bitmask'],[1666,'Ignorar calibración PWM voces 1–8',0,255,'bitmask'],[1667,'Ignorar calibración PWM voces 9–16',0,255,'bitmask'],[1668,'Ignorar calibración VCO voces 1–8',0,255,'bitmask'],[1669,'Ignorar calibración VCO voces 9–16',0,255,'bitmask']], 'global');

// Documented bit assignments for switches on the instrument panel.
const PANEL_SWITCH_BITS = new Map([
  [7, [[1,'Igualar'], [2,'Cuantizar'], [4,'Bend'], [8,'Exponencial']]],
  [129, [[1,'Bend solo OSC 2'], [2,'Bend personalizado'], [4,'OSC 1'], [8,'OSC 2'], [16,'Upper'], [32,'Lower']]],
  [135, [[1,'Seguimiento'], [2,'Envolvente'], [4,'Sync tempo'], [8,'Disparo LFO']]],
  [261, [[1,'Seguimiento LFO'], [2,'Env. 2 → LFO'], [4,'Sync tempo'], [8,'Disparo LFO']]],
  [263, [[1,'OSC 1'], [2,'OSC 2'], [4,'Filtro']]],
  [264, [[1,'Cuantizar'], [2,'Invertir']]],
  [265, [[1,'PWM 1'], [2,'PWM 2'], [4,'Volumen']]],
  [266, [[1,'Cuantizar'], [2,'Invertir']]],
  [516, [[1,'Sync OSC 2'], [2,'Env. filtro']]],
  [517, [[1,'Nivel OSC 1'], [2,'Invertir LFO frecuencia'], [4,'Invertir LFO PWM']]],
  [644, [[1,'Seguimiento filtro'], [2,'4 polos']]]
]);

// Physical evidence recorded in docs/parametros-upper.md and docs/retorno-midi.md.
const UPPER_TEST_RANGES = [[0, 6], [128, 128], [256, 266], [384, 396], [512, 515], [642, 643], [768, 775]];
const PHYSICAL_RETURN_TESTED = new Set([0, 2, 3, 640, 641]);

const ACTIVE_PRESET_TESTED = new Set([
  7, 11, 12, 397, 398, 516, 517, 518, 519, 520, 525, 526, 533, 534, 535, 536, 537,
  644, 657, 664, 776, 777, 778, 779, 782, 783, 784, 785, 786, 787, 788,
  789, 790, 791, 1024, 1025, 1026, 1027, 1028, 1029, 1030, 1031, 1032, 1152, 1153
]);

const GLOBAL_NRPN_TESTED = new Set([
  8, 9, 10, 136, 137, 904, 911, 912, 1154, 1155, 1156, 1157, 1158, 1159, 1160, 1161, 1162, 1163, 1164, 1166, 1281, 1282, 1283, 1284,
  ...Array.from({length:17}, (_, index) => 1408 + index)
]);

const FILTER_RANGE_TESTED = new Set([647, 650, 653]);
const PROGRAM_NRPN_TESTED = new Set([129, 130, 131, 132, 133, 134, 135, 1280]);

const GLOBAL_READ_MAP_ONLY = new Set([1536, 1664, 1665, 1666, 1667, 1668, 1669]);

const MANUAL_MIDI_ROUTING = new Set([1157, 1162]);
const UPPER_RX_EDIT_VALUES = new Set([0, 16]);
const MIDI_FORWARD_USB_DIN = 2;

const PATCH_ATROPHY_NRPN_TESTED = new Set([
  267, 268, 521, 522, 523, 524, 527, 528, 529, 530, 531, 532,
  645, 646, 648, 649, 652, 654, 655, 656, 658, 659, 660, 665, 666
]);

function isMatrixDestination(id) {
  return id >= 777 && id <= 791 && id % 2 === 1;
}

// Verified on the Desktop with firmware 0.3.124. Keep the full file range above.
function canApplyLiveParameter(id, value) {
  return !isMatrixDestination(id) || value <= 33;
}

function parameterValidation(id) {
  let evidence = 'Documentado en el manual';
  if (UPPER_TEST_RANGES.some(([first, last]) => id >= first && id <= last)) {
    evidence = 'Envío NRPN y restauración en Upper comprobados';
  } else if (id === 640 || id === 641) {
    evidence = 'Envío MIDI comprobado';
  } else if (ACTIVE_PRESET_TESTED.has(id)) {
    evidence = 'Envío y restauración en el sonido activo comprobados';
  } else if (id === 780 || id === 781) {
    evidence = 'Envío NRPN y restauración comprobados en el bus 3';
  } else if (FILTER_RANGE_TESTED.has(id)) {
    evidence = 'Envío y restauración en el sonido activo comprobados';
  } else if (PROGRAM_NRPN_TESTED.has(id)) {
    evidence = 'Envío NRPN y restauración en Current Program comprobados';
  } else if (PATCH_ATROPHY_NRPN_TESTED.has(id)) {
    evidence = 'Envío y restauración en Atrophy del preset comprobados';
  } else if (GLOBAL_NRPN_TESTED.has(id)) {
    evidence = 'Envío NRPN y restauración en Globals comprobados';
  } else if (GLOBAL_READ_MAP_ONLY.has(id)) {
    evidence = id === 1536 || id === 1664
      ? 'Solo lectura: el NRPN cambió otro campo de Globals'
      : 'Lectura según el mapa de Globals; envío pendiente';
  } else if (id === 1165) {
    evidence = 'Cambio y restauración del perfil comprobados en Globals';
  }
  return {
    evidence,
    feedback: PHYSICAL_RETURN_TESTED.has(id) ? 'Confirmado' : id === 1165 ? 'Menú físico comprobado por lectura SysEx' : 'Pendiente',
    rangeNote: id === 1157 ? 'Edición verificada entre Canal 1 y Todos.'
      : id === 1162 ? 'Edición verificada para USB → DIN.'
      : isMatrixDestination(id) ? 'En firmware 0.3.124, los destinos 34–42 se convierten en 33 al enviarlos por MIDI.' : ''
  };
}
