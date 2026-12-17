# Hoja de ruta del editor

## Pendiente para cerrar la versión

- **Interfaz:** completar la actualización gráfica del editor.
- **Idiomas:** verificar los rótulos, las opciones y los mensajes de la interfaz en español e inglés. El selector conserva el idioma elegido y ya se revisaron los textos generados de Atrophy y las operaciones de Biblioteca.

## Validación registrada

- **Mandos físicos.** En el UB-Xa D del usuario, mover volumen maestro, Balance y Master Tune no actualizó el editor. Resolver su retorno queda como mejora opcional. [Retorno MIDI](retorno-midi.md#mandos-físicos-de-la-sección-manual)
- **Atrophy.** La revisión acústica se cierra con las mediciones registradas. [Mediciones de Atrophy](atrophy.md)
- **Biblioteca.** La recuperación de una lectura interrumpida tras reconexión quedó comprobada con MIDI simulado en Chrome. La comprobación se da por cerrada con ese alcance. [Biblioteca SysEx](biblioteca-sysex.md)

## Generadores MIDI

| Generador | Alcance |
| --- | --- |
| A · Sonidos | Implementado con aplicación directa por MIDI, biblioteca independiente y hasta 16 niveles de deshacer con respaldo persistente. |
| B · Ajustes extendidos | Implementado con parámetros verificados de Upper, aplicación directa, biblioteca independiente y hasta 16 niveles de deshacer. |
| C · Atrophy | Implementado con SysEx limitado al búfer Upper, biblioteca independiente y hasta 16 niveles de deshacer. |

Cada generador ofrece **Sutil**, **Normal** y **Extremo**, con su propia biblioteca para guardar, cargar, exportar e importar ajustes. El Normal actual usa la intensidad del Extremo anterior. La generación actúa sobre el sonido activo en el búfer de edición.

El generador C usa el perfil incrustado en Upper. Si el sonido usa un perfil global, copia sus datos mediante una solicitud de lectura y mantiene la edición en el búfer.

## Comprobaciones de regresión

1. Los bancos A–D se pueden leer con progreso, cancelar y retomar una lectura interrumpida sin perder las posiciones ya recibidas.
2. Cada sonido está identificado por nombre, banco, posición y firmware; el usuario puede buscar, abrir, renombrar, exportar o quitar una copia local.
3. La copia JSON transporta volcados completos, secuencias y Atrophy; los archivos `.syx` importados se validan antes de guardarse.
4. El idioma cambia toda la interfaz y se mantiene al volver a abrirla.
5. Los parámetros no medidos en el hardware quedan marcados con claridad.
6. El funcionamiento con un UB-Xa D conectado se comprueba sin escribir presets. Chrome se usó en las pruebas del proyecto y el usuario confirmó el funcionamiento en Firefox de escritorio con su UB-Xa D.
