# Hoja de ruta del editor

## Requisitos persistentes

- **Idioma:** selector persistente Español / English publicado. Se revisaron los textos generados de Atrophy y las operaciones de Biblioteca. Queda revisar las opciones enumeradas del Panel.
- **Parámetros extendidos:** revisar el catálogo completo del manual, incluidos buses de modulación, arpegiador, mandos de preset y ajustes globales. La tabla de validación del Panel muestra la evidencia individual de los 180 controles. Queda confirmar los rangos y el retorno físico pendientes.
- **Panel principal:** los recursos de la maqueta V2 ya se integran en potenciómetros, pulsadores, laterales y textura. El selector de la LCD tiene confirmación del usuario con su UB-Xa D. Queda la revisión final de los rótulos del Panel.
- **Atrophy:** la biblioteca web ya permite asociar un perfil a cada copia compatible y restaurar esas asociaciones desde JSON. Queda comprobar los efectos de los campos pendientes. Véase [Atrophy por sonido](atrophy.md#atrophy-por-sonido-de-la-biblioteca).
- **Biblioteca:** conservar y organizar volcados SysEx completos, con ubicación de banco, importación/exportación, búsqueda y copias portables. La recuperación tras desconexión está comprobada en Chrome con MIDI simulado. Falta repetirla con el USB del sintetizador.

## Generadores MIDI después de validar los controles

| Generador | Alcance |
| --- | --- |
| A · Sonidos | Implementado con aplicación directa por MIDI, biblioteca independiente y hasta 16 niveles de deshacer con respaldo persistente. |
| B · Ajustes extendidos | Implementado con parámetros verificados de Upper, aplicación directa, biblioteca independiente y hasta 16 niveles de deshacer. |
| C · Atrophy | Parámetros de Atrophy mediante MIDI cuando esté verificada la edición segura del perfil del sonido activo. |

Cada generador tendrá tres intensidades. **Sutil** y **Normal** deben producir resultados musicalmente utilizables. **Extremo** permite resultados extraños y experimentales dentro de los rangos que admite el instrumento. Cada generador tendrá su propia biblioteca de valores para guardar, cargar, exportar e importar ajustes. El envío MIDI actuará sobre el sonido activo o el perfil confirmado y la generación nunca guardará el resultado en los bancos de presets.

La implementación de C comienza después de validar sus controles y las operaciones de restauración correspondientes. Para Atrophy queda pendiente diseñar y verificar el flujo de edición MIDI que aísle el perfil del sonido activo de los perfiles compartidos.

## Criterios de finalización

1. Los bancos A–D se pueden leer con progreso, cancelar y retomar una lectura interrumpida sin perder las posiciones ya recibidas.
2. Cada sonido está identificado por nombre, banco, posición y firmware; el usuario puede buscar, abrir, renombrar, exportar o quitar una copia local.
3. La copia JSON transporta volcados completos, secuencias y Atrophy; los archivos `.syx` importados se validan antes de guardarse.
4. El idioma cambia toda la interfaz y se mantiene al volver a abrirla.
5. Los parámetros no medidos en el hardware quedan marcados con claridad.
6. La revisión final comprueba el panel en Chrome/Edge y el protocolo con un UB-Xa D conectado, sin escribir presets.
