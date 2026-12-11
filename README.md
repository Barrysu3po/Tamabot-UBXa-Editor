# Tamabot UB-Xa Editor

Paquete inicial de traspaso a Codex. Leer AGENTS.md antes de desarrollar. index.html es el prototipo experimental existente, todavía no validado con el UB-Xa D real. Abrir mediante HTTPS o localhost en un navegador de escritorio compatible con Web MIDI. El botón de simulación no requiere sintetizador.

## Diagnóstico de cutoff

La página [prueba-cutoff.html](prueba-cutoff.html) es una prueba aislada; el prototipo original sigue en `index.html`. Selecciona manualmente entrada, salida y canal. La recepción muestra mensajes RX y el valor NRPN completo; la transmisión se realiza únicamente al pulsar el botón de envío. No lee ni escribe presets. La página puede servirse desde HTTPS o localhost con Chrome/Edge de escritorio. Consulta [la revisión inicial](docs/revision-inicial.md) para fuentes y resultados de la prueba física.

La versión autocontenida `prueba-cutoff.html` conserva la prueba física original. El código del diagnóstico posterior está en `diagnostico/` y comparte el lector NRPN `midi.js` con el editor.

En macOS, las pruebas MIDI se pueden ejecutar desde la raíz con:

```sh
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/midi-test.js
```

Se comprobaron cutoff y resonancia en ambos sentidos con el diagnóstico.

## Editor MIDI

Sirve la raíz del proyecto con `python3 -m http.server 8766 --bind 127.0.0.1` y abre `http://127.0.0.1:8766/` en Chrome o Edge de escritorio. Pulsa **Activar MIDI** y selecciona los puertos del UB-Xa D y el canal de la parte a editar. Para USB, comprueba **Surface NRPN** y **USB Control → NRPN Tx/Rx**. Para una prueba sin dispositivo, **Simular filtro** mueve los controles en pantalla con la etiqueta SIM.

El editor maneja 24 parámetros continuos del manual del UB-Xa D. Cutoff (NRPN 640) y resonancia (641) se verificaron en ambos sentidos con el diagnóstico USB. La integración usa esas capturas en las pruebas automatizadas. La recepción marca el valor como HW y no lo reenvía. Los cambios hechos en pantalla se agrupan antes de enviarse y se marcan como WEB. El monitor identifica RX y TX. Los demás parámetros se basan en el manual y quedan pendientes de validación física.

La biblioteca guarda los valores conocidos en el navegador y permite importarlos y exportarlos en JSON. Aplicar un sonido actualiza los controles y envía esos parámetros si hay salida seleccionada. La biblioteca no es un volcado completo del preset del sintetizador.

Para repetir la prueba de integración MIDI en macOS, ejecuta desde la raíz:

```sh
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/editor-midi-test.js
```

**Variaciones** ofrece A/B, interpolación de parámetros continuos compartidos, variación por sección y deshacer/rehacer. Cambiar de puerto o canal reinicia el historial de la sesión. Deshacer un cambio cuyo valor previo se desconocía recupera la indicación de valor desconocido en pantalla. El editor solo puede restaurar en el sintetizador valores que haya conocido antes.

## Lectura del preset activo

Selecciona entrada y salida del UB-Xa D, elige Upper o Lower según la parte y pulsa **Leer preset del UB-Xa D**. El navegador pide acceso SysEx al usar esta función. El volcado actualiza los 24 parámetros del panel y el nombre del sonido. Para guardarlos en la biblioteca, pulsa **Guardar valores conocidos**.

Validado por USB con un UB-Xa D Desktop con firmware 0.3.124. La solicitud Upper devolvió 739 bytes. El lector comprobó la secuencia, la suma de control y el fin del archivo y recuperó cutoff 6644 y resonancia 14643. Este último coincide con el valor enviado en la prueba anterior. El código de modelo y el empaquetado del Desktop se confirmaron con la captura real. Lee los parámetros del panel, sin edición de secuencias ni escritura de bancos.

Prueba reproducible en macOS, con un volcado sintético:
```sh
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/sysex-test.js
```

**Bancos.** Elige **Banco**, una letra de A a D y un número de 1 a 128 para consultar una posición guardada. La prueba física cubrió A001. La consulta no selecciona el sonido en el sintetizador.

**Detalles del volcado.** El lector conserva las tramas SysEx para descargarlas como archivo .syx. En volcados Desktop de 739 bytes con firmware 0.3.124 muestra los ajustes de secuencia reconocidos y el nombre Atrophy si está presente. La captura física de referencia no tiene pasos activos. La solicitud independiente del perfil Atrophy 0 recibió un rechazo del dispositivo.

**Edición local de secuencias y Atrophy.** Selecciona un paso activo y edita hasta ocho números MIDI. Un asterisco representa el bit alto e indica que la nota se suelta en ese paso. El panorama se edita por voz, desde 0 hasta 255. La descarga original conserva el volcado leído. La copia editada conserva la dirección SysEx del preset original, así que reenviarla con un bibliotecario externo puede sobrescribir esa posición.

