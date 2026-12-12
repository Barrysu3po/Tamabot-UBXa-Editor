# Retorno MIDI al editor

## Referencia UB-Xa VX

Se inspeccionó en modo de solo lectura el paquete de panel Ctrlr incluido en UB-Xa VX 7.1064. Sus scripts de envío muestran NRPN de 14 bits con selección de parámetro mediante CC 99 (MSB) y CC 98 (LSB), seguida del valor mediante CC 6 (MSB) y CC 38 (LSB). El editor conserva ese protocolo y los identificadores de cutoff (640) y resonancia (641) que ya se habían contrastado con el UB-Xa D.

## Ajuste del decodificador

El editor ya emparejaba el valor cuando recibía CC 6 antes de CC 38. Ahora también espera ambos bytes si llegan en el orden CC 38 y después CC 6. Al iniciar otro NRPN, cambiar el parámetro o recibir selección RPN, descarta bytes parciales para que no se mezclen valores de controles distintos. El valor completo se entrega una sola vez a la interfaz; la recepción no genera transmisión MIDI.

La prueba de integración usa las capturas guardadas de cutoff y resonancia y añade el orden inverso para resonancia. Comprueba el canal, el valor de 14 bits, la actualización del receptor y la ausencia de eco. No escribe datos en el sintetizador.

## Límites

La aplicación UB-Xa VX se inspeccionó como referencia de protocolo y definición del panel, sin ejecutar operaciones MIDI. Chrome tiene abierto el editor desde file://, protocolo que el control de navegador disponible no permite inspeccionar o recargar. Por ello, esta corrección aún requiere una comprobación visual en el Chrome del usuario y una confirmación con el UB-Xa D; las pruebas automatizadas no se presentan como validación física.
