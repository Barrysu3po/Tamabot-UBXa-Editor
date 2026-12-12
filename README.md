# Tamabot UB-Xa D Web Editor

Editor web estático para controlar y leer el Behringer UB-Xa D desde Chrome o Edge de escritorio. No requiere servidor de aplicación ni dependencias. El repositorio de trabajo es [Barrysu3po/Tamabot-UBXa-Editor](https://github.com/Barrysu3po/Tamabot-UBXa-Editor); los avances están en la rama diagnostico-cutoff y su [pull request a main](https://github.com/Barrysu3po/Tamabot-UBXa-Editor/pull/1).

## Estado actual

- 24 controles NRPN continuos, con actualización gráfica al recibir retorno MIDI y envío al mover el control. Cutoff (640) y resonancia (641) se comprobaron físicamente en ambos sentidos por USB en canal 1. El decodificador acepta ambos órdenes de bytes del valor NRPN y no retransmite los mensajes recibidos.
- Lectura SysEx del sonido Upper/Lower, de posiciones A–D 001–128 y de perfiles Atrophy. El lector comprueba tramas y checksum y se validó con UB-Xa D Desktop, firmware 0.3.124.
- Edición de secuencia, notas y panorama Atrophy en una copia en memoria; reproductor MIDI de secuencias; mapa editable de 32 campos Atrophy. La escucha de ligaduras y pausas, la lectura de bancos y las copias sin modificar presets se documentan en [secuenciador](docs/secuenciador-interno.md) y [Atrophy](docs/atrophy.md).
- Biblioteca local del navegador, importación/exportación JSON, variaciones A/B, morphing, deshacer/rehacer y variación por sección.

La cobertura física del panel NRPN es parcial: solo cutoff y resonancia están confirmados en transmisión y recepción. Los demás controles siguen basados en la tabla del manual. Algunos campos de Atrophy continúan editables, pero sin efecto acústico confirmado; la interfaz no inventa descripciones para ellos. La lectura SysEx se validó con el modelo Desktop y firmware indicados, no con todos los modelos o versiones.

## Abrir el editor

Para probar Web MIDI desde este ordenador, inicia un servidor local en la carpeta del proyecto:

    python3 -m http.server 8766 --bind 127.0.0.1

En Chrome o Edge abre http://127.0.0.1:8766/, pulsa **Activar MIDI** y selecciona por separado entrada, salida y canal. Con USB en el UB-Xa D, activa **Surface NRPN** y **USB Control → NRPN Tx/Rx**. **Simular filtro** permite explorar los indicadores sin conectar el sintetizador.

GitHub Pages ya está activo en main, en [barrysu3po.github.io/Tamabot-UBXa-Editor](https://barrysu3po.github.io/Tamabot-UBXa-Editor/). Ahora sirve el prototipo antiguo. El editor descrito en este README está en la rama diagnostico-cutoff y en el pull request abierto; todavía no está publicado en la página. Al integrar ese pull request, GitHub Pages ejecutará su despliegue habitual desde main. No se lanzaron Actions manualmente.

## Lectura y protección de sonidos

**Leer preset del UB-Xa D** solicita permiso SysEx del navegador cuando hace falta. Esta operación solo lee. El editor no ofrece envío de volcados al sintetizador ni escritura de bancos. Los pasos de secuencia y Atrophy editan una copia y permiten descargarla; un archivo editado conserva su destino SysEx, así que cargarlo con otro bibliotecario podría sobrescribir esa ubicación.

Mover un control web o pulsar **Aplicar sonido** envía NRPN al sonido activo si hay salida seleccionada. No guarda el preset en la memoria del instrumento. Para no cambiar el sonido activo, desconecta la salida antes de experimentar; para restaurar el sonido actual, vuelve a leerlo o recarga el preset desde el sintetizador.

La biblioteca JSON y los valores guardados viven en el almacenamiento del navegador de este dispositivo; no se sincronizan entre ordenadores.

## Verificación local

En macOS, ejecutar desde la raíz:

    for f in tests/*-test.js; do /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc "$f" || exit 1; done
    git diff --check

Las pruebas no necesitan hardware y cubren decodificación NRPN, recepción sin eco, SysEx, secuencias, Atrophy y escucha MIDI simulada. Las pruebas físicas registradas están descritas en docs/ y no se infieren de estas pruebas automatizadas.

## Pendiente antes de considerar completa la entrega

1. Validar visualmente en Chrome la versión de la rama y confirmar el retorno gráfico de cutoff/resonancia con el sintetizador conectado.
2. Revisar e integrar el pull request para que main y GitHub Pages reciban el editor completo; el sitio público aún muestra el prototipo anterior.
3. Ampliar gradualmente la validación física de los otros 22 NRPN antes de presentarlos como bidireccionales.
4. Completar la prueba de compatibilidad visual/responsiva y revisión de teclado/lectores de pantalla.

Referencias y capturas de protocolo: [revisión MIDI inicial](docs/revision-inicial.md), [retorno NRPN](docs/retorno-midi.md), [mediciones Atrophy](docs/atrophy.md) y [secuenciador](docs/secuenciador-interno.md).
