# Comprobación de parámetros en Upper

El 13 de diciembre de 2026 se comprobó el UB-Xa D Desktop por USB MIDI, canal 1 y firmware 0.3.124. Antes de modificar el sonido activo se leyó y validó el volcado completo `Upper Patch` y se guardó una copia privada fuera del repositorio. La prueba envió solo NRPN y solicitudes de lectura del búfer Upper; no envió volcados ni órdenes de escritura a bancos o presets.

Para cada parámetro se leyó el valor inicial, se envió un valor temporal distinto (512 unidades para controles continuos; una unidad para discretos), se leyó de nuevo Upper, se envió el valor inicial y se volvió a leer Upper. En las 46 comprobaciones el campo correspondiente devolvió el valor temporal y, tras restaurarlo, los 739 bytes del volcado Upper coincidieron con el estado inicial. Se detuvo la prueba si no se confirmaba la restauración.

| Grupo | NRPN comprobados | Parámetros |
| --- | --- | --- |
| Control | 0–6, 128 | Portamento, detune, unísono, número de voces y volumen |
| Envolventes | 384–396 | Filtro, amplificador, ataques y delays de modulación, y release de pedal |
| LFO | 256–266 | Punto de disparo, velocidad, fase, cantidades y ajustes de los canales 1 y 2 |
| Osciladores | 512–515 | Ancho de pulso y transposición de los osciladores 1 y 2 |
| Filtro | 642–643 | Cantidad de envolvente y ruido |
| Matriz | 768–775 | Cantidad de los buses 1 a 8 |

Estas pruebas confirman que el sintetizador aceptó esos valores NRPN y que el búfer Upper reflejó los cambios en las condiciones anteriores. Posteriormente, el usuario confirmó que el retorno de los mandos físicos de **portamento (0), detune (2) y detune de voces (3)** funciona en el editor. El retorno físico de los otros 43 parámetros de la tabla sigue pendiente; estas pruebas tampoco abarcan todo el rango de cada parámetro ni otros firmware. Cutoff y resonancia cuentan con pruebas bidireccionales separadas en `docs/retorno-midi.md`.

En la prueba del volumen (NRPN 128), el valor inicial 16320 se cambió temporalmente a 15808. La lectura Upper devolvió 15808 y, tras restaurar 16320, el volcado completo volvió a coincidir con la copia inicial. Esta prueba no comprueba el retorno del mando físico.

## Repetición del bus 3 y corrección de lectura

El usuario indicó que cambió de sonido durante la incidencia anterior. Se comprobó que el Upper activo coincidía byte por byte con A108. Con los mandos quietos, los buses 3 a 8 respondieron a cambios temporales y cada restauración devolvió el Upper completo a su estado previo. La incidencia inicial no se reprodujo; su causa exacta no puede confirmarse.

También se probaron los parámetros 4–6 (unísono y número de voces), con restauración completa. Durante la prueba del NRPN 261, la posición esperada según la tabla de la guía no cambió y el byte 100 sí cambió. Tras identificar la única diferencia, se restauró su valor original mediante NRPN 261 y se confirmó que los 739 bytes coincidían con la copia previa. No se escribieron presets.

La versión anterior del editor podía mostrar valores incorrectos para algunos controles discretos, matriz y arpegiador porque aplicaba posiciones de una tabla antigua al firmware 0.3.124. Esas lecturas se han retirado hasta verificar sus posiciones. No aplicar instantáneas capturadas a partir de esas lecturas sin revisarlas. La cifra anterior de 67 valores decodificados no equivale a 67 valores fiables.

