# Retorno MIDI al editor

## Referencia UB-Xa VX

Se inspeccionó en modo de solo lectura el paquete de panel Ctrlr incluido en UB-Xa VX 7.1064. Sus scripts de envío muestran NRPN de 14 bits con selección de parámetro mediante CC 99 (MSB) y CC 98 (LSB), seguida del valor mediante CC 6 (MSB) y CC 38 (LSB). El editor conserva ese protocolo y los identificadores de cutoff (640) y resonancia (641) que ya se habían contrastado con el UB-Xa D.

## Ajuste del decodificador

El editor ya emparejaba el valor cuando recibía CC 6 antes de CC 38. Ahora también espera ambos bytes si llegan en el orden CC 38 y después CC 6. Al iniciar otro NRPN, cambiar el parámetro o recibir selección RPN, descarta bytes parciales para que no se mezclen valores de controles distintos. El valor completo se entrega una sola vez a la interfaz; la recepción no genera transmisión MIDI.

La prueba de integración usa las capturas guardadas de cutoff y resonancia y añade el orden inverso para resonancia. Comprueba el canal, el valor de 14 bits, la actualización del receptor y la ausencia de eco. No escribe datos en el sintetizador.

## Límites

La aplicación UB-Xa VX se inspeccionó como referencia de protocolo y definición del panel, sin ejecutar operaciones MIDI. Chrome tiene abierto el editor desde file://, protocolo que el control de navegador disponible no permite inspeccionar o recargar. Por ello, esta corrección aún requiere una comprobación visual en el Chrome del usuario y una confirmación con el UB-Xa D; las pruebas automatizadas no se presentan como validación física.


## Mandos físicos de la sección Manual

El usuario observó retorno en los demás mandos que probó y señaló tres excepciones en su configuración: Volumen, Balance y Master Tune. La observación no identifica individualmente todos los demás NRPN.

El volumen del preset es NRPN 128. El mando físico Volumen ajusta el volumen maestro y, con Shift, el del preset. El manual documenta los pares CC 7/39 para el volumen maestro, 8/40 para Balance y 3/35 para Master Tune. El editor muestra esas lecturas por separado cuando llegan por el canal seleccionado. Se comprobó con MIDI simulado que no se retransmiten ni modifican el volumen del preset. Al mover esos tres mandos en su UB-Xa D, el usuario no vio cambios en los indicadores del editor. La causa queda por determinar si se retoma esta mejora. El manual especifica la transmisión CC con NRPN desactivado. [Manual oficial del UB-Xa D](https://cdn.mediavalet.com/aunsw/musictribe/ZjgFIKWo3E-ESIw1i_UI5Q/zxRH8pvLsk6wBC00ium7Ag/Original/M_BE_0718-AAL_UB-Xa%20D_EN.pdf#page=22).
