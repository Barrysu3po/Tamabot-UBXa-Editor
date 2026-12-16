# Catálogo NRPN del UB-Xa D

El Panel presenta los parámetros con dirección MIDI publicada para el modelo UB-Xa D: mandos de Performance, LFO, envolventes, osciladores, filtro, ocho buses de modulación, arpegiador, MIDI/teclado, pedales y ajustes globales incluidos en el catálogo de la aplicación. Los perfiles Atrophy y datos de secuencias/panoramas se mantienen en la pestaña Atrophy y se leen mediante SysEx, no como NRPN inventados.

La fuente es el **UB-Xa D User Manual**, sección “MIDI NRPNs”, pp. 24–32: [PDF oficial Music Tribe](https://mediadl.musictribe.com/media/PLM/data/docs/0718-AAL/M_BE_0718-AAL_UB-Xa%20D_EN.pdf). La tabla contiene alcance (patch, program, global), límites y enumeraciones. La aplicación conserva los números NRPN oficiales y ofrece selectores para enumeraciones. Los parámetros de alcance global o combinado permanecen deshabilitados hasta que se active **Habilitar ajustes globales y de sistema**; la biblioteca A/B y la variación excluyen esos valores mientras la opción esté desactivada.

La tabla del manual declara un rango de destinos de matriz 0–33 y enumera opciones hasta 42. En el Desktop con firmware 0.3.124, el bus 3 convirtió 34–42 en 33 al recibirlos. Los otros siete buses hicieron lo mismo con los valores 34 y 42. El Panel permite enviar destinos 0–33 y conserva la enumeración completa para leer copias existentes.

## Estado de validación

El desplegable **Panel → Validación por control** muestra los 180 NRPN del catálogo. La columna de prueba resume la evidencia de cada dirección y la de retorno físico indica si el movimiento de un mando del instrumento se comprobó en el editor. Los resultados corresponden al UB-Xa D Desktop con firmware 0.3.124 y a los valores probados.

- **Retorno de mandos confirmado.** Portamento (0), detune (2), detune de voces (3), cutoff (640) y resonancia (641). Cutoff y resonancia tienen pruebas de envío y recepción aparte.
- **Envío y restauración en Upper.** Se comprobó un cambio temporal y la vuelta al estado original en 46 NRPN. Para 43 de ellos sigue pendiente el retorno desde el mando físico.
- **39 pruebas adicionales sobre el sonido activo.** Se comprobó el envío y la restauración de controles de portamento, envolventes, osciladores, filtro, matriz y arpegiador.
- **Pruebas anteriores por separado.** Fuente y destino del bus 3 (780, 781), y cambio y restauración del perfil MPE (1165) mediante Globals.
- **40 pruebas nuevas con el sonido activo.** Seis controles de preset, nueve ajustes globales y 25 mandos del perfil Atrophy asociado al preset. Se verificó la restauración en los cuatro volcados. Las pruebas de máscaras cubren los bits concretos que figuran en el registro.
- **Dos ajustes de encaminamiento verificados.** Upper RX entre Canal 1 y Todos, y USB → DIN dentro de Reenvío MIDI. La edición manual conserva el resto de bits de reenvío.
- **Siete ajustes de sistema de solo lectura.** ID SysEx y las seis máscaras de voz y calibración. Sus valores se conservan en el volcado y el comparador SysEx. Los mensajes de ID SysEx y de la primera máscara de voz cambiaron otros campos en este firmware.

[Pruebas de Upper y Globals](docs/parametros-upper.md) · [Retorno MIDI](docs/retorno-midi.md) · [Mediciones Atrophy](docs/atrophy.md)
