# Hoja de ruta del editor

## Requisitos persistentes

- **Idioma:** añadir un botón visible Español / English. Debe traducir la interfaz completa, no solo los botones: navegación, parámetros, estados MIDI, diálogos, biblioteca, Atrophy y mensajes de error. Guardar la preferencia en el navegador.
- **Parámetros extendidos:** revisar el catálogo completo del manual, incluidos buses de modulación, arpegiador, mandos de preset y ajustes globales. Confirmar rangos y variantes del UB-Xa D; distinguir lo documentado de lo probado en hardware.
- **Panel principal:** usar UB-Xa Editor 27 como referencia para una placa ancha de controles densos, agrupación impresa y mandos visibles.
- **Atrophy:** usar UB-Xa VX como referencia para perfiles, datos por preset, bloqueo y panorama de las 16 voces. En la web, preservar edición sobre copias locales y no añadir escritura SysEx al sintetizador sin una fase segura y autorización específica.
- **Biblioteca:** conservar y organizar volcados SysEx completos, con ubicación de banco, importación/exportación, búsqueda y copias portables. No alterar los sonidos guardados en el instrumento.

## Criterios de finalización

1. Los bancos A–D se pueden leer con progreso, cancelar y retomar una lectura interrumpida sin perder las posiciones ya recibidas.
2. Cada sonido está identificado por nombre, banco, posición y firmware; el usuario puede buscar, abrir, renombrar, exportar o quitar una copia local.
3. La copia JSON transporta volcados completos, secuencias y Atrophy; los archivos `.syx` importados se validan antes de guardarse.
4. El idioma cambia toda la interfaz y se mantiene al volver a abrirla.
5. Los parámetros no medidos en el hardware quedan marcados con claridad.
6. La revisión final comprueba el panel en Chrome/Edge y el protocolo con un UB-Xa D conectado, sin escribir presets.
