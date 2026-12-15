# Biblioteca de sonidos SysEx

## Qué guarda

La biblioteca SysEx conserva el volcado completo de cada preset leído, con la ubicación de origen (banco A–D y posición 001–128), nombre del sonido y versión de firmware. Los volcados incluyen los datos extendidos que el lector reconoce, como secuencia y Atrophy. Se guardan en IndexedDB del navegador y no se sincronizan entre equipos.

La lista antigua de instantáneas NRPN sigue separada. Esa función conserva únicamente valores conocidos para comparar o enviar controles; no sustituye un volcado de preset completo.

## Lectura

- **Leer posición** solicita una sola ubicación y la guarda localmente al recibir un volcado íntegro.
- **Leer banco completo** solicita una posición cada vez y muestra el progreso de 128 sonidos. Cada sonido recibido se conserva inmediatamente. **Cancelar** detiene nuevas solicitudes y mantiene lo ya leído. Al reanudar, las posiciones guardadas se omiten; se puede marcar la casilla para volver a leerlas.
- Las solicitudes leen `PatchX`; no envían cambios de programa, parámetros ni mensajes de escritura al instrumento.
- El navegador puede solicitar permiso SysEx. Si la respuesta se interrumpe, el escaneo se detiene y conserva las posiciones anteriores. Si se desconecta un puerto, el editor recupera su selección al volver a detectarlo con el mismo identificador MIDI. Pulsa **Leer banco completo** con la casilla de refresco desmarcada para continuar.

En Chrome con MIDI simulado, se desconectaron ambos puertos tras guardar la posición A126 y antes de responder a A127. Al reconectar no se enviaron mensajes automáticamente y, al reanudar, solo se solicitaron A127 y A128. La biblioteca terminó con 128 posiciones. Queda repetir esta prueba desconectando el cable del sintetizador.

## Copias y gestión

- **Abrir en editor** carga los valores en pantalla y habilita la edición local; no transmite NRPN.
- **Renombrar** solo cambia el nombre local. La etiqueta original del preset permanece en sus datos.
- **Exportar .syx** descarga el volcado original de una posición.
- **Importar .syx** acepta capturas completas de uno o varios presets de banco con cabeceras UB-Xa D o UB-Xa VX. Comprueba cabecera, tamaño, orden de paquetes y checksum.
- **Exportar biblioteca completa (.json)** crea una copia transportable de todos los volcados guardados. Restaurarla añade los sonidos; si un volcado distinto ya ocupa esa ubicación en la biblioteca, se conservan ambos como copias locales.
- **Eliminar copia local** solo borra el registro de IndexedDB.

Los archivos `.syx` conservan la dirección A–D de origen. El editor web no los transmite al sintetizador. Si alguien usa esos archivos en un bibliotecario externo, debe revisar el destino de escritura de ese programa antes de enviar nada.

## Validación pendiente

La lectura individual y las respuestas SysEx se validaron previamente con el UB-Xa D Desktop, firmware 0.3.124. La lectura secuencial de 128 posiciones aún debe probarse con hardware conectado, incluyendo bancos con posiciones vacías y cancelación. La importación de archivos y la persistencia de IndexedDB también necesitan una comprobación visual en Chrome.

## Lectura directa del banco A (12 de diciembre de 2026)

Con el UB-Xa D conectado por USB se enviaron 128 solicitudes de lectura `PatchX` consecutivas para el banco A mediante CoreMIDI, sin enviar volcados ni órdenes de escritura. Las 128 recibieron una cabecera correspondiente, al menos un paquete de datos y el fin de transferencia; el XOR de los paquetes recibidos coincidió. Se insertó una pausa de 90 ms entre transferencias y se utilizó un límite de cinco segundos por respuesta.

Esta comprobación no valida el orden y la longitud completa de todos los paquetes, ni guarda los volcados en la biblioteca web. Siguen pendientes la lectura completa mediante Chrome, la persistencia en IndexedDB y las pruebas de cancelación, reanudación y posiciones vacías.

## Decodificación completa del banco A (13 de diciembre de 2026)

Se repitieron 128 solicitudes de lectura del banco A por CoreMIDI con el Desktop conectado por USB. Las 128 respuestas completas se pasaron al decodificador `decodeUbxaSysexFile` del editor: aceptó las 128, con posiciones A001–A128 y firmware 0.3.124. Este decodificador comprueba, entre otros datos, cabecera, tamaño, orden de paquetes y checksum. La captura temporal de los volcados se eliminó después de la comprobación; no se enviaron órdenes de escritura.

