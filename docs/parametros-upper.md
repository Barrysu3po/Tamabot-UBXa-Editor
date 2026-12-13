# Comprobación de parámetros en Upper

El 13 de diciembre de 2026 se comprobó el UB-Xa D Desktop por USB MIDI, canal 1 y firmware 0.3.124. Antes de modificar el sonido activo se leyó y validó el volcado completo `Upper Patch` y se guardó una copia privada fuera del repositorio. La prueba envió solo NRPN y solicitudes de lectura del búfer Upper; no envió volcados ni órdenes de escritura a bancos o presets.

Para cada parámetro se leyó el valor inicial, se envió un valor temporal 512 unidades superior (o inferior si era necesario para permanecer en el rango), se leyó de nuevo Upper, se envió el valor inicial y se volvió a leer Upper. En las 21 comprobaciones el campo correspondiente devolvió el valor temporal y, tras restaurarlo, los 739 bytes del volcado Upper coincidieron con el estado inicial. Se detuvo la prueba si no se confirmaba la restauración.

| Grupo | NRPN comprobados | Parámetros |
| --- | --- | --- |
| Control | 0, 2, 3 | Portamento, detune y detune de voces |
| Envolventes | 384–391 | Ataque, caída, sustain y release del filtro y del amplificador |
| LFO | 257–260 | Velocidad, fase y cantidades de los canales 1 y 2 |
| Osciladores | 512–515 | Ancho de pulso y transposición de los osciladores 1 y 2 |
| Filtro | 642–643 | Cantidad de envolvente y ruido |

Estas pruebas confirman que el sintetizador aceptó esos valores NRPN y que el búfer Upper reflejó los cambios en las condiciones anteriores. Posteriormente, el usuario confirmó que el retorno de los mandos físicos de **portamento (0), detune (2) y detune de voces (3)** funciona en el editor. El retorno físico de los otros 18 parámetros de la tabla sigue pendiente; estas pruebas tampoco abarcan todo el rango de cada parámetro ni otros firmware. Cutoff y resonancia cuentan con pruebas bidireccionales separadas en `docs/retorno-midi.md`.
