'use strict';
// Small, dependency-free translation layer. Spanish remains the canonical UI text.
const UI_EN = new Map(Object.entries({
  "Generador C · Atrophy":"Generator C · Atrophy",
  "Biblioteca del generador C":"Generator C library",
  "Exportar biblioteca C":"Export library C",
  "Importar biblioteca C":"Import library C",
  "Conecta el UB-Xa D para variar el perfil Atrophy del sonido activo.":"Connect the UB-Xa D to vary the active sound’s Atrophy profile.",
  "Ajustes del generador C no válidos.":"Invalid Generator C settings.",
  "No se pudo identificar el perfil Atrophy global.":"Could not identify the global Atrophy profile.",
  "El generador C solo puede enviar el búfer Upper Patch.":"Generator C can only send to the Upper Patch edit buffer.",
  "Upper y el programa activo no coinciden. Vuelve a leer el sonido.":"Upper and the active program do not match. Read the sound again.",
  "Respaldo de Atrophy no válido.":"Invalid Atrophy backup.",

  "Generador B · Ajustes extendidos":"Generator B · Extended settings",
  "Biblioteca del generador B":"Generator B library",
  "Exportar biblioteca B":"Export library B",
  "Importar biblioteca B":"Import library B",
  "Conecta el UB-Xa D para variar los ajustes extendidos del sonido activo.":"Connect the UB-Xa D to vary the active sound’s extended settings.",
  "Ajustes del generador B no válidos.":"Invalid Generator B settings.",
  "El firmware no es compatible con este generador.":"This firmware is not supported by this generator.",
  "Variación guardada en la biblioteca del generador.":"Variation saved to the generator library.",
  "El archivo de biblioteca del generador es demasiado grande.":"The generator library file is too large.",
  "Formato de biblioteca no compatible con este generador.":"Unsupported library format for this generator.",
  "La biblioteca del generador admite 128 ajustes.":"The generator library stores up to 128 variations.",
  "Biblioteca del generador importada.":"Generator library imported.",

  'Generar por MIDI':'Generate over MIDI','Niveles para deshacer':'Undo levels',

  "Generador A · Sonidos":"Generator A · Sounds",
  "Intensidad":"Intensity",
  "Sutil":"Subtle",
  "Normal":"Normal",
  "Extremo":"Extreme",
  "Deshacer variación":"Undo variation",
  "Descargar respaldo SysEx":"Download SysEx backup",
  "El UB-Xa D está en modo normal (Split y Double apagados)":"The UB-Xa D is in normal mode (Split and Double off)",
  "Conecta el UB-Xa D para generar una variación del sonido activo.":"Connect the UB-Xa D to generate a variation of the active sound.",
  "Biblioteca del generador A":"Generator A library",
  "Nombre del ajuste":"Variation name",
  "Guardar variación":"Save variation",
  "Ajuste guardado":"Saved variation",
  "Cargar por MIDI":"Load over MIDI",
  "Exportar biblioteca A":"Export library A",
  "Importar biblioteca A":"Import library A",
  "Ajustes del generador A no válidos.":"Invalid Generator A settings.",
  "La ruta de modulación debe incluir fuente, destino e intensidad.":"A modulation route must include its source, destination, and depth.",
  "Elige una intensidad válida.":"Choose a valid intensity.",
  "El firmware no es compatible con el generador A.":"This firmware is not supported by Generator A.",
  "Falta una lectura restaurable para algún parámetro.":"A parameter is missing a value that can be restored.",
  "El sonido activo cambió desde la copia de seguridad.":"The active sound has changed since the backup.",
  "El MIDI está ocupado o desconectado.":"MIDI is busy or disconnected.",
  "Cambió la conexión o el programa MIDI durante la operación.":"The MIDI connection or program changed during the operation.",
  "No hay cambios compatibles para este sonido.":"There are no compatible changes for this sound.",
  "Confirma que Split y Double están apagados.":"Confirm that Split and Double are off.",
  'Activa Program Change Tx en el canal del editor para detectar cambios de sonido.':'Enable Program Change Tx on the editor channel to detect sound changes.',
  "Comprueba el canal Upper RX y la recepción NRPN por USB.":"Check the Upper RX channel and USB NRPN reception.",
  "Comprobando el sonido activo y guardando el respaldo…":"Checking the active sound and saving the backup…",
  "La lectura no coincide con la variación. El respaldo está disponible.":"Readback differs from the variation. The backup is available.",
  "Variación aplicada y comprobada por SysEx. Deshacer está disponible.":"Variation applied and verified by SysEx. Undo is available.",
  "Usa la conexión MIDI con la que se guardó el respaldo.":"Use the MIDI connection that saved the backup.",
  "Los ajustes globales cambiaron desde el respaldo.":"Global settings have changed since the backup.",
  "La restauración no coincide con el respaldo. El respaldo sigue disponible.":"The restored sound differs from the backup. The backup is still available.",
  "Restauración comprobada por SysEx.":"Restoration verified by SysEx.",
  "Variación guardada en la biblioteca A.":"Variation saved to library A.",
  "La biblioteca del generador A es demasiado grande.":"The Generator A library is too large.",
  "Formato de biblioteca del generador A no compatible.":"Unsupported Generator A library format.",
  "La biblioteca del generador A admite 128 ajustes.":"The Generator A library stores up to 128 variations.",
  "Biblioteca del generador A importada.":"Generator A library imported.",
  "Lectura del generador completada.":"Generator read complete.",

  'Edición verificada entre Canal 1 y Todos.':'Editing verified between Channel 1 and All.',
  'Edición verificada para USB → DIN.':'Editing verified for USB → DIN.',
  'Solo lectura: el NRPN cambió otro campo de Globals':'Read only: the NRPN changed a different Globals field',
  'Lee los ajustes globales con el editor en el canal 1 para habilitar este control.':'Read global settings with the editor on channel 1 to enable this control.',

  'Retorno MIDI de mandos maestros':'MIDI feedback for master controls',
  'Volumen maestro':'Master volume','Volumen del preset':'Preset volume','Afinación maestra':'Master tune',

  "Nombre del preset":"Preset name",
  "Datos Atrophy listos para editar.":"Atrophy data ready to edit.",
  "El volcado no contiene datos Atrophy reconocidos.":"The dump contains no recognized Atrophy data.",
  "Los cambios se aplican solo a la copia local.":"Changes apply to the local copy only.",
  "Parámetro Atrophy aplicado a la copia local.":"Atrophy parameter applied to the local copy.",
  "Panorama original restaurado en la copia.":"Original panning restored in the copy.",
  "Valor de Atrophy fuera de rango.":"Atrophy value out of range.",
  "Panorama fuera de rango.":"Panning value out of range.",
  "La copia SysEx está incompleta.":"The SysEx copy is incomplete.",
  "Formato de preset no compatible.":"Unsupported preset format.",
  "Valores de sonido no válidos.":"Invalid sound values.",
  "El sonido contiene parámetros o valores fuera de rango.":"The sound contains out-of-range parameters or values.",
  "Escribe un nombre para el sonido.":"Enter a name for the sound.",
  "El archivo de sonido es demasiado grande.":"The sound file is too large.",
  "Formato de sonido no válido.":"Invalid sound format.",
  "El volcado completo se guardó en la biblioteca local.":"The complete dump was saved to the local library.",
  "Volcado SysEx incompleto.":"Incomplete SysEx dump.",
  "El UB-Xa D rechazó la solicitud de lectura.":"The UB-Xa D rejected the read request.",
  "Trama SysEx no válida.":"Invalid SysEx frame.",
  "Se interrumpió el volcado SysEx.":"The SysEx dump was interrupted.",
  "Cabecera SysEx no compatible.":"Unsupported SysEx header.",
  "Tamaño de preset no compatible.":"Unsupported preset size.",
  "Paquete SysEx dañado.":"Corrupt SysEx packet.",
  "Paquete SysEx fuera de orden.":"SysEx packet out of order.",
  "El volcado supera el tamaño anunciado.":"The dump exceeds its declared size.",
  "El archivo contiene datos fuera de tramas SysEx.":"The file contains data outside SysEx frames.",
  "El archivo termina con una trama SysEx incompleta.":"The file ends with an incomplete SysEx frame.",
  "El archivo no contiene sonidos SysEx.":"The file contains no SysEx sounds.",
  "El archivo incluye un mensaje que no pertenece a un volcado UB-Xa D.":"The file contains a message that does not belong to a UB-Xa D dump.",
  "El archivo incluye un tipo de mensaje SysEx no compatible.":"The file contains an unsupported SysEx message type.",
  "Un preset del archivo está incompleto.":"A preset in the file is incomplete.",
  "El archivo no contiene un preset de banco A–D.":"The file does not contain a preset from banks A–D.",
  "Falta la cabecera de un preset SysEx.":"A SysEx preset header is missing.",
  "Los paquetes de un preset no coinciden con el modelo de su cabecera.":"A preset’s packets do not match the model in its header.",
  "El último preset del archivo está incompleto.":"The last preset in the file is incomplete.",
  "El archivo no contiene ningún preset completo.":"The file contains no complete presets.",
  "El banco duplicado no contiene las 128 posiciones consecutivas.":"The duplicate bank does not contain 128 consecutive slots.",
  'Copiar panel al SysEx local':'Copy panel to local SysEx',
  'La copia SysEx ya coincide con los valores compatibles del panel.':'The SysEx copy already matches the supported panel values.',
  'Valores del panel guardados en la copia SysEx.':'Panel values saved in the local SysEx copy.',
  'Copia SysEx actualizada. Puedes exportarla desde Atrophy.':'SysEx copy updated. Export it from Atrophy.',
  'Copia de ajustes globales':'Global settings backup','Leer ajustes globales':'Read global settings',
  'Descargar ajustes globales':'Download global settings','Perfil Atrophy global':'Global Atrophy profile',
  'Ajustes globales leídos · firmware':'Global settings read · firmware',
  'Volcado descargable. Mapa global sin confirmar para este firmware.':'Dump available. The global map is unverified for this firmware.',
  'Consulta los ajustes compatibles y descarga un respaldo SysEx.':'View supported settings and download a SysEx backup.',
  'Lectura de ajustes globales completada.':'Global settings read complete.',
  'Comparar copias globales':'Compare global backups','Copia anterior':'Before backup','Copia posterior':'After backup',
  'Elige dos copias Globals para compararlas.':'Choose two Globals backups to compare.',
  'Ajuste':'Setting','Antes':'Before','Después':'After',
  'Las copias son idénticas.':'The backups are identical.',
  'Selecciona un volcado Globals completo del UB-Xa D.':'Select a complete UB-Xa D Globals dump.',
  'Las dos copias deben tener el mismo firmware.':'Both backups must use the same firmware.',
  'El archivo es demasiado grande para una copia Globals.':'The file is too large for a Globals backup.',
  'Perfil MPE':'MPE profile','Aplicar perfil MPE':'Apply MPE profile',
  'Comprobando el perfil MPE en el sintetizador…':'Checking the MPE profile on the synthesizer…',
  'Perfil MPE sin lectura compatible.':'No supported MPE profile reading.',
  'Perfil MPE leído del sintetizador.':'MPE profile read from the synthesizer.',
  'Cambio de perfil MPE confirmado por SysEx.':'MPE profile change verified by SysEx.',
  'El sintetizador respondió con un perfil MPE distinto del solicitado.':'The synthesizer reported a different MPE profile.',
  'No se pudo confirmar el perfil MPE. Vuelve a leer los ajustes globales.':'Could not verify the MPE profile. Read the global settings again.',
  'Lee los ajustes globales para ver el perfil actual.':'Read global settings to view the current profile.',
  'Para cambiar de perfil, habilita la edición en Ajustes globales · extendido y selecciona el canal 1.':'To change the profile, enable editing in Global settings · extended and select channel 1.',
  'Atrophy por sonido':'Atrophy per sound','Sonido de la biblioteca':'Library sound',
  'Asociar perfil actual':'Link current profile','Quitar asociación':'Remove link',
  'Guarda el perfil que estás editando para un sonido de la biblioteca.':'Save the profile you are editing for a sound in the library.',
  'Este sonido tiene un perfil Atrophy asociado.':'This sound has a linked Atrophy profile.',
  'Perfil Atrophy guardado para este sonido.':'Atrophy profile saved for this sound.',
  'Perfil Atrophy desvinculado del sonido.':'Atrophy profile unlinked from the sound.',
  'Perfil Atrophy asociado cargado en la copia local.':'Linked Atrophy profile loaded in the local copy.',
  'Perfil original recuperado en la copia local.':'Original profile restored in the local copy.',
  'Perfil Atrophy asociado no válido.':'Invalid linked Atrophy profile.',
  'La copia del sonido cambió. Vuelve a seleccionarla.':'The sound copy changed. Select it again.',
  '— Selecciona un sonido —':'— Select a sound —','— elegir —':'— Select —',
  'Elige un sonido y escribe un nombre.':'Select a sound and enter a name.',
  'Nombre local actualizado. El volcado original permanece intacto.':'Local name updated. The original dump is unchanged.',
  'Copia eliminada de este navegador. El sintetizador no se ha modificado.':'Copy removed from this browser. The synthesizer is unchanged.',
  'Elige hasta 512 archivos SysEx de máximo 2 MB cada uno.':'Choose up to 512 SysEx files of 2 MB each.',
  'La copia JSON supera el límite de 20 MB.':'The JSON backup exceeds the 20 MB limit.',
  'Formato de biblioteca no compatible.':'Unsupported library backup format.',
  'La copia contiene un volcado SysEx no válido.':'The backup contains an invalid SysEx dump.',
  'La ubicación de un sonido no coincide con su volcado.':'A sound’s slot does not match its dump.',
  'La copia contiene un identificador de biblioteca no válido.':'The backup contains an invalid library identifier.',
  'Lectura del banco cancelada.':'Bank read cancelled.',
  'El UB-Xa D no completó la respuesta SysEx.':'The UB-Xa D did not complete its SysEx reply.',
  'La selección MIDI cambió durante la autorización.':'The selected MIDI ports or channel changed during authorization.',
  'La selección MIDI cambió antes de iniciar la lectura.':'The selected MIDI ports or channel changed before the scan started.',
  'Comprueba los puertos y el permiso SysEx.':'Check the MIDI ports and SysEx permission.',
  'Filtro · error de voltios por octava':'Filter · volts-per-octave error',
  'Filtro · deriva de voltios por octava':'Filter · volts-per-octave drift',
  'Filtro · nota de referencia':'Filter · reference note',
  'VCA · sesgo con filtro de 2 polos':'VCA · bias with 2-pole filter',
  'VCA · sesgo en unísono':'VCA · unison bias','VCA · sesgo principal':'VCA · main bias',
  'VCA · linealidad de ataque':'VCA · attack linearity','VCA · linealidad de caída':'VCA · decay linearity',
  'VCA · variación de envolvente':'VCA · envelope variation',
  'Con seguimiento de teclado activo, a 63 el ruido filtrado fue más brillante que a 0 al disparar una nota grave.':'With keyboard tracking active, filtered noise was brighter at 63 than at 0 when a low note was triggered.',
  'Con seguimiento activo, subir la referencia oscureció la nota grave de prueba y dio más brillo a la aguda.':'With tracking active, raising the reference darkened the low test note and brightened the high one.',
  'Con el filtro de 2 polos activo, 255 dio mucho más nivel de salida que 48.':'With the 2-pole filter active, 255 gave a much higher output level than 48.',
  'Con el unísono activo, 255 produjo más nivel de salida que 64.':'With unison active, 255 gave a higher output level than 64.',
  'En la nota de prueba, 64 dejó la salida cerca del ruido de fondo y 255 recuperó el nivel sostenido.':'On the test note, 64 left the output close to the noise floor, and 255 restored the sustained level.',
  'Con la envolvente del VCA activa, 31 produjo un ataque inicial más suave que 0.':'With the VCA envelope active, 31 produced a softer initial attack than 0.',
  'Con la envolvente del VCA activa, 31 mantuvo más nivel al final de la caída que 0.':'With the VCA envelope active, 31 retained a higher level at the end of the decay than 0.',
  'En dos series de 16 notas repetidas, 31 elevó la variación de nivel y el RMS mediano frente a 0; al volver a 0, ambas medidas regresaron cerca de sus controles.':'In two runs of 16 repeated notes, 31 increased level variation and median RMS compared with 0. Returning to 0 brought both measurements close to their starting values.',
  'Envío NRPN y restauración en Globals comprobados':'NRPN transmission and restoration verified in Globals',
  'Actualiza los valores de Ajustes globales · extendido y descarga una copia SysEx.':'Update the values in Global settings · extended and download a SysEx backup.',
  'Leer controles del panel':'Read panel controls','Lectura del panel completada.':'Panel read complete.',
  '— indica que el editor todavía no tiene una lectura de ese control.':'— indicates that the editor has no reading for that control yet.',
  'Envío NRPN y restauración en Current Program comprobados':'NRPN transmission and restoration verified in Current Program',
  'Igualar':'Match','Cuantizar':'Quantize','Exponencial':'Exponential',
  'Bend solo OSC 2':'Bend OSC 2 only','Bend personalizado':'Custom bend',
  'Seguimiento':'Tracking','Envolvente':'Envelope','Sync tempo':'Tempo sync','Disparo LFO':'LFO trigger',
  'Seguimiento LFO':'LFO tracking','Env. 2 → LFO':'Env. 2 → LFO','Invertir':'Invert',
  'Sync OSC 2':'OSC 2 sync','Env. filtro':'Filter envelope','Nivel OSC 1':'OSC 1 level',
  'Invertir LFO frecuencia':'Invert frequency LFO','Invertir LFO PWM':'Invert PWM LFO',
  'Seguimiento filtro':'Filter tracking','4 polos':'4-pole',
  'Los valores de Atrophy se conservan en la instantánea. Para editarlos, usa un perfil SysEx en Atrophy.':'The snapshot retains its Atrophy values. To edit them, use a SysEx profile in Atrophy.',
  'Lectura según el mapa de Globals; envío pendiente':'Read using the Globals map. MIDI transmission remains unverified.',
  'Desactivar voces 1–8':'Disable voices 1–8','Desactivar voces 9–16':'Disable voices 9–16',
  'Envío y restauración en Atrophy del preset comprobados':'Transmission and restoration verified in the preset’s Atrophy settings',
  'Elige un perfil Atrophy de 1 a 8.':'Choose an Atrophy profile from 1 to 8.',
  'Validación por control':'Validation by control',
  'Pruebas realizadas con el UB-Xa D Desktop, firmware 0.3.124. La cobertura corresponde a los valores probados.':'Tests used a UB-Xa D Desktop running firmware 0.3.124. Results cover the values tested.',
  'Prueba':'Test','Retorno físico':'Hardware feedback','Confirmado':'Confirmed','Pendiente':'Pending',
  'Documentado en el manual':'Documented in the manual',
  'Envío NRPN y restauración en Upper comprobados':'NRPN transmission and restoration verified in Upper',
  'Envío MIDI comprobado':'MIDI transmission verified',
  'Lectura Upper comprobada para Pulso y Sierra':'Upper read verified for Pulse and Saw',
  'Envío NRPN y restauración comprobados en el bus 3':'NRPN transmission and restoration verified on bus 3',
  'Cambio y restauración del perfil comprobados en Globals':'Profile change and restoration verified in Globals',
  'Menú físico comprobado por lectura SysEx':'Hardware menu change verified by SysEx read',
  'Envío y restauración en el sonido activo comprobados':'Transmission and restoration verified on the active sound',
  'En firmware 0.3.124, los destinos 34–42 se convierten en 33 al enviarlos por MIDI.':'On firmware 0.3.124, destinations 34–42 are converted to 33 when sent via MIDI.',
  'Envío MIDI disponible para destinos 0–33.':'MIDI transmission is available for destinations 0–33.',
  'Se omitieron los destinos de matriz superiores a 33 al aplicar el sonido.':'Matrix destinations above 33 were skipped when applying the sound.',
  'Programa actual':'Current program','Leer programa actual':'Read current program',
  'Descargar programa SysEx':'Download program SysEx','Abrir copia de programa':'Open a program backup',
  'Lee el programa o abre un volcado Current Program para comparar Upper y Lower.':'Read the program or open a Current Program dump to compare Upper and Lower.',
  'Comparar parámetros Upper y Lower':'Compare Upper and Lower settings','Solo diferencias':'Differences only',
  'Los parámetros reconocidos coinciden.':'The recognized settings match.',
  'Programa actual: captura disponible.':'Current program: snapshot available.',
  'Volcado descargable. Mapa de programa sin confirmar para este firmware.':'Dump available. The program layout is unverified for this firmware.',
  'El archivo es demasiado grande para una copia de programa.':'The file is too large for a program backup.',
  'Selecciona un volcado Current Program completo del UB-Xa D.':'Select a complete UB-Xa D Current Program dump.',
  'Lectura del programa actual completada.':'Current program read complete.',
  'Sin lectura de preset':'No preset read','Sonido activo':'Active sound',
  'Panel':'Panel','Biblioteca':'Library','Activar MIDI':'Enable MIDI','Entrada MIDI':'MIDI input','Salida MIDI':'MIDI output','Canal':'Channel','Simular filtro':'Simulate filter',
  'Panel de control · MIDI bidireccional · NRPN de 14 bits':'Control panel · bidirectional MIDI · 14-bit NRPN','Conexión MIDI':'MIDI connection','Secciones del editor':'Editor sections',
  'Leer Upper':'Read Upper','Leer Lower':'Read Lower','Banco':'Bank','Programa':'Program','Leer posición':'Read slot','Lectura SysEx · no cambia ni guarda programas':'SysEx read · does not change or save programs','Conecta el UB-Xa D para leer Upper, Lower o una posición de banco.':'Connect the UB-Xa D to read Upper, Lower, or a bank slot.',
  'PANEL DEL INSTRUMENTO':'INSTRUMENT PANEL','Disposición por secciones · controles directos y extendidos':'Section layout · direct and extended controls','Panel de control con controles del sintetizador':'Synthesizer control panel',
  'Mandos de preset, matriz de modulación y arpegiador. Los controles sin lectura aparecen como desconocidos.':'Preset controls, modulation matrix, and arpeggiator. Controls without a read value appear as unknown.','Habilitar ajustes globales y de sistema':'Enable global and system settings','El catálogo sigue la tabla NRPN del manual. Cutoff y resonancia se comprobaron en ambos sentidos; el retorno físico de portamento, detune y detune de voces fue confirmado por el usuario. En total, 46 parámetros se comprobaron por envío y lectura Upper. Los demás siguen pendientes de validación física. Activa los ajustes globales solo cuando quieras transmitir cambios de configuración.':'The catalog follows the manual’s NRPN table. Cutoff and resonance were checked in both directions; the user confirmed physical control feedback for portamento, detune and voice detune. In total, 46 parameters were checked by sending values and reading the Upper patch. Other parameters still need hardware validation. Enable global settings only when you intend to transmit configuration changes.',
  'Secuenciador · notas por paso':'Sequencer · notes per step','Edita cualquier paso directamente. El asterisco suelta la nota dentro del paso; 127 marca cada nota ligada. Los cambios solo modifican la copia local.':'Edit any step directly. An asterisk releases the note within the step; 127 marks each tied note. Changes affect the local copy only.','Tempo':'Tempo','Ligar repeticiones consecutivas al escuchar':'Tie consecutive repetitions during playback','Escuchar copia por MIDI':'Play copy over MIDI','Detener escucha':'Stop playback','Lee una secuencia y selecciona una salida MIDI para escucharla.':'Read a sequence and select a MIDI output to play it.',
  'Variaciones del sonido':'Sound variations','Deshacer':'Undo','Rehacer':'Redo','Sección':'Section','Variar sección':'Randomize section','Capturar A':'Capture A','Aplicar A':'Apply A','Mezcla A/B':'A/B blend','Capturar B':'Capture B','Aplicar B':'Apply B','Captura A y B para interpolar; se usan solo los valores conocidos.':'Capture A and B to morph; only known values are used.',
  'Perfil de voz Atrophy':'Atrophy voice profile','Lee un preset o perfil para cargar todos los valores.':'Read a preset or profile to load all values.','Perfil':'Profile','Leer perfil Atrophy':'Read Atrophy profile','Descargar volcado original':'Download original dump','Exportar copia editada':'Export edited copy','Los cambios de esta pestaña se aplican solo a la copia leída.':'Changes on this tab apply to the read copy only.','Un archivo .syx editado conserva su destino. Si lo envías con un bibliotecario externo, podrías sobrescribir esa ubicación.':'An edited .syx file keeps its destination. Sending it with an external librarian could overwrite that location.',
  'Parámetros Atrophy · todos visibles':'Atrophy parameters · all visible','Rangos específicos del UB-Xa D Desktop':'Ranges specific to UB-Xa D Desktop','Panorama de voces':'Voice panning','Restaurar original':'Restore original','0 = izquierda · 128 = centro · 255 = derecha. Ajuste independiente para cada voz.':'0 = left · 128 = center · 255 = right. Adjust each voice independently.','Sin datos Atrophy cargados':'No Atrophy data loaded','Lee un preset Upper/Lower en la pestaña Panel o lee un perfil Atrophy aquí. Los 32 campos y los 16 panoramas aparecerán a la vez.':'Read an Upper/Lower preset in the Panel tab or read an Atrophy profile here. All 32 fields and 16 pan controls will appear.',
  'Biblioteca local':'Local library','Guardada en este navegador':'Saved in this browser','Nombre del sonido':'Sound name','Guardar valores NRPN':'Save NRPN values','Sonido guardado':'Saved sound','Aplicar al sonido activo':'Apply to active sound','Exportar JSON':'Export JSON','Importar archivo JSON':'Import JSON file','Estas instantáneas solo guardan parámetros NRPN conocidos. Aplicarlas transmite cambios al sonido activo si hay salida.':'These snapshots store known NRPN parameters only. Applying them transmits changes to the active sound when an output is selected.',
  'Banco SysEx · biblioteca completa':'SysEx bank · full library','Copias locales, sin escritura al sintetizador':'Local copies · no writes to the synthesizer','Banco a leer':'Bank to read','Progreso de lectura ·':'Read progress ·','Leer banco completo':'Read full bank','Cancelar':'Cancel','Volver a leer también las posiciones guardadas':'Read saved slots again too','El editor solicita cada posición por SysEx y guarda su copia local al recibirla. No selecciona ni escribe programas. Si cancelas, los sonidos ya leídos permanecen en la biblioteca; al reanudar, las posiciones guardadas se omiten, salvo que marques la opción de actualización.':'The editor requests each slot over SysEx and saves a local copy when received. It does not select or write programs. If cancelled, sounds already read remain in the library; resuming skips saved slots unless you select the refresh option.',
  'Buscar':'Search','Nombre o ubicación':'Name or location','Sonido SysEx guardado':'Saved SysEx sound','Biblioteca SysEx vacía':'SysEx library is empty','Renombrar':'Rename','Abrir en editor':'Open in editor','Exportar .syx':'Export .syx','Eliminar copia local':'Delete local copy','Importar uno o varios sonidos .syx':'Import one or more .syx sounds','Exportar biblioteca completa (.json)':'Export full library (.json)','Restaurar biblioteca (.json)':'Restore library (.json)','Los volcados completos incluyen parámetros extendidos, secuencias y datos Atrophy reconocidos.':'Full dumps include recognized extended parameters, sequences, and Atrophy data.',
  'Elegir sonido':'Choose sound','Buscar por nombre o posición':'Search by name or slot','Sonidos de la biblioteca':'Library sounds',
  'Activa la posición guardada en el UB-Xa D y lee Upper.':'Recall the slot stored on the UB-Xa D and read Upper.',
  'Sin conexión MIDI: abre una copia local.':'MIDI disconnected: opens a local copy.',
  'Selecciona la entrada y la salida MIDI del UB-Xa D.':'Select the UB-Xa D MIDI input and output.',
  'Copia abierta en el editor. No se ha enviado ningún valor MIDI.':'Copy opened in the editor. No MIDI values were sent.',
  'Termina la lectura o escucha MIDI antes de cambiar de sonido.':'Finish the MIDI read or playback before switching sounds.',
  'Biblioteca SysEx':'SysEx library','Bancos':'Banks','Archivos y copias':'Files and backups','Buscar en todos los bancos':'Search all banks',
  'Copia seleccionada':'Selected copy','Selecciona un sonido guardado.':'Select a saved sound.','Copias en esta posición':'Copies in this slot',
  'Resultados':'Results','Sin copia':'No copy','Instantáneas NRPN':'NRPN snapshots','No hay coincidencias':'No matches','Nombre local':'Local name',
  'Sobre las instantáneas NRPN':'About NRPN snapshots','Esta lista conserva solo los parámetros conocidos. Para almacenar presets SysEx completos, usa la biblioteca de bancos de arriba; sus copias permanecen en este navegador hasta que las exportes.':'This list stores known parameters only. To store complete SysEx presets, use the bank library above; copies remain in this browser until exported.',
  'Monitor MIDI':'MIDI monitor','RX actualiza los mandos sin eco · TX indica mensajes del editor':'RX updates controls without echo · TX shows editor messages','Usa Chrome o Edge en HTTPS o localhost. En USB activa Surface NRPN y NRPN Tx/Rx en USB Control. Selecciona la entrada, salida y canal correspondientes.':'Use Chrome or Edge over HTTPS or localhost. Over USB, enable Surface NRPN and NRPN Tx/Rx in USB Control. Select the matching input, output, and channel.',
  'Sin conexión. No se envían valores al abrir. Los controles desconocidos aparecen atenuados.':'Disconnected. No values are sent on startup. Unknown controls are dimmed.','Desktop · USB / DIN MIDI':'Desktop · USB / DIN MIDI',
  'Parámetros Atrophy':'Atrophy parameters','LFO y opciones globales':'LFO and global options','Osciladores':'Oscillators','Filtro':'Filter','VCA':'VCA','Efecto medido':'Measured effect','Efecto pendiente':'Effect not verified','Parámetro identificado; efecto acústico aún no confirmado.':'Parameter identified; audible effect not yet confirmed.',
  'Velocidad máxima del LFO de interpretación':'Maximum performance LFO rate','Velocidad máxima del LFO de modulación':'Maximum modulation LFO rate','Inversión de onda y modulación del filtro (máscara)':'Wave and filter modulation inversion (mask)','Oscilador 1 · ancho de pulso mínimo':'Oscillator 1 · minimum pulse width','Oscilador 1 · ancho de pulso máximo':'Oscillator 1 · maximum pulse width','Oscilador 2 · ancho de pulso mínimo':'Oscillator 2 · minimum pulse width','Oscilador 2 · ancho de pulso máximo':'Oscillator 2 · maximum pulse width','Desplazamiento de modulación de pulso':'Pulse modulation offset','Deriva de osciladores':'Oscillator drift','Error de seguimiento de osciladores':'Oscillator tracking error','Velocidad de deriva de osciladores':'Oscillator drift rate','Variación de seguimiento de osciladores':'Oscillator tracking variation','Nota de referencia de osciladores':'Oscillator reference note','Ajuste de resonancia · 2 polos':'Resonance trim · 2-pole','Ajuste de resonancia · 4 polos':'Resonance trim · 4-pole','Frecuencia mínima · 2 polos':'Minimum frequency · 2-pole','Frecuencia mínima · 4 polos':'Minimum frequency · 4-pole','Filtro · linealidad de ataque':'Filter · attack linearity','Filtro · linealidad de caída':'Filter · decay linearity','Filtro · variación de envolvente':'Filter · envelope variation','Filtro · deriva':'Filter · drift','Filtro · velocidad de deriva':'Filter · drift rate','Filtro · desplazamiento de seguimiento':'Filter · tracking offset',
  'Con solo el oscilador 1 en onda de pulso y el mando cerca del mínimo, 120 reforzó el segundo armónico respecto a 8.':'With only oscillator 1 on pulse wave and the control near minimum, 120 strengthened the second harmonic compared with 8.','Con solo el oscilador 1 en onda de pulso y el mando cerca del máximo, 240 redujo el nivel de salida frente a 160.':'With only oscillator 1 on pulse wave and the control near maximum, 240 reduced output compared with 160.','Con el oscilador 2 en onda de pulso y el mando a un valor bajo, al subir este ajuste aumentó el segundo armónico respecto al fundamental.':'With oscillator 2 on pulse wave and the control set low, increasing this setting raised the second harmonic relative to the fundamental.','Con el oscilador 2 en onda de pulso y el mando a un valor alto, 255 redujo el nivel de salida respecto a 127.':'With oscillator 2 on pulse wave and the control set high, 255 reduced output compared with 127.','Con la modulación de ancho de pulso activa, el valor alto cambió la proporción de armónicos.':'With pulse-width modulation active, a high value changed the harmonic balance.','A 63, la afinación varió más entre disparos de la misma nota que a 0.':'At 63, pitch varied more between triggers of the same note than at 0.','Con la cantidad de deriva alta, la afinación varió más durante una nota sostenida a 63 que a 0.':'With drift amount set high, pitch varied more during a sustained note at 63 than at 0.','Con ruido como entrada y resonancia alta, 255 elevó el nivel y concentró más energía en graves que 0.':'With noise as input and resonance high, 255 raised the level and concentrated more energy in the bass than 0.','Con ruido como entrada y resonancia alta, 235 acentuó mucho más la banda resonante que 24.':'With noise as input and resonance high, 235 emphasized the resonant band much more than 24.','Con el filtro de 2 polos y el cutoff al mínimo, 48 dejó pasar más señal que 0.':'With the 2-pole filter and cutoff at minimum, 48 let more signal through than 0.','Con el filtro de 4 polos y el cutoff al mínimo, 48 dejó pasar más señal que 0.':'With the 4-pole filter and cutoff at minimum, 48 let more signal through than 0.','Con la envolvente de filtro activa, 31 produjo un ataque inicial más suave que 0.':'With the filter envelope active, 31 produced a softer initial attack than 0.','Con la envolvente de filtro activa, 31 mantuvo más señal al final de la caída que 0.':'With the filter envelope active, 31 retained more signal at the end of the decay than 0.','Con una envolvente de filtro activa, a 31 varió más entre notas cuánto se apagaba el brillo durante la caída.':'With a filter envelope active, 31 caused more note-to-note variation in how much brightness faded during decay.','Con seguimiento de teclado activo, 63 atenuó mucho más la nota aguda de prueba que 0.':'With keyboard tracking active, 63 attenuated the high test note much more than 0.',
  'Portamento':'Portamento','Cutoff':'Cutoff','Resonancia':'Resonance','Volumen':'Volume','Envolventes':'Envelopes','Modulación':'Modulation','Arpegiador':'Arpeggiator','Matriz de modulación':'Modulation matrix','Ajustes globales':'Global settings','LFO y modulación':'LFO and modulation','MIDI y teclado':'MIDI and keyboard','Oscilador 1':'Oscillator 1','Oscilador 2':'Oscillator 2','Performance':'Performance',
  'Pausa':'Rest','LIGADURA':'TIE','PAUSA':'REST','Aplicar':'Apply','Voz':'Voice','Lectura':'Read','Solo lectura':'Read only','Edición avanzada':'Advanced editing','Desactivado':'Off','Activado':'On','Sí':'Yes','No':'No','Vacío':'None','Izquierda':'Left','Derecha':'Right','Centro':'Center','Seno':'Sine','Cuadrada':'Square','Triángulo':'Triangle','Ruido':'Noise','Interna':'Internal','USB':'USB','DIN':'DIN','Global':'Global','Retrigger':'Retrigger'
  ,'Detune de voces':'Voice detune','Voces polifónicas':'Polyphonic voices','Voces en unísono':'Unison voices','Opciones de portamento':'Portamento options','Separación de portamento':'Portamento spacing','Rango de portamento':'Portamento range','Opciones de pitch bend':'Pitch bend options','Sensibilidad pitch bend':'Pitch bend sensitivity','Velocidad LFO performance':'Performance LFO rate','Forma LFO performance':'Performance LFO shape','Cantidad LFO performance':'Performance LFO amount','Modos LFO performance':'Performance LFO modes','Ancho de pulso':'Pulse width','Profundidad de modulación':'Modulation depth','Profundidad PWM':'PWM depth','Cantidad de envolvente':'Envelope amount','Modos filtro':'Filter modes','Rango de modulación':'Modulation range','Rango LFO':'LFO range','Cantidad seguimiento':'Tracking amount','Punto de disparo LFO':'LFO trigger point','Velocidad LFO':'LFO rate','Fase LFO':'LFO phase','Cantidad canal 1':'Channel 1 amount','Cantidad canal 2':'Channel 2 amount','Modos LFO':'LFO modes','Forma LFO':'LFO shape','Diente de sierra':'Sawtooth','Sierra inversa':'Reverse sawtooth','Octavas':'Octaves','Semitonos':'Semitones','Libre':'Free','Pulso':'Pulse','Sierra':'Sawtooth','Medio':'Half','Completo':'Full','Apagado':'Off','Arriba':'Up','Abajo':'Down','Inclusivo':'Inclusive','Exclusivo':'Exclusive','Aleatorio':'Random','Orden':'Order','Retención':'Hold','División':'Division','Sincronía':'Sync','Transposición MIDI':'MIDI transpose','Punto de split':'Split point','Trim resonancia':'Resonance trim','Trim PWM izquierda':'PWM left trim','Trim PWM derecha':'PWM right trim','Desplazamiento PWM':'PWM offset','Caos':'Chaos','Velocidad de deriva':'Drift rate','Frecuencia inicial automática':'Automatic initial frequency','Rango envolvente filtro':'Filter envelope range','Rango frecuencia':'Frequency range','Offset cero 2 polos':'2-pole zero offset','Offset cero 4 polos':'4-pole zero offset','Caos envolvente filtro':'Filter envelope chaos','Caos filtro':'Filter chaos','Velocidad deriva filtro':'Filter drift rate','Offset seguimiento':'Tracking offset','Rango pedal':'Pedal range','Error VPO filtro':'Filter VPO error','Caos error VPO filtro':'Filter VPO error chaos','Frecuencia inicial':'Initial frequency','Linealidad ataque envolvente':'Envelope attack linearity','Linealidad caída envolvente':'Envelope decay linearity','Arpegiador · extendido':'Arpeggiator · extended','Matriz de modulación · extendido':'Modulation matrix · extended','Ajustes globales · extendido':'Global settings · extended','MIDI y teclado · extendido':'MIDI and keyboard · extended','LFO y modulación · extendido':'LFO and modulation · extended','Envolventes · extendido':'Envelopes · extended','Filtro · extendido':'Filter · extended','Matriz de modulación':'Modulation matrix','Ajustes globales':'Global settings','MIDI y teclado':'MIDI and keyboard','LFO y modulación':'LFO and modulation','Envolventes':'Envelopes','Performance':'Performance','Filtro':'Filter','Oscilador 1':'Oscillator 1','Oscilador 2':'Oscillator 2','Arpegiador':'Arpeggiator'
}));

