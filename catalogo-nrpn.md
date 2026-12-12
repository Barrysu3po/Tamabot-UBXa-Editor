# Catálogo NRPN del UB-Xa D

El Panel presenta los parámetros con dirección MIDI publicada para el modelo UB-Xa D: mandos de Performance, LFO, envolventes, osciladores, filtro, ocho buses de modulación, arpegiador, MIDI/teclado, pedales y ajustes globales incluidos en el catálogo de la aplicación. Los perfiles Atrophy y datos de secuencias/panoramas se mantienen en la pestaña Atrophy y se leen mediante SysEx, no como NRPN inventados.

La fuente es el **UB-Xa D User Manual**, sección “MIDI NRPNs”, pp. 24–32: [PDF oficial Music Tribe](https://mediadl.musictribe.com/media/PLM/data/docs/0718-AAL/M_BE_0718-AAL_UB-Xa%20D_EN.pdf). La tabla contiene alcance (patch, program, global), límites y enumeraciones. La aplicación conserva los números NRPN oficiales y ofrece selectores para enumeraciones. Los parámetros de alcance global o combinado permanecen deshabilitados hasta que se active **Habilitar ajustes globales y de sistema**; la biblioteca A/B y la variación excluyen esos valores mientras la opción esté desactivada.

Hay una discrepancia en la tabla: las filas de destino de la matriz declaran rango `0–33`, mientras su enumeración da nombres para los valores `0–42`. La interfaz muestra la enumeración textual completa y este punto sigue pendiente de confirmación por el fabricante; no se considera validación física.

## Estado de validación

- **Confirmados por hardware**: cutoff NRPN 640 y resonancia NRPN 641, TX/RX USB, canal 1, con el UB-Xa D desktop.
- **Documentados, pendientes de prueba física**: los demás controles del catálogo. La inclusión significa que su dirección/rango procede del manual; no que su respuesta acústica se haya medido.
- **No enviados por este cambio**: no se transmite ningún valor al sintetizador hasta que el usuario mueva un control; los ajustes globales y combinados requieren habilitación aparte.