Fuente: [Behringer, Parameter Exchange Protocol v1.1](https://cdn.mediavalet.com/aunsw/musictribe/M_ZolFT2MEm5CiTQvZCxzA/YkqPSXM0I0uSlIHtGIsNkg/Original/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09-06_Rev.1.1.pdf).

Tras corregir las posiciones para el firmware 0.3.124 se comprobaron los NRPN 261–266. Cada valor temporal se reflejó en el campo esperado y cada restauración devolvió el volcado Upper completo a la copia previa. Sus posiciones ya se incluyen en el lector del editor. Una tanda posterior de otros controles se detuvo antes de enviarse porque sus posiciones aún no estaban verificadas.

## Referencia actual de solo lectura

En una sesión posterior, el usuario indicó que no movería los mandos. Se solicitaron dos volcados consecutivos del Upper activo del UB-Xa D con firmware 0.3.124: ambos pasaron la validación del protocolo y sus 739 bytes decodificados coincidieron. Se guardó una copia privada nueva del sonido activo; no se enviaron cambios de parámetros ni escrituras de presets.

La coincidencia establece una referencia estable en ese momento, pero no identifica por sí sola los bytes de parámetros aún desconocidos. La guía v1.1 documenta solicitudes de volcados Upper, Lower, programa actual y ajustes globales; no demuestra que las posiciones antiguas de todos los campos sean válidas en el firmware probado. Para validar una posición será necesario identificar su valor y alcance, verificar que la restauración no afecta otros campos y comparar de nuevo los estados pertinentes. Las pruebas que requerirían enviar valores a posiciones todavía no verificadas permanecen pendientes.

## Comparación local de capturas

El comando `node scripts/compare-upper.cjs antes.syx despues.syx` valida dos capturas Upper y muestra los bytes decodificados que difieren; rechaza archivos incompletos, tramas dañadas y capturas con tamaño o firmware distintos. Es una herramienta de diagnóstico que solo lee archivos: no abre puertos MIDI, no cambia valores y no identifica automáticamente el parámetro asociado a una diferencia. Se verificó con una captura Upper actual, una copia alterada artificialmente y otra con checksum incorrecto.

La comunidad Electra One ha descrito avances en el análisis de volcados del UB-Xa D, pero ese trabajo no constituye por sí solo un mapa completo verificado para este firmware: [discusión sobre lectura SysEx](https://forum.electra.one/t/how-to-read-behringer-ub-xa-patch-names-from-sysex-dump/4397).

## Comparación del estado completo

En una sesión de solo lectura se solicitaron dos veces Upper (739 bytes), Lower (739 bytes), Current Program (1492 bytes) y Globals (65 bytes), con firmware 0.3.124. Cada pareja pasó la validación del protocolo y coincidió byte a byte; se guardaron copias privadas nuevas de la sesión. En ese momento Upper y Lower tenían contenido idéntico y ambos aparecían en las posiciones 0 y 739 del programa; esa coincidencia no demuestra por sí sola cuál es cuál.

El comando `node scripts/compare-state.cjs antes.syx despues.syx` compara sin conexión dos volcados del mismo tipo entre Upper, Lower, Current Program y Globals. Comprueba identidad, versión, orden de paquetes, checksum y longitud antes de mostrar diferencias. Se probó con los volcados actuales, un cambio artificial, un checksum incorrecto y dos tipos diferentes. La herramienta no envía MIDI ni identifica por sí sola parámetros desconocidos. La comparación de las cuatro áreas proporciona una referencia más amplia para futuras pruebas, pero no garantiza restauración de campos aún no identificados.

En una nueva sesión, usando exclusivamente el sonido activo como referencia y con los mandos quietos, se repitieron dos lecturas de Upper, Lower, Current Program y Globals. Las parejas volvieron a coincidir (739, 739, 1492 y 65 bytes respectivamente) y se guardó una copia privada nueva de cada área. No se enviaron valores de prueba: la estabilidad no basta para identificar el campo y el valor original de los parámetros pendientes. La guía consultada describe volcados completos, pero no se ha encontrado una consulta individual confirmada que resuelva la discrepancia de posiciones para el firmware 0.3.124.

## Prueba manual de forma de onda OSC 1

Con firmware 0.3.124 y una referencia estable recién leída, el usuario movió OSC 1 de Pulse a Saw. La única diferencia fue el byte 111 del Upper y del Current Program: 0 a 1; Lower y Globals no cambiaron. Después el usuario devolvió el control a Pulse y las cuatro áreas coincidieron por completo con sus referencias iniciales. La prueba no envió cambios desde el ordenador ni escribió presets.

La prueba física confirmó la lectura de Pulse (0) y Saw (1) del NRPN 518. Triangle (2) corresponde al mapa de Names Fix y está presente en las capturas. Su comprobación física y el retorno MIDI del control siguen pendientes.


## Mapa ampliado con Names Fix

Names Fix lee los selectores de la matriz en el segundo paquete SysEx. En el volcado Desktop 0.3.124 de 739 bytes, el bus 3 tiene la cantidad en los bytes 66–67 (NRPN 770), la fuente en el byte 130 (NRPN 780) y el destino en el byte 131 (NRPN 781). El lector añade la fuente y el destino de los ocho buses y los campos directos de portamento, envolventes, osciladores, filtro y arpegiador identificados en el mismo mapa. Los campos con conversiones ambiguas y los valores fuera de rango se omiten. Por ejemplo, siete capturas contienen cero en el campo de octavas del arpegiador. Se conserva ese byte en la copia, pero cero no se ofrece como valor NRPN de octavas.

Al abrir un sonido de la biblioteca se vuelven a decodificar los bytes guardados. Las instantáneas NRPN admiten los selectores de la matriz y **Aplicar al sonido activo** envía los valores compatibles, incluso si ya aparecen en el panel después de abrir la copia. Esta acción edita el sonido activo por NRPN. **Copiar panel al SysEx local** actualiza únicamente los campos mapeados de la copia en memoria. Se descarga con **Exportar copia editada**, en la pestaña Atrophy.

En una copia privada con 512 volcados Desktop, 189 tenían fuente o destino distintos de cero para el bus 3. Se cambiaron temporalmente los tres valores en cada archivo, se codificó y reabrió el SysEx, y se restauraron los valores originales. Los 512 volcados restaurados coincidieron byte por byte con sus originales. La prueba MIDI simulada comprueba los mensajes NRPN de los tres controles. La tabla de campos con conversiones ambiguas sigue pendiente. La prueba física posterior de la fuente y el destino del bus 3 figura abajo.


## Fuente y destino del bus 3 en el instrumento

El UB-Xa D Desktop con firmware 0.3.124 devolvió dos lecturas idénticas de Upper, Lower, Current Program y Globals antes de la prueba. En el canal 1 se envió NRPN 780 (fuente) de 1 a 0 y de vuelta a 1. Se repitió por separado con NRPN 781 (destino) de 6 a 0 y de vuelta a 6. Para cada prueba cambió solo su byte en Upper y en Current Program (130 y 131, respectivamente). Tras cada restauración las cuatro áreas coincidieron byte por byte con la referencia. No se enviaron selecciones de programa ni órdenes de escritura de presets.

## Copia de ajustes globales

El volcado real `Globals` de 65 bytes se leyó dos veces en 0.3.124. La copia de solo lectura en el panel incluye el perfil Atrophy, la sincronía y máscara de control MIDI, y las asignaciones de cinco pedales. Los desplazamientos se tomaron de `updateGlobals` en Names Fix. La [guía de Behringer v1.1](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09_06_Rev.1.1.pdf#page=5) ayuda a interpretar los rangos, pero posiciones como la sincronía y el control local difieren en este firmware. El panel permite descargar el volcado original y mantiene sus datos separados de las instantáneas NRPN. No se probó la escritura de ajustes globales. Los canales, las máscaras de transporte y el perfil MPE requieren una comprobación independiente.

En Chrome se probó el flujo de lectura y descarga con un puerto simulado que devolvió la captura real. El botón emitió una única solicitud de lectura, mostró los ocho campos reconocidos y descargó exactamente las mismas tramas. La descarga no generó tráfico MIDI adicional ni modificó la copia del sonido.

## Comparar copias globales y localizar MPE

En **Panel → Copia de ajustes globales → Comparar copias globales** se pueden comparar dos archivos Desktop `Globals` del mismo firmware. El editor valida la cabecera, los paquetes y sus checksums. La tabla muestra todos los bytes que cambian, incluidos los que todavía carecen de un nombre confirmado. Esta comparación usa archivos locales y funciona sin conexión MIDI.

El [manual de Behringer](https://mediadl.musictribe.com/media/PLM/data/docs/0718-AAL/M_BE_0718-AAL_UB-Xa%20D_EN.pdf#page=16) documenta los modos Desactivado, Simple y Zonas. La [guía SysEx v1.1](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09_06_Rev.1.1.pdf#page=5) sitúa el perfil en el byte 26, pero en las 27 capturas Desktop 0.3.124 revisadas ese byte vale 14, fuera del rango de perfil. El byte 27 toma valores 0 y 1, y encaja con el desplazamiento de otros ajustes MIDI. Por eso se muestra como candidato. Para confirmar su significado falta comparar dos lecturas del mismo equipo con un cambio aislado de perfil y comprobar el retorno al valor inicial. Los respaldos históricos difieren también en otros campos.


## Perfil MPE confirmado y control desde el editor

En firmware Desktop 0.3.124 se aisló el cambio físico **Single → Disabled → Single** desde el menú USB/MIDI. El único cambio fue el byte 27 de Globals: 1 → 0 → 1. La última lectura de Upper, Lower, Current Program y Globals coincidió byte a byte con la inicial.

En una prueba independiente se enviaron esos mismos dos valores con el NRPN 1165 por el canal 1. De nuevo cambió únicamente Globals, byte 27, y las cuatro áreas volvieron a coincidir después de restaurar Single. No se enviaron cambios de programa, volcados ni órdenes de guardado de presets. [Tabla NRPN del manual UB-Xa D](https://www.manualowl.com/m/Behringer/UB-Xa-D/Manual/733170?page=30).

En **Panel → Copia de ajustes globales**, **Leer ajustes globales** muestra el perfil. Tras habilitar ajustes globales y seleccionar el canal 1, **Aplicar perfil MPE** cambia entre Desactivado, Single y Zonas. El editor verifica el resultado con una nueva lectura SysEx y muestra el perfil que devuelve el sintetizador. Chrome con Web MIDI simulado ejercitó la aceptación y el caso de que el instrumento devuelva un perfil distinto.


## Zonas en el UB-Xa D

Con firmware 0.3.124 se partió de dos lecturas idénticas en Single. Por el canal 1, el NRPN 1165 cambió el modo a Zonas y luego lo devolvió a Single. El byte 27 de Globals pasó de 1 a 2 y de vuelta a 1. Upper, Lower y Current Program permanecieron idénticos durante el cambio, y al terminar las cuatro áreas coincidieron con la referencia. La comprobación cubre el ajuste del perfil y su restauración. La prueba de interpretación con Exquis figura en la sección siguiente.


## Exquis con MIDI Patchbay en Zonas

Se probó el Exquis conectado por USB y encaminado por MIDI Patchbay a la salida USB del UB-Xa D con firmware 0.3.124. No se modificó esa ruta. Con **Double** activo, se seleccionó **Zonas**, se mantuvieron varias parejas de notas y se inclinó cada nota por separado. El usuario confirmó que el UB-Xa D sonaba por esa ruta.

El registro del Exquis mostró mensajes de afinación, presión y timbre separados por canal. En la segunda captura se registraron 418 mensajes de afinación distintos del centro en un canal mientras otra nota seguía sostenida en otro canal de la misma zona. Hubo casos en la zona inferior (por ejemplo, canal 6 mientras seguía una nota en el 2) y en la superior (canal 15 mientras seguía una nota en el 12). La cifra cuenta mensajes MIDI, no gestos. Se registró el MIDI a la salida del Exquis y se comprobó que la ruta producía sonido; no se grabó el audio para medir la afinación de cada voz por separado.

Antes y después de la prueba se leyeron Upper, Lower, Current Program y Globals. Las cuatro áreas coincidieron byte por byte al volver a Single en Double y, después, también al volver al modo normal. No se enviaron volcados ni órdenes de guardado de presets.

Para reproducir la prueba, usa la ruta Exquis → MIDI Patchbay → UB-Xa D, pon el Exquis en MPE y usa un programa Split o Double con el perfil **Zonas**. Mantén dos notas de distinta altura e inclina lateralmente solo una. Suelta ambas y repite con varios pares para que al menos uno quede dentro de una misma zona MIDI.

## Lectura y comparación del programa actual

En **Panel → Programa actual**, pulsa **Leer programa actual** para obtener un solo volcado SysEx. La vista muestra los nombres de Upper y Lower y permite comparar sus parámetros reconocidos, con un filtro para ver solo las diferencias. **Descargar programa SysEx** conserva la respuesta completa. **Abrir copia de programa** permite revisarla sin conectar MIDI. La vista es de consulta y queda separada del sonido editable y de la biblioteca de bancos.

Se cotejaron 13 capturas del Desktop con firmware 0.3.124 con sus lecturas individuales de Upper y Lower. En todas, los primeros 739 bytes coincidieron con Upper y los siguientes 739 con Lower, incluidos seis programas con partes distintas. Los 14 bytes finales se conservan en el archivo y quedan fuera de la interpretación del panel. Para otros firmware, si se valida el volcado, se ofrece la descarga sin interpretar las partes. La prueba en Chrome usó una captura física con un puerto MIDI simulado: se compararon ambas partes y se descargó y reabrió el archivo original sin cambios de sonido.


## Controles extendidos en el sonido activo (15 de diciembre de 2026)

Se usó exclusivamente el sonido activo del UB-Xa D Desktop con firmware 0.3.124. Dos lecturas consecutivas por USB MIDI, canal 1, coincidieron en Upper (739 bytes), Lower (739), Current Program (1492) y Globals (65). Para cada prueba se envió un solo NRPN, se leyeron las cuatro áreas y se restauró el valor inicial antes de pasar al siguiente. Todas las restauraciones coincidieron byte por byte con la referencia en las cuatro áreas. Solo se enviaron NRPN al sonido activo y solicitudes de lectura SysEx.

| Grupo | NRPN que aceptaron el valor de prueba |
| --- | --- |
| Control | 7 |
| Envolventes | 397, 398 |
| Osciladores | 516–520, 525, 526, 533–537 |
| Filtro | 644, 657, 664 |
| Matriz | 776–779, 782–791 |
| Arpegiador | 1024–1030 |

Los 39 controles aceptaron los valores probados. En particular, ambos osciladores aceptaron **Triángulo** (2). Las pruebas confirman envío y lectura del sonido activo. El retorno desde los mandos físicos y los efectos acústicos requieren sus propias pruebas.

### Límite de destinos de la matriz

En el bus 3 se enviaron por separado los valores 34 a 42. El firmware devolvió 33 en cada caso. En los otros siete buses se comprobó que 33 se aceptaba y que 34 y 42 devolvían 33. Se restauró el destino inicial tras cada prueba. El editor limita las nuevas selecciones y el envío MIDI al rango 0–33. Conserva los valores 34–42 al leer y exportar archivos existentes.

Los parámetros sin lectura inicial fiable y los ajustes de alcance global que aún requieren confirmación quedaron fuera de los envíos.


## Ajustes globales extendidos (16 de diciembre de 2026)

Se tomaron dos lecturas idénticas del sonido activo del Desktop (USB MIDI, canal 1, firmware 0.3.124). Los puntos de partida proceden de su volcado Globals y se contrastaron con el mapa de Names Fix y con la [guía SysEx v1.1, pp. 5–6](https://cdn.mediavalet.com/aunsw/musictribe/M_ZolFT2MEm5CiTQvZCxzA/YkqPSXM0I0uSlIHtGIsNkg/Original/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09_06_Rev.1.1.pdf#page=5).

| Grupo | NRPN comprobados | Bytes en Globals |
| --- | --- | --- |
| Pedales: asignaciones, polaridades, retención y límites | 1408–1424 | 32–48 |
| Teclado, aftertouch y estilo de mandos | 8–10, 136–137, 904, 1281–1284 | 1–6, 28–31 |
| Tempo, sincronía y transposición global | 1154, 1155, 1166 | 16, 17, 15 |

Se envió un valor temporal por control. Las 30 pruebas cambiaron solo el byte esperado en Globals. Después de cada restauración se verificaron los cuatro volcados completos, que coincidieron con la referencia. Solo se usaron cambios NRPN y solicitudes SysEx de lectura. Las pruebas no incluyen el accionamiento de pedales ni medidas acústicas.

**Panel → Leer ajustes globales** actualiza los 30 mandos comprobados con los valores devueltos por el sintetizador y mantiene la descarga del volcado original. Los ajustes de transporte MIDI como canales, máscaras RX/TX e ID SysEx quedaron fuera de los envíos.


## Rangos del filtro y controles de programa

En el UB-Xa D Desktop con firmware 0.3.124 se partió de dos lecturas idénticas del sonido activo. Se cambió un valor por vez y se restauró antes de pasar al siguiente. Los cuatro volcados completos volvieron a coincidir tras cada prueba.

- **Filtro:** NRPN 650, 647 y 653 se reflejaron en los bytes 122, 123 y 124 de Upper y Current Program.
- **Programa:** NRPN 129–135 y 1280 se reflejaron en los 14 bytes finales de Current Program, según la estructura Split and Double. Se comprobó el punto de split y la lectura de opciones de pitch bend, sensibilidad, transposición de interpretación y ajustes del LFO de interpretación. [Guía SysEx v1.1, p. 7](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09_06_Rev.1.1.pdf#page=7).

**Leer controles del panel** solicita Upper, Current Program y Globals en ese orden. Actualiza los campos conocidos mediante los volcados devueltos. La importación de un archivo Current Program sigue disponible para consultar y comparar sus partes. El alcance global o combinado de los mandos sigue sujeto al permiso explícito de edición.

## Ajustes extendidos y Atrophy del preset

Con el Desktop 0.3.124, cada prueba partió del sonido activo en USB MIDI por el canal 1. Se modificó temporalmente un valor y se comprobó su restauración comparando Upper, Lower, Current Program y Globals byte por byte.

| Área | Controles probados | Posiciones en el volcado |
| --- | --- | --- |
| Upper | 11 y 12 (separación y rango de portamento), 1031 y 1032 (Swing y Repetición), 1152 y 1153 (transposición y tempo del preset) | 98, 99, 149, 150, 152 y 153 |
| Globals | 911 y 912 (opciones UI y modo Atrophy), 1156 (opciones Song), 1159 y 1160 (canales TX), 1161 (solo bit 6, Program Change Tx), 1163 y 1164 (solo bit 2, CC Tx en USB y DIN) | 13, 14, 18, 21, 22, 23, 25 y 26 |
| Atrophy del preset | 25 NRPN del catálogo, incluidos trims PWM, deriva de osciladores, comportamiento LFO y ajustes del filtro | Upper 686–710 |

Para comprobar Atrophy se probó primero su copia incrustada en el búfer Upper con el modo avanzado desactivado. El NRPN 521 no produjo cambios. Al activar el modo avanzado, cada uno de los 25 controles modificó solo su byte en Upper y Current Program. Las ocho posiciones de Atrophy guardadas (AtrophyX 1–8) se compararon al inicio y al final. También se verificó el perfil seleccionado durante cada cambio. Al terminar, se restauraron el modo y el búfer Upper originales, y los cuatro volcados completos coincidieron con la referencia. La prueba se limitó al búfer de edición y a ajustes temporales, sin escribir en los bancos.

Los mandos dedicados al perfil se editan en la pestaña **Atrophy** sobre la copia SysEx. Las instantáneas NRPN antiguas conservan los valores de Atrophy al importar o exportar. Al aplicar una instantánea al sonido activo se omiten esos valores. Las copias SysEx locales conservan esos campos al editar otros ajustes.

El canal Upper RX 1157, el reenvío 1162, el ID 1536 y las máscaras 1664–1669 también se leen de Globals.

La prueba posterior del canal **Lower RX** (NRPN 1158) mantuvo Upper en el canal 1. Se cambió Lower del canal 1 al 16 y se restauró al canal 1. Solo cambió el byte 20 de Globals durante la prueba. Al final los cuatro volcados coincidieron byte por byte y el canal Lower RX quedó habilitado en el editor.

### Encaminamiento MIDI y direcciones que difieren del manual

En el UB-Xa D Desktop con firmware 0.3.124, el NRPN 1157 cambió Upper RX de Canal 1 a Todos y volvió a Canal 1. Solo cambió el byte 19 de Globals. El NRPN 1162 desactivó y restauró el bit 1 (máscara 2, USB → DIN) sin alterar otros bits ni otros bytes. En ambos casos las cuatro áreas volvieron a coincidir byte por byte. La edición se limita a estas opciones confirmadas y se habilita tras leer Globals con el editor en canal 1. Las variaciones y las instantáneas de sonido omiten ambos ajustes de encaminamiento.

El NRPN 1536 dejó el ID SysEx intacto y cambió el byte 51, asociado a la máscara de voces 9–16. El NRPN 1664 cambió el byte 52, asociado a la máscara PWM de las voces 1–8. Se devolvieron ambos bytes a los valores originales y se verificó la restauración de las cuatro áreas. Los NRPN del resto de máscaras se dejaron sin enviar por la discrepancia observada. Los siete campos se conservan en los volcados Globals y están disponibles en el comparador de copias. Se omiten del panel de edición. [Tabla NRPN del manual UB-Xa D](https://www.bhphotovideo.com/lit_files/1168251.pdf#page=31).