const UI_WORDS = new Map(Object.entries({
  canal:'channel', paso:'step', voz:'voice', cantidad:'amount', fuente:'source', destino:'destination',
  extendido:'extended', oscilador:'oscillator', osciladores:'oscillators', envolvente:'envelope', envolventes:'envelopes',
  filtro:'filter', resonancia:'resonance', volumen:'volume', velocidad:'speed', profundidad:'depth', transposición:'transpose',
  afinación:'tuning', ruido:'noise', rueda:'wheel', pedal:'pedal', izquierda:'left', derecha:'right', ataque:'attack', caída:'decay',
  sustain:'sustain', release:'release', panorama:'panning', forma:'shape', estado:'state', opción:'option', opciones:'options',
  general:'general', desactivado:'off', desactivada:'off', activado:'on', activada:'on', suave:'soft', media:'medium', duro:'hard',
  cuantización:'quantization', envíos:'sends', envío:'send', polifónico:'polyphonic', polifónica:'polyphonic', reenvío:'forwarding',
  dura:'hard', abajo:'down', arriba:'up', última:'last', mínimo:'minimum', mínima:'minimum', máximo:'maximum', máxima:'maximum',
  deriva:'drift', error:'error', seguimiento:'tracking', desplazamiento:'offset', frecuencia:'frequency', punto:'point', disparo:'trigger',
  rango:'range', principal:'main', secundario:'secondary', octava:'octave', octavas:'octaves', semitono:'semitone', semitonos:'semitones',
  pulso:'pulse', sierra:'saw', inversa:'reverse', triángulo:'triangle', seno:'sine', cuadrada:'square', asignación:'assignment',
  polaridad:'polarity', límite:'limit', inferior:'lower', superior:'upper', habilitar:'enable', ignorar:'ignore', calibración:'calibration',
  voces:'voices', voz:'voice', programa:'program', retención:'hold', sincronía:'sync', división:'division', repetición:'repeat',
  mezcla:'blend', capturar:'capture', aplicar:'apply', restaurar:'restore', deshacer:'undo', rehacer:'redo', lectura:'read', banco:'bank',
  sonido:'sound', guardado:'saved', local:'local', valores:'values', parámetro:'parameter', parámetros:'parameters', archivo:'file',
  copia:'copy', copias:'copies', sintetizador:'synthesizer', secuencia:'sequence', notas:'notes', paso:'step', desconocidos:'unknown',
  desconocido:'unknown', aparece:'appears', controles:'controls', control:'control', y:'and', de:'of', del:'of the', la:'the', el:'the',
  al:'to the', por:'per', con:'with', sin:'without', para:'for', manual:'manual', rango:'range', después:'after', interna:'internal',
  todos:'all', ninguno:'none', sí:'yes', no:'no', vacío:'none', purista:'purist', completa:'full', nombre:'name', original:'original',
  frecuencia:'frequency', globales:'global', teclado:'keyboard', interpretación:'performance', modulación:'modulation', envolvente:'envelope',
  máximo:'maximum', mínimo:'minimum', referencia:'reference', nota:'note', variación:'variation', inversión:'inversion', onda:'wave',
  máscara:'mask', ajuste:'trim', polos:'pole', polo:'pole', linealidad:'linearity', automático:'automatic', automática:'automatic',
  modificación:'modification', recargar:'reload', activa:'active', activo:'active', seleccionado:'selected', selección:'selection',
  guardada:'saved', navegador:'browser', lectura:'read', posición:'slot', posiciones:'slots', completo:'full', completos:'full',
  exportar:'export', importar:'import', restaurar:'restore', actual:'active', original:'original', restante:'remaining',
  encabezado:'heading', filtro:'filter', filtro:'filter', global:'global', modos:'modes', modo:'mode', sensibilidad:'sensitivity',
  polifónicas:'polyphonic', unísono:'unison', separación:'spacing', rango:'range', bend:'bend', ancho:'width', profundidad:'depth',
  cantidad:'amount', desplazamiento:'offset', ruido:'noise', rango:'range', velocidad:'rate', trim:'trim', opciones:'options',
  canal:'channel', mezcla:'blend', parámetros:'parameters', efectos:'effects', medido:'measured', pendiente:'pending', identificado:'identified',
  acústico:'audible', confirmado:'confirmed', respuesta:'response', fallo:'failure', error:'error', conexión:'connection', entrada:'input',
  salida:'output', activa:'active', habilitar:'enable', lectura:'read', cancelada:'cancelled', comienza:'starts', lee:'read', leer:'read',
  editar:'edit', editada:'edited', cambios:'changes', guardan:'store', conoce:'known', conocidos:'known', completos:'complete', valores:'values',
  datos:'data', aparece:'appears', desconocidas:'unknown', ajustes:'settings', transmite:'transmits', transmitir:'transmit',
  seleccionado:'selected', cualquier:'any', directamente:'directly', estrella:'asterisk', suelta:'releases', marca:'marks', cada:'each',
  dentro:'within', ligado:'tied', ligada:'tied', ligadaS:'tied', repeticiones:'repetitions', consecutivas:'consecutive', escuchar:'playback',
  cambios:'changes', lectura:'read', permite:'allows', completa:'complete', todas:'all', panel:'panel', biblioteca:'library', pestaña:'tab',
  cambios:'changes', vista:'view', efecto:'effect', perfil:'profile', perfiles:'profiles', voz:'voice', voces:'voices', presiones:'pressure',
  presión:'pressure', soplo:'breath', expresión:'expression', teclado:'keyboard', maestro:'master', maestra:'master', frecuencia:'frequency',
  avance:'progress', búsqueda:'search', buscar:'search', nombre:'name', ubicación:'location', selección:'selection', habilitado:'enabled',
  deshabilitado:'disabled', elegido:'selected', conecta:'connect', desconectado:'disconnected', desconectada:'disconnected', enviar:'send',
  envía:'sends', leer:'read', debe:'must', valores:'values', unknown:'unknown'
}));

