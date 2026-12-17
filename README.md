# Tamabot · Editor UB-Xa / UB-Xa D

Editor web estático para controlar y leer el Behringer UB-Xa de teclado y el UB-Xa D desde un navegador de escritorio con Web MIDI. El repositorio es [Barrysu3po/Tamabot-UBXa-Editor](https://github.com/Barrysu3po/Tamabot-UBXa-Editor), con publicación en GitHub Pages.

## Estado actual

- Catálogo gráfico de 180 parámetros NRPN documentados: mandos de preset, controles discretos, ocho buses de matriz de modulación, arpegiador y ajustes globales. Cutoff (640) y resonancia (641) se comprobaron físicamente en ambos sentidos por USB en canal 1. El decodificador acepta ambos órdenes de bytes del valor NRPN y no retransmite los mensajes recibidos.
- Lectura SysEx de Upper/Lower, comparación y copia del programa actual, posiciones A–D 001–128 y perfiles Atrophy. El lector comprueba tramas y checksum y se validó con UB-Xa D Desktop, firmware 0.3.124.
- Edición de secuencia, notas y panorama Atrophy en una copia en memoria; reproductor MIDI de secuencias; mapa editable de 32 campos Atrophy. La escucha de ligaduras y pausas, la lectura de bancos y las copias sin modificar presets se documentan en [secuenciador](docs/secuenciador-interno.md) y [Atrophy](docs/atrophy.md).
- Biblioteca local de instantáneas NRPN y una biblioteca IndexedDB para volcados SysEx completos, lectura secuencial de bancos con progreso/cancelación, importación/exportación .syx y copias JSON. Con el UB-Xa D conectado se comprobó la cancelación en el banco B y la lectura de una posición que faltaba. La restauración del respaldo JSON recuperó 512 sonidos.
- Interfaz organizada en tres pestañas: Panel con una placa visual inspirada en la distribución real del UB-Xa D (madera lateral, bandas azules, grupos de osciladores, filtro, envolventes y modulación); Atrophy con 32 valores y 16 panoramas en una sola vista; Biblioteca para sonidos locales e intercambio JSON. Los NRPN extendidos permanecen visibles en módulos adicionales.

El Panel muestra el catálogo NRPN organizado por grupos y ofrece controles discretos cuando el manual define enumeraciones. Los ajustes globales y los parámetros que combinan alcance global y preset requieren marcar **Habilitar ajustes globales y de sistema**. La cobertura física es parcial: cutoff y resonancia están confirmados en transmisión y recepción. El usuario también confirmó el retorno de los mandos físicos de portamento, detune y detune de voces. Esos tres figuran entre los 46 parámetros comprobados por envío NRPN y lectura del búfer Upper; En la prueba del usuario, mover volumen maestro, Balance y Master Tune en el UB-Xa D no actualizó el editor. Los demás mandos que probó sí se reflejaron. El retorno de esos tres mandos queda como mejora opcional. Algunos campos de Atrophy continúan editables, pero sin efecto acústico confirmado; la interfaz los marca como pendientes. La lectura SysEx se validó con el modelo Desktop y firmware indicados, no con todos los modelos o versiones. No se presentan los restantes mandos físicos como controles editables hasta contar con un mapeo fiable.

Para el UB-Xa D con firmware 0.3.124, el lector Upper/Lower interpreta campos adicionales comprobados. Se han retirado lecturas discretas cuya posición no coincide con la guía; la lectura no implica validación de retorno físico. Véase [parametros-upper.md](docs/parametros-upper.md).

## Abrir el editor

Chrome se usó para las pruebas del proyecto y Edge es otra opción de escritorio. El usuario confirmó que el editor funciona en Firefox de escritorio con su UB-Xa D conectado.

En **Modelo**, elige **UB-Xa (teclado)** o **UB-Xa D**. El modo teclado utiliza el identificador SysEx 0x21 para leer Upper, Lower, posiciones y bancos A–D. Los nombres y parámetros del mapa común se muestran en el editor. Los volcados de Current Program y Globals del teclado se pueden guardar íntegros. La biblioteca conserva copias de ambos modelos en una misma posición. El teclado dispone de control MIDI manual para los parámetros de sonido y programa, así como del selector de presets de la LCD. El protocolo del teclado se verificó con MIDI simulado. [Manual del UB-Xa](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/M_BE_0722-AAF_UB-Xa_EN.pdf#page=24) · [Guía SysEx de ambos modelos](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09-06_Rev.1.1.pdf#page=1).

En el **UB-Xa de teclado**, un volcado Globals 0.3.124 de 64 o 65 bytes permite consultar el suavizado de aftertouch, las prioridades de unísono y acorde, los rangos de pitch MPE, el estilo de mandos, las opciones de interfaz, el modo Atrophy y el perfil global. La lectura se comprobó con datos simulados y el mapa común de la guía. Current Program se conserva en bruto. La escritura de ajustes globales y los tres generadores siguen habilitados para el **UB-Xa D**. Los identificadores de las copias JSON existentes se conservan para seguir abriendo las bibliotecas guardadas.


Para probar Web MIDI desde este ordenador, inicia un servidor local en la carpeta del proyecto:

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

Desde el navegador abre `http://127.0.0.1:8766/`, pulsa **Activar MIDI** y selecciona por separado entrada, salida y canal. Con USB en el UB-Xa D, activa **Surface NRPN** y **USB Control → NRPN Tx/Rx**. **Simular filtro** permite explorar los indicadores sin conectar el sintetizador.

GitHub Pages está configurado desde `main` en [barrysu3po.github.io/Tamabot-UBXa-Editor](https://barrysu3po.github.io/Tamabot-UBXa-Editor/). Cada publicación en `main` activa el despliegue habitual del sitio; no se lanzan Actions manualmente.

## Lectura y protección de sonidos

**Leer preset del UB-Xa D** solicita permiso SysEx del navegador cuando hace falta. Esta operación solo lee. El editor no ofrece envío de volcados al sintetizador ni escritura de bancos. Los pasos de secuencia y Atrophy editan una copia y permiten descargarla; un archivo editado conserva su destino SysEx, así que cargarlo con otro bibliotecario podría sobrescribir esa ubicación.

Mover un control web o pulsar **Aplicar sonido** envía NRPN al sonido activo si hay salida seleccionada. No guarda el preset en la memoria del instrumento. Para no cambiar el sonido activo, desconecta la salida antes de experimentar; para restaurar el sonido actual, vuelve a leerlo o recarga el preset desde el sintetizador.

La biblioteca JSON y los valores guardados viven en el almacenamiento del navegador de este dispositivo; no se sincronizan entre ordenadores.

## Verificación local

En macOS, ejecutar desde la raíz:

```sh
for f in tests/*-test.js; do /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc "$f" || exit 1; done
git diff --check
```

Las pruebas no necesitan hardware y cubren decodificación NRPN, recepción sin eco, SysEx, secuencias, Atrophy y escucha MIDI simulada. Las pruebas físicas registradas están descritas en `docs/` y no se infieren de estas pruebas automatizadas.

## Navegar por la biblioteca SysEx

En **Biblioteca**, los bancos A–D muestran las 128 posiciones y cuántas tienen copia local. Busca por nombre o posición en todos los bancos. Al seleccionar un sonido, puedes elegir entre sus copias, cambiar el nombre local, abrirlo o exportarlo. **Archivos y copias** reúne la importación SysEx y las copias JSON. Las instantáneas NRPN se abren por separado debajo de los bancos.

La cuadrícula se verificó en Chrome con un perfil temporal y datos de prueba en las 512 posiciones, incluida una segunda copia en una posición. Se comprobó la búsqueda entre bancos, el renombrado persistente, el cambio de idioma y la apertura local.

### Elegir un sonido desde la pantalla LCD

Pulsa la LCD del **Panel** y busca por nombre o posición. Con los dos puertos MIDI seleccionados, el editor envía Bank Select y Program Change en el canal seleccionado y luego lee Upper para mostrar el sonido devuelto por el UB-Xa D. El hardware necesita **Program Change Rx** activado en el transporte usado. Cambiar de sonido reemplaza los cambios activos sin guardar, igual que elegir otro preset en el sintetizador.

La lista usa las posiciones conocidas por la biblioteca. Con MIDI activo se recupera el contenido que tenga esa posición en el instrumento. Sin conexión se abre la copia local. Una variante importada o renombrada se puede abrir específicamente desde Biblioteca. Este flujo envía solicitudes de lectura SysEx y cambios de programa, sin transmitir volcados de escritura.

Se verificó en Chrome con MIDI simulado el cambio a D128, la lectura posterior de Upper y la actualización del panel. El usuario confirmó después que el selector funciona con su UB-Xa D físico.

[Manual del UB-Xa D, Program Change Rx](https://mediadl.musictribe.com/media/PLM/data/docs/0718-AAL/M_BE_0718-AAL_UB-Xa%20D_EN.pdf#page=15) · [Mapa de bancos MIDI](https://synthub.org/devices/behringer/ub-xa/#programs-and-banks)

## Validación por control

Abre **Panel → Validación por control** para consultar los 180 NRPN, su evidencia y el estado del retorno físico. La tabla distingue las pruebas de Upper, la fuente y el destino del bus 3, la lectura de la forma de onda y el ajuste MPE. El envío MIDI de destinos de matriz se limita a 0–33 en el editor para el firmware comprobado. **Leer ajustes globales** actualiza los mandos de **Ajustes globales · extendido**. Los siete campos sin edición verificada se conservan en el volcado y el comparador SysEx. La última ampliación de pruebas en el Desktop con firmware 0.3.124 incluye 40 controles, entre ellos el canal Lower RX. [Catálogo y evidencias](catalogo-nrpn.md).

**Leer controles del panel** solicita Upper, Current Program y Globals en una sola operación. Los tres rangos del filtro, el punto de split y siete controles de interpretación se verificaron con cambios temporales y restauración en el UB-Xa D Desktop. Los ajustes de perfil, incluidos los trims de resonancia, se editan en la pestaña **Atrophy** sobre una copia SysEx. La tabla de validación conserva la evidencia de sus pruebas MIDI.

En Chrome se comprobó el cambio entre español e inglés con mensajes de Biblioteca y Atrophy generados durante el uso. Los nombres de presets se conservan en ambos idiomas.

Para editar los ajustes globales a mano, marca **Habilitar ajustes globales y de sistema** al principio del módulo **Ajustes globales · extendido**. La sección **Copia de ajustes globales** permite leer, descargar y comparar volcados SysEx. Upper RX admite Canal 1 y Todos, y Reenvío MIDI permite alternar USB → DIN tras leer Globals desde el canal 1. El perfil MPE tiene su selector junto a la copia de Globals.

## Generador A · Sonidos

Abre **Generador A · Sonidos** encima del Panel. Selecciona Sutil, Normal o Extremo y pulsa **Generar por MIDI** para aplicar la variación al sonido activo. Sutil combina variaciones moderadas con hasta dos rutas de modulación. Normal usa las variaciones y hasta tres rutas del Extremo anterior. Extremo puede usar hasta cinco rutas y llevar más controles a los límites comprobados. Los tres se limitan a un conjunto explícito de parámetros de Upper y la matriz. Los controles de volumen, calibración, Atrophy y ajustes globales quedan fuera de ese conjunto.

Para aplicar por MIDI, comprueba que Split y Double están apagados y marca **El UB-Xa D está en modo normal**. El generador requiere el formato de volcado Desktop 0.3.124 y un canal compatible con Upper RX. Program Change Tx debe estar activo en el canal del editor para detectar cambios de sonido. Lee el programa y Globals, guarda un respaldo SysEx en este navegador antes de enviar cambios y verifica el resultado con una segunda lectura. El navegador conserva hasta 16 niveles de deshacer. Cada pulsación de **Deshacer variación** recupera el estado anterior si el programa activo conserva el estado esperado. El respaldo del nivel actual también se puede descargar. Esta edición utiliza solo NRPN del sonido activo y solicitudes SysEx de lectura.

**Biblioteca del generador A** permite guardar variaciones, cargarlas directamente por MIDI y exportar o importar los ajustes en JSON. La biblioteca y el respaldo de recuperación se guardan por separado.

## Generador B · Ajustes extendidos

**Generar por MIDI** actúa sobre los ajustes extendidos de Upper cuya escritura y restauración están verificadas. Sutil toma el recorrido del Normal anterior. Normal incorpora los cambios de envolventes, filtro, rutas LFO y ritmo del Extremo anterior. Extremo amplía el recorrido y usa combinaciones más marcadas del arpegiador cuando está activo. Los parámetros seleccionados por B son independientes de los de A. La calibración, los ajustes globales, Atrophy y el tempo quedan fuera de B. El tempo del preset puede acoplarse al tempo global en el firmware probado.

B tiene su propia biblioteca JSON y hasta 16 niveles de deshacer con respaldo SysEx. Ambos generadores verifican el estado de Upper, Lower, el programa y Globals antes de restaurar. Si alternas entre A y B, deshaz primero el cambio más reciente para que el programa coincida con el respaldo correspondiente.

## Generador C · Atrophy

En la pestaña **Atrophy**, **Generar por MIDI** aplica Sutil, Normal o Extremo mediante un volcado SysEx dirigido al búfer **Upper Patch** del Desktop 0.3.124. C usa un conjunto de campos de Atrophy con evidencia MIDI y acústica. Los tres modos amplían progresivamente el margen de variación del ancho de pulso, deriva y respuesta del filtro. Sutil y Normal adoptan las variaciones del Normal y Extremo anteriores. Extremo amplía el recorrido y reparte el panorama de las 16 voces entre los dos extremos estéreo. Las máscaras de calibración, los sesgos del VCA y los perfiles almacenados quedan fuera de ese conjunto.

Si el sonido usa un perfil global, C lee ese perfil y lo incorpora temporalmente en el búfer del sonido activo. La biblioteca C y sus 16 niveles de deshacer son independientes. El respaldo conserva el Upper original, incluida su preferencia de perfil. Deshacer restaura ese búfer, verifica Upper, Current Program y Globals, y se bloquea si el sonido activo cambió. C usa un tipo de volcado sin dirección de banco y los perfiles globales solo se solicitan por lectura.

## Pendiente para cerrar la versión

- Completar la actualización gráfica de la interfaz.
- Revisar en español e inglés los rótulos, las opciones y los mensajes de la interfaz.

La recuperación de una lectura de banco tras reconexión USB quedó comprobada con MIDI simulado en Chrome. La prueba física se dio por cerrada con ese alcance. Las observaciones acústicas de Atrophy quedan en su documentación de pruebas; se cierra esa revisión con las mediciones disponibles.

Los siete ajustes de sistema sin escritura verificada se consultan en los volcados y el comparador SysEx.

La hoja de ruta persistente está en [docs/roadmap.md](docs/roadmap.md); la biblioteca SysEx se describe en [docs/biblioteca-sysex.md](docs/biblioteca-sysex.md).

Referencias y capturas de protocolo: [retorno NRPN](docs/retorno-midi.md), [mediciones Atrophy](docs/atrophy.md) y [secuenciador](docs/secuenciador-interno.md).

## Panel visual V2

En pantallas anchas, los osciladores se apilan en la columna central y la derecha reúne filtro, envolventes y modulación. La matriz queda bajo los módulos principales y el generador B precede a los controles extendidos. Los módulos se redistribuyen según el ancho disponible. Las etiquetas y las opciones seleccionadas pueden ocupar varias líneas. En los desplegables de parámetros, el LED indica una opción activa y se apaga en estados como Apagado, Vacío o valor desconocido. En Atrophy, cada fader se sincroniza con el campo numérico y sus flechas. La edición manual se aplica a la copia local.

Los recursos del paquete aportado para el proyecto se integran en el panel continuo: cada potenciómetro usa un solo puntero de valor, los parámetros binarios tienen un pulsador con LED y la pantalla muestra el control tocado o el último sonido leído. En pantallas estrechas los módulos se apilan para mantener los controles utilizables. Los deslizadores mantienen su acceso por teclado y los selectores de más de dos estados conservan sus menús.

Los modos de oscilador, filtro, portamento y las rutas de modulación tienen pulsadores etiquetados. Cada pulsador de un parámetro con varias opciones independientes modifica únicamente su bit. Sus estados se actualizan con los valores que devuelve el sintetizador. Las formas de onda de los osciladores y de ambos LFO, así como el nivel de OSC 2, se eligen en listas desplegables. [Tabla MIDI y frontal del UB-Xa D](https://manualsfile.com/product/k5aobw4g40g.html).

Se comprobó en Chrome a 420 y 1360 píxeles. Con MIDI simulado se verificó la actualización del puntero al recibir un valor, el cambio de LED sin eco y la protección de los ajustes globales.

En las gráficas ADSR, Attack y Decay tienen recorrido visual cero en su valor mínimo. Release empieza en Note Off. La curva representa valores relativos, sin estimar milisegundos del sintetizador.
