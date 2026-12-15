# Hoja de ruta del editor

## Requisitos persistentes

- **Idioma:** selector persistente Español / English y primera capa de traducción añadidos en la rama de trabajo. Completar mensajes dinámicos, opciones enumeradas y cobertura de etiquetas; revisar las tres pestañas en ambos idiomas.
- **Parámetros extendidos:** revisar el catálogo completo del manual, incluidos buses de modulación, arpegiador, mandos de preset y ajustes globales. Confirmar rangos y variantes del UB-Xa D; distinguir lo documentado de lo probado en hardware.
- **Panel principal:** los recursos de la maqueta V2 ya se integran en potenciómetros, pulsadores, laterales y textura. Revisar la distribución final, los rótulos y el idioma en las tres pestañas.
- **Atrophy:** la biblioteca web ya permite asociar un perfil a cada copia compatible y restaurar esas asociaciones desde JSON. Queda completar la gestión visual y comprobar los efectos de los campos pendientes. Véase [Atrophy por sonido](atrophy.md#atrophy-por-sonido-de-la-biblioteca).
- **Biblioteca:** conservar y organizar volcados SysEx completos, con ubicación de banco, importación/exportación, búsqueda y copias portables. No alterar los sonidos guardados en el instrumento.

## Criterios de finalización

1. Los bancos A–D se pueden leer con progreso, cancelar y retomar una lectura interrumpida sin perder las posiciones ya recibidas.
2. Cada sonido está identificado por nombre, banco, posición y firmware; el usuario puede buscar, abrir, renombrar, exportar o quitar una copia local.
3. La copia JSON transporta volcados completos, secuencias y Atrophy; los archivos `.syx` importados se validan antes de guardarse.
4. El idioma cambia toda la interfaz y se mantiene al volver a abrirla.
5. Los parámetros no medidos en el hardware quedan marcados con claridad.
6. La revisión final comprueba el panel en Chrome/Edge y el protocolo con un UB-Xa D conectado, sin escribir presets.