let uiLanguage = localStorage.getItem('ubxa-language') === 'en' ? 'en' : 'es';
for (const [source, translation] of [
  ['Modelo', 'Model'],
  ['El sintetizador no completó la respuesta SysEx.', 'The synth did not complete the SysEx response.'],
  ['El sintetizador rechazó la solicitud de lectura.', 'The synth rejected the read request.'],
  ['El archivo incluye un mensaje que no pertenece a un volcado UB-Xa.', 'The file contains a message that does not belong to a UB-Xa dump.'],
  ['UB-Xa (teclado)', 'UB-Xa (keyboard)'],
  ['Conecta el sintetizador para leer Upper, Lower o una posición de banco.', 'Connect the synth to read Upper, Lower or a bank slot.'],
  ['Activa la posición guardada en el sintetizador y lee Upper.', 'Select the stored slot on the synth and read Upper.'],
  ['Modo teclado. Los ajustes globales compatibles son de solo lectura. Los generadores MIDI requieren un UB-Xa D.', 'Keyboard mode. Supported global settings are read-only. MIDI generators require a UB-Xa D.'],
  ['Edición MPE validada en UB-Xa D.', 'MPE editing verified on the UB-Xa D.'],
  ['Generadores MIDI validados en UB-Xa D.', 'MIDI generators verified on the UB-Xa D.'],
  ['Las dos copias deben tener la misma longitud.', 'Both backups must have the same length.'],
  ['Las dos copias deben pertenecer al mismo modelo.', 'Both backups must be from the same model.']
]) UI_EN.set(source, translation);

