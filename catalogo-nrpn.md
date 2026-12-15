# Catálogo NRPN del UB-Xa D

El Panel presenta los parámetros con dirección MIDI publicada para el modelo UB-Xa D: mandos de Performance, LFO, envolventes, osciladores, filtro, ocho buses de modulación, arpegiador, MIDI/teclado, pedales y ajustes globales incluidos en el catálogo de la aplicación. Los perfiles Atrophy y datos de secuencias/panoramas se mantienen en la pestaña Atrophy y se leen mediante SysEx, no como NRPN inventados.

La fuente es el **UB-Xa D User Manual**, sección “MIDI NRPNs”, pp. 24–32: [PDF oficial Music Tribe](https://mediadl.musictribe.com/media/PLM/data/docs/0718-AAL/M_BE_0718-AAL_UB-Xa%20D_EN.pdf). La tabla contiene alcance (patch, program, global), límites y enumeraciones. La aplicación conserva los números NRPN oficiales y ofrece selectores para enumeraciones. Los parámetros de alcance global o combinado permanecen deshabilitados hasta que se active **Habilitar ajustes globales y de sistema**; la biblioteca A/B y la variación excluyen esos valores mientras la opción esté desactivada.

Hay una discrepancia en la tabla: las filas de destino de la matriz declaran rango `0–33`, mientras su enumeración da nombres para los valores `0–42`. La interfaz muestra la enumeración textual completa y este punto sigue pendiente de confirmación por el fabricante; no se considera validación física.

## Estado de validación

El desplegable **Panel → Validación por control** muestra los 180 NRPN del catálogo. La columna de prueba resume la evidencia de cada dirección y la de retorno físico indica si el movimiento de un mando del instrumento se comprobó en el editor. Los resultados corresponden al UB-Xa D Desktop con firmware 0.3.124 y a los valores probados.

- **Retorno de mandos confirmado.** Portamento (0), detune (2), detune de voces (3), cutoff (640) y resonancia (641). Cutoff y resonancia tienen pruebas de envío y recepción aparte.
- **Envío y restauración en Upper.** Se comprobó un cambio temporal y la vuelta al estado original en 46 NRPN. Para 43 de ellos sigue pendiente el retorno desde el mando físico.
- **Comprobaciones adicionales.** Fuente y destino del bus 3 (780, 781), lectura de Pulso y Sierra del oscilador 1 (518) y cambio y restauración del perfil MPE (1165) mediante Globals.
- **Documentados en el manual.** Los demás NRPN conservan la dirección y el rango publicados, con la validación física pendiente. La tabla señala los destinos 34–42 de cada bus por la discrepancia del manual.

[Pruebas de Upper y Globals](docs/parametros-upper.md) · [Retorno MIDI](docs/retorno-midi.md) · [Mediciones Atrophy](docs/atrophy.md)