La prueba no ejercita Chrome, IndexedDB, cancelación, reanudación ni bancos vacíos; esas comprobaciones siguen pendientes.

## Comprobación en Chrome del banco A (13 de diciembre de 2026)

El usuario realizó la lectura en la versión publicada con el UB-Xa D conectado: la interfaz mostró progreso 128/128 y la lista de sonidos del banco A. El mensaje de sesión estaba parcialmente tapado en la captura; por tanto, no se documenta como confirmada la cifra exacta de posiciones leídas de nuevo frente a las ya guardadas. El usuario confirmó después que los sonidos seguían en la lista tras recargar la página.

La cancelación y reanudación, así como la exportación y restauración en Chrome, siguen pendientes de comprobación en la interfaz. Hay pruebas automáticas simuladas para cancelaciones durante el almacenamiento y la autorización MIDI, y para preservar nombres y copias distintas al restaurar.

## Cancelación y restauración en Chrome (13 de diciembre de 2026)

Con el UB-Xa D conectado, el usuario volvió a leer el banco B y canceló a 14/128; la interfaz informó de 14 sonidos guardados durante esa sesión. Al reanudar sin volver a leer copias, informó que las 128 posiciones ya estaban guardadas: el banco completo existía previamente, por lo que esa reanudación no ejercitó una posición ausente.

Para comprobar una posición ausente, el usuario eliminó la copia local B001 y volvió a leer B con la opción de refresco desmarcada. La interfaz informó de una posición leída y 127 omitidas. Después importó una copia JSON previamente exportada y la interfaz comunicó que había restaurado 512 sonidos. Se trata de operaciones sobre la biblioteca de Chrome; no se enviaron órdenes de escritura a los bancos del sintetizador. No se ha comprobado en esta prueba la recuperación tras una desconexión física.

## Comparación con UB-Xa VX Names Fix

Ambos editores solicitan un volcado por posición con el nombre de archivo `PatchX`. Las posiciones 001–128 de la web corresponden a 000–127 en el protocolo. Names Fix usa el identificador de modelo 0x21 y aplica una selección de banco MIDI al terminar. La web mantiene el identificador 0x3A validado con el Desktop, comprueba los paquetes y conserva la lectura con cancelación y reanudación. La ampliación a 0x21 se aplica a la importación local de archivos.

Los dos decodifican el nombre de 16 caracteres desde los bytes 78–93 del preset. Names Fix reemplaza apóstrofos por espacios al mostrar el catálogo. La web conserva los apóstrofos. Se comprobó el algoritmo de Names Fix sobre un catálogo capturado del Desktop con 512 entradas y se comparó con 16 volcados de cuatro posiciones de ese instrumento. Coincidieron los nombres de las cuatro posiciones tras aplicar la misma regla de visualización.

La importación de 128 posiciones con cabecera VX se comprobó con un banco sintético de 127 872 bytes que conserva el nombre, la ubicación y el volcado original de cada posición.

### Prueba con archivos reales

Se comprobaron dos exportaciones locales del banco A de 255 750 bytes, una archivada junto a Names Fix. Ambas tienen el mismo patrón de transporte: tramas repetidas por pares, un marcador de fin adicional y la última cabecera repetida al final. Llevan el identificador real del Desktop (0x3A). El importador reconoce esa estructura solo cuando coinciden las tramas repetidas y quedan las 128 posiciones consecutivas de un mismo banco. Después aplica las comprobaciones normales de longitud, orden y checksum.

Cada archivo produjo exactamente 128 presets, A001–A128. Los nombres coincidieron en las 128 posiciones de ambos archivos con una decodificación independiente basada en el algoritmo de Names Fix. Se reimportaron además los 256 volcados individuales normalizados y se comprobó su nombre y posición. La prueba se ejecutó sobre archivos locales, sin conexión MIDI. El archivo no registra la versión exacta de Ctrlr que lo creó.

### Importación de los cuatro bancos en Chrome

Se importaron 512 presets a través del selector de archivos de la Biblioteca en Chrome 158, con un perfil temporal y el editor servido desde un subdirectorio. Se utilizó un archivo Ctrlr real para A. Los archivos SysEx de B, C y D se reconstruyeron concatenando los volcados originales de una copia JSON de Tamabot. En esos tres bancos se compararon los 384 nombres y posiciones con la copia de origen. Los 512 registros seguían disponibles en el selector tras recargar, con la biblioteca habitual y el sintetizador fuera de la prueba.