const originalText = new WeakMap();
const originalAttrs = new WeakMap();
function englishText(spanish) {
  if (UI_EN.has(spanish)) return UI_EN.get(spanish);
  return spanish.replace(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu, token => {
    const translated=UI_WORDS.get(token.toLocaleLowerCase('es'));
    if (!translated) return token;
    if (token === token.toLocaleUpperCase('es')) return translated.toLocaleUpperCase('en');
    if (token[0] === token[0].toLocaleUpperCase('es')) return translated[0].toLocaleUpperCase('en') + translated.slice(1);
    return translated;
  });
}
function translateTree(root=document) {
  if (uiLanguage !== 'en') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node=walker.nextNode())) {
    if (node.parentElement?.closest('style, script, [translate="no"]')) continue;
    if (!originalText.has(node)) originalText.set(node,node.nodeValue);
    const original = originalText.get(node);
    const source = original.trim();
    if (!source) continue;
    const translated = original.replace(source, englishText(source));
    if (node.nodeValue !== translated) node.nodeValue = translated;
  }
  const elements = root.nodeType === Node.ELEMENT_NODE ? [root,...root.querySelectorAll('*')] : [...root.querySelectorAll('*')];
  for (const element of elements.filter(element => !element.closest('[translate="no"]'))) for (const attr of ['aria-label','placeholder','title']) {
    if (!element.hasAttribute(attr)) continue;
    let attrs=originalAttrs.get(element); if (!attrs) originalAttrs.set(element,attrs={});
    if (!(attr in attrs)) attrs[attr]=element.getAttribute(attr);
    const source=attrs[attr]; const translated=englishText(source);
    if (translated !== source) element.setAttribute(attr,translated);
  }
}
function setUiLanguage(language) {
  uiLanguage = language === 'en' ? 'en' : 'es';
  document.documentElement.lang=uiLanguage;
  localStorage.setItem('ubxa-language',uiLanguage);
  // Restore canonical Spanish text before translating again; retain references
  // to original DOM nodes, including labels generated later by the editor.
  const walker=document.createTreeWalker(document,NodeFilter.SHOW_TEXT); let node;
  while ((node=walker.nextNode())) if (originalText.has(node)) node.nodeValue=originalText.get(node);
  for (const element of document.querySelectorAll('[aria-label],[placeholder],[title]')) {
    const attrs=originalAttrs.get(element); if (attrs) for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
  }
  translateTree();
  const button=document.getElementById('language-toggle');
  if (button) { button.textContent=uiLanguage === 'es' ? 'English' : 'Español'; button.setAttribute('aria-label',uiLanguage === 'es' ? 'Cambiar idioma' : 'Change language'); }
}
document.getElementById('language-toggle').addEventListener('click',()=>setUiLanguage(uiLanguage === 'es' ? 'en' : 'es'));
new MutationObserver(records => {
  if (uiLanguage !== 'en') return;
  for (const record of records) {
    for (const node of record.addedNodes) {
      const root = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
      if (root?.isConnected) translateTree(root);
    }
  }
}).observe(document.body, {childList:true, subtree:true});
setUiLanguage(uiLanguage);


