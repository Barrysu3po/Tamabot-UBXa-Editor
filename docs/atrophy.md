# Validación acústica de Atrophy

Prueba del 11 de diciembre de 2026 con un Behringer UB-Xa D Desktop, firmware 0.3.124, por USB MIDI y con la salida de línea conectada a una SSL 2+. Los campos se probaron en el búfer **Upper Patch** con Atrophy guardado en el propio sonido. Para cada par se mantuvieron los mismos ajustes, notas MIDI y velocidad, y se cambió un solo campo de Atrophy. Se leyó el búfer después de cada envío para comprobar el valor que aplicó el firmware.

## Resultados reproducibles

| Ajuste | Comparación | Medición |
| --- | --- | --- |
| Panorama por voz | 32, 128 y 224, aplicados por igual a las 16 voces | Con 32 la izquierda superó a la derecha en 16,8 dB. Con 224 la derecha superó a la izquierda en 17,8 dB. Con 128 la diferencia quedó por debajo de 1 dB en magnitud. |
| Ancho de pulso mínimo del oscilador 2 | 16 y 112, onda de pulso y mando a un valor bajo | En ambas tandas aumentó el segundo armónico respecto al fundamental. En la repetición, la relación pasó de 0,13 a 1,52. |
| Ancho de pulso máximo del oscilador 2 | 127 y 255, onda de pulso y mando a un valor alto | En ambas tandas bajó el nivel. En la repetición, entre 180 y 340 ms, el RMS pasó de 0,01012 a 0,00521. |
| Desplazamiento de modulación de pulso | 32 y 220 con modulación de ancho de pulso activa | La relación de amplitudes del segundo armónico y el fundamental pasó aproximadamente de 0,02 a 0,27. |
| Deriva de osciladores | 0 y 63, misma nota MIDI 84 en cuatro disparos | La dispersión de la afinación mediana entre notas pasó de unos 2 a unos 58 cents. |
| Frecuencia mínima del filtro de 4 polos | 0 y 48 con el cutoff al mínimo, nota MIDI 36 | El nivel RMS en la parte sostenida pasó de 0,00021, próximo al fondo, a 0,00527. |
| Linealidad de ataque del filtro | 0 y 31 con la envolvente del filtro activa | En la ventana inicial de 80–180 ms, el RMS pasó de 0,00805 a 0,00149. El ataque inicial fue más suave con 31. |
| Linealidad de caída del filtro | 0 y 31 con la envolvente del filtro activa | Entre 600 y 950 ms tras el ataque, el RMS pasó de 0,00281 a 0,01209. Con 31 se mantuvo más señal al final de la caída. |
| Desplazamiento de seguimiento del filtro | 0 y 63 con seguimiento de teclado activo, nota MIDI 72 | El nivel RMS en la parte sostenida pasó de 0,00356 a 0,00021, próximo al fondo. |
| Sesgo del VCA en unísono | 64 y 255 con unísono activo | El nivel RMS en la parte sostenida pasó de 0,00157 a 0,00835. |
| Sesgo principal del VCA | 64 y 255 | El nivel RMS en la parte sostenida pasó de 0,00022, próximo al fondo, a 0,00955. |
| Linealidad de ataque del VCA | 0 y 31 con la envolvente del VCA activa | Entre 80 y 180 ms, el RMS pasó de 0,00544 a 0,00080. |
| Linealidad de caída del VCA | 0 y 31 con la envolvente del VCA activa | Entre 600 y 950 ms tras el ataque, el RMS pasó de 0,00048 a 0,00702. |

Los niveles son RMS normalizados. Se comparó la mediana de ventanas por nota y luego la mediana entre repeticiones. Para el panorama se usó la relación entre los dos canales. Para la afinación se estimó el período de la señal en ventanas de 20 ms y se midió la dispersión de las medianas de cada nota. Los resultados describen la respuesta con el sonido y los ajustes de prueba.

El firmware aceptó 31 y devolvió ese mismo valor al recibir 32 en los cuatro controles de linealidad de ataque y caída de filtro y VCA. También devolvió 31 al enviar los máximos anteriores del editor, 63, 255, 63 y 96 respectivamente. La interfaz limita esos cuatro controles a 0–31 en el Desktop con firmware 0.3.124.

Se compararon los 32 campos. Los efectos de la tabla son los que se incorporaron al editor. Para los demás campos hacen falta señales o mediciones más específicas. Entre ellos están los límites de los LFO, la inversión de modulación, los anchos de pulso del oscilador 1, las variantes de seguimiento y velocidad de deriva de los osciladores, la resonancia, la frecuencia mínima de 2 polos, la deriva y las variaciones del filtro, el VCA con el filtro de 2 polos y las variaciones de envolvente. En esas pruebas, la señal quedó cerca del ruido de fondo o la variación entre notas dificultó atribuir el efecto al campo evaluado.

## Verificación en Chrome

Al leer A108 por USB MIDI, Chrome mostró 5 en la linealidad de ataque del filtro, el máximo 31 y la observación medida. El editor rechazó 32 y aceptó 31 en la copia local. Una nueva lectura del instrumento recuperó 5.

## Protección de los presets

Cada envío se restringió a un volcado **Upper Patch** sin dirección de banco. Se conservó una copia privada antes de la prueba. Al terminar se recuperó A108 · JN60 Piano y se compararon los volcados de Upper, Lower, programa actual, ajustes globales y el A108 guardado. No se enviaron volcados `PatchX` ni `AtrophyX` de escritura.

[Guía de intercambio SysEx de Behringer v1.1](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09_06_Rev.1.1.pdf)