Verificación física en el Desktop con firmware 0.3.124: A002 contiene 16 pasos. El primer paso devolvió 75, 48, 67 y 72, cada uno con el bit alto presente. Reconstruir el volcado sin ediciones produjo los mismos bytes. Al exportar y volver a decodificar una copia con dos notas editadas y el panorama de una voz cambiado, solo cambiaron los bytes esperados. La copia editada se probó localmente. El significado del bit alto se verificó después con A098 · Water Piano.

**Validación desde Chrome.** Con el UB-Xa D conectado por USB, el botón de lectura recuperó el preset activo Upper y el preset A002, ambos de 739 bytes. Chrome mostró los 16 pasos de A002 y sus primeras cuatro notas. Se editaron las notas y el panorama de una voz en la copia local. Una segunda lectura del banco devolvió las notas originales, confirmando que la edición de la copia no modificó la memoria del sintetizador.

**Escucha de la copia en el sintetizador.** Con una salida MIDI seleccionada, elige un tempo y pulsa **Escuchar copia por MIDI**. La escucha usa el sonido activo del sintetizador y envía únicamente Note On y Note Off. Un paso vacío produce una pausa en patrones como A034 · Bass I. Un grupo de marcadores 127 prolonga las notas sin asterisco del acorde anterior, incluso si hay pasos vacíos entre el acorde y los marcadores. Así se reproducen ligaduras completas, como en A035 · Chess+, y parciales, como en A098 · Water Piano. Esta ligadura se aplica siempre. La casilla **Ligar notas repetidas consecutivas al escuchar** también permite unir notas repetidas escritas en pasos contiguos. Si un paso contiene marcadores mezclados con notas o una cantidad que no coincide con las notas que siguen ligadas, la escucha se detiene e indica el paso.

Validación en Chrome y USB: se dejó la misma nota en los dos primeros pasos de una copia de A002, se vació el tercero y se completó la escucha con 58 mensajes MIDI. Una nueva consulta devolvió las notas originales de A002. Las pruebas automatizadas verifican la duración de la ligadura y el silencio durante la pausa. No se midió la salida de audio del sintetizador. También se verificó la restauración del panorama Atrophy original en la copia.

**Perfiles Atrophy.** Selecciona **Perfil Atrophy** y lee una posición de 0 a 7. El perfil 1 devolvió **Modern**, 54 bytes, desde Chrome por USB con firmware 0.3.124. La edición de los 18 primeros campos identificados (LFO, osciladores y filtro) y el panorama de las voces se aplica a una copia. En Chrome se cambió el primer parámetro de 220 a 210 en la copia y al releer el instrumento volvió a 220. Los demás campos del bloque se mantienen íntegros al exportar. El perfil 0 fue rechazado en la prueba anterior. El archivo editado conserva su destino original, por lo que reenviarlo con un bibliotecario externo puede escribir en esa posición de perfil.

**Comprobación de audio de línea.** El usuario oyó la escucha MIDI del editor. En una segunda prueba se enviaron por USB una nota sostenida, una pausa de 800 ms y otra nota, y se midió el nivel en la SSL 2+. El nivel de fondo fue aproximadamente 0,0001 RMS normalizado y subió a 0,0046 durante la primera nota; durante la pausa decayó sin quedar en silencio inmediato. Solo se guardaron niveles agregados. Se comprobó el audio de una frase reproducida por MIDI externo. La prueba de A035 que figura abajo usa el secuenciador interno. No se envió ningún volcado de escritura al instrumento.

**Mapa Atrophy en Desktop 0.3.124.** Los 32 campos del perfil ya se pueden editar en una copia, además del panorama por voz. El mapa se contrastó con UB-Xa VX 7.1064 y con los volcados físicos de Modern (perfil 1), Ob-8 (perfil 2) y A035. Se corrigieron las posiciones 15–17: frecuencia mínima de 2 polos, frecuencia mínima de 4 polos y linealidad de ataque del filtro, respectivamente. La interfaz muestra los efectos comprobados en el UB-Xa D y aplica los límites que devuelve este firmware. Los cambios se aplican a la copia local. [Pruebas acústicas de Atrophy](docs/atrophy.md).

**Secuenciador interno, A035 · Chess+.** El paso 2 liga las cuatro notas del paso 1. MIDI registró sus Note Off unos 955 ms después del ataque, sin reataque al comenzar el paso 2. La SSL 2+ midió que el sonido decayó casi al nivel de fondo mientras las notas seguían activas. Al terminar, los volcados de Upper, Lower y ajustes globales coincidieron con los iniciales. No se sobrescribió ningún preset. [Mediciones y restauración](docs/secuenciador-interno.md).