// Translate status messages containing live bank, slot, and preset values.
const baseEnglishText = englishText;
const liveTextPatterns = [
  [/^(\d+) \/ 128 · Banco ([A-D])$/, '$1 / 128 · Bank $2'],
  [/^(.+), Atrophy$/, (_, name) => baseEnglishText(name) + ', Atrophy'],
  [/^Panorama voz (\d+)$/, 'Voice $1 panning'],
  [/^Leído ([A-D]\d{3}) · (.+)$/, 'Read $1 · $2'],
  [/^Nombre detectado: (.+)$/, 'Preset name detected: $1'],
  [/^(\d+) pasos · (.+) · Gate (\d+)\/99 · (.+)$/, '$1 steps · $2 · Gate $3/99 · $4'],
  [/^Paso (\d+) aplicado a la copia local\.$/, 'Step $1 applied to the local copy.'],
  [/^Panorama de la voz (\d+) aplicado a la copia\.$/, 'Voice $1 panning applied to the copy.'],
  [/^Perfil Atrophy leído: (.+)$/, 'Atrophy profile read: $1'],
  [/^Preset guardado en la biblioteca: (.+)$/, 'Preset saved to library: $1'],
  [/^Preset leído: (.+)$/, 'Preset read: $1'],
  [/^Variación aplicada a (.+)\.$/, 'Variation applied to $1.'],
  [/^Capturado ([AB]) \((\d+) parámetros\)\.$/, 'Captured $1 ($2 parameters).'],
  [/^Preparando lectura del banco ([A-D])…$/, 'Preparing to read bank $1…'],
  [/^Upper leído tras solicitar ([A-D]\d{3}) · (.+)$/, 'Upper read after requesting $1 · $2'],
  [/^No se confirmó ([A-D]\d{3})\. Upper devolvió (.+)\. Comprueba Program Change Rx y el canal MIDI\.$/, 'Could not confirm $1. Upper returned $2. Check Program Change Rx and the MIDI channel.'],
  [/^Leyendo (.+)…$/, 'Reading $1…'],
  [/^RX SysEx · (.+) · (\d+) bytes$/, 'RX SysEx · $1 · $2 bytes'],
  [/^TX · Escucha MIDI · (\d+) mensajes de nota · canal (\d+)$/, 'TX · MIDI playback · $1 note messages · channel $2'],
  [/^Se desconectó el MIDI durante la lectura del banco ([A-D]) \((\d+) \/ 128\)\. Vuelve a conectar y pulsa Leer banco completo para continuar\.$/, 'MIDI disconnected while reading bank $1 ($2 / 128). Reconnect, then choose Read full bank to continue.'],
  [/^No se inició el escaneo: (.+)$/, (_, reason) => 'Bank scan could not start: ' + baseEnglishText(reason)],
  [/^No se restauró la copia: (.+)$/, (_, reason) => 'Could not restore the backup: ' + baseEnglishText(reason)],
  [/^No se importó el archivo: (.+)$/, (_, reason) => 'Could not import the file: ' + baseEnglishText(reason)],
  [/^No se pudo abrir la biblioteca de sonidos: (.+)$/, (_, reason) => 'Could not open the sound library: ' + baseEnglishText(reason)],
  [/^No se pudo leer: (.+)$/, (_, reason) => 'Could not read: ' + baseEnglishText(reason)],
  [/^Lectura detenida en ([A-D]\d{3}): no llegó la respuesta SysEx\. Los sonidos anteriores se conservaron\.$/,
    'Read stopped at $1: the SysEx response did not arrive. Previously read sounds were kept.'],
  [/^Lectura detenida en ([A-D]\d{3}|\d+): (.+?)\.+ Los sonidos anteriores se conservaron\.$/,
    (_, slot, reason) => 'Read stopped at ' + slot + ': ' + baseEnglishText(reason + '.') + ' Previously read sounds were kept.'],
  [/^Lectura cancelada en (\d+) \/ 128 posiciones\. Se guardaron (\d+) sonidos en esta sesión; (\d+) ya estaban guardados\.$/, 'Read cancelled at $1 / 128 slots. Saved $2 sounds in this session; $3 were already saved.'],
  [/^Importados (\d+) sonidos SysEx completos\. Si una ubicación ya tenía otro volcado, se guardó una segunda copia\.$/, 'Imported $1 complete SysEx sounds. If a slot already had a different dump, it was saved as a separate copy.'],
  [/^Restaurados (\d+) sonidos\. Los volcados diferentes de una misma ubicación se conservaron como copias separadas\.$/, 'Restored $1 sounds. Different dumps from the same slot were kept as separate copies.'],
  [/^Copia de seguridad exportada con (\d+) volcados SysEx completos\.$/, 'Backup exported with $1 complete SysEx dumps.']
];
englishText = function(source) {
  for (const [pattern, translation] of liveTextPatterns) if (pattern.test(source)) return source.replace(pattern, translation);
  return baseEnglishText(source);
};
setUiLanguage(uiLanguage);


