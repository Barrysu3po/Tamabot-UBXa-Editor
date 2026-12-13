# Comprobación de parámetros en Upper

El 13 de diciembre de 2026 se comprobó el UB-Xa D Desktop por USB MIDI, canal 1 y firmware 0.3.124. Antes de modificar el sonido activo se leyó y validó el volcado completo `Upper Patch` y se guardó una copia privada fuera del repositorio. La prueba envió solo NRPN y solicitudes de lectura del búfer Upper; no envió volcados ni órdenes de escritura a bancos o presets.

Para cada parámetro se leyó el valor inicial, se envió un valor temporal 512 unidades superior (o inferior si era necesario para permanecer en el rango), se leyó de nuevo Upper, se envió el valor inicial y se volvió a leer Upper. En las 31 comprobaciones el campo correspondiente devolvió el valor temporal y, tras restaurarlo, los 739 bytes del volcado Upper coincidieron con el estado inicial. Se detuvo la prueba si no se confirmaba la restauración.

| Grupo | NRPN comprobados | Parámetros |
| --- | --- | --- |
| Control | 0–3, 128 | Portamento, portamento bend, detune, detune de voces y volumen |
| Envolventes | 384–396 | Filtro, amplificador, ataques y delays de modulación, y release de pedal |
| LFO | 256–260 | Punto de disparo, velocidad, fase y cantidades de los canales 1 y 2 |
| Osciladores | 512–515 | Ancho de pulso y transposición de los osciladores 1 y 2 |
| Filtro | 642–643 | Cantidad de envolvente y ruido |
| Matriz | 768–769 | Cantidad de los buses 1 y 2 |

Estas pruebas confirman que el sintetizador aceptó esos valores NRPN y que el búfer Upper reflejó los cambios en las condiciones anteriores. Posteriormente, el usuario confirmó que el retorno de los mandos físicos de **portamento (0), detune (2) y detune de voces (3)** funciona en el editor. El retorno físico de los otros 28 parámetros de la tabla sigue pendiente; estas pruebas tampoco abarcan todo el rango de cada parámetro ni otros firmware. Cutoff y resonancia cuentan con pruebas bidireccionales separadas en `docs/retorno-midi.md`.

En la prueba del volumen (NRPN 128), el valor inicial 16320 se cambió temporalmente a 15808. La lectura Upper devolvió 15808 y, tras restaurar 16320, el volcado completo volvió a coincidir con la copia inicial. Esta prueba no comprueba el retorno del mando físico.

## Incidencia en la matriz

En una prueba posterior del bus 3 (NRPN 770) el valor respondió, pero tras restaurarlo el volcado Upper presentó diferencias en los bytes 20–21, correspondientes al ataque de filtro. Una lectura posterior mostró además diferencias en los bytes 22–23, 28–29 y 62–63; su origen no se ha determinado. Se detuvieron los envíos MIDI y la restauración completa no quedó verificada. Se conserva una copia privada previa. El bus 3 no se cuenta como validado; no se enviaron escrituras de presets. Los cambios de estado activo requieren revisión antes de reanudar las pruebas.