liveTextPatterns.push(
  [/^Banco ([A-D]): (\d+) posiciones leídas ahora; (\d+) ya estaban guardadas \((\d+) \x2f 128\)\.$/, 'Bank $1: $2 slots read now; $3 were already saved ($4 / 128).'],
  [/^Guardado en este navegador: (.+)$/, 'Saved in this browser: $1'],
  [/^Aplicado al editor: (.+)$/, 'Loaded into the editor: $1'],
  [/^Importado a la biblioteca: (.+)$/, 'Imported to the library: $1'],
  [/^No se pudo leer la biblioteca local: (.+)$/, 'Could not read the local library: $1'],
  [/^No se pudo completar la escucha: (.+)$/, 'Could not finish MIDI playback: $1']
);
setUiLanguage(uiLanguage);


const envelopeGraphEnglish = new Map([
  ['Envolvente de filtro','Filter envelope'],
  ['Envolvente del amplificador','Amplifier envelope'],
  ['Visualización relativa (no a escala de tiempo) · arrastra los puntos o usa ↑ ↓ ← →','Relative display (not to time scale) · drag the points or use ↑ ↓ ← →'],
  ['Valores no leídos','Values not read'],
  ['Leída','Read'],
  ['NOTE ON','NOTE ON'],
  ['NOTE OFF','NOTE OFF']
]);
const previousEnvelopeEnglishText = englishText;
englishText = function(source) { return envelopeGraphEnglish.get(source) || previousEnvelopeEnglishText(source); };
setUiLanguage(uiLanguage);
