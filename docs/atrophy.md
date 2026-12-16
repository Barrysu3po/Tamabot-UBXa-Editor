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

En la primera sesión se compararon los 32 campos y se incorporaron los efectos de la tabla. Los 20 campos que quedaron pendientes se retomaron en la segunda sesión.

## Verificación en Chrome

Al leer A108 por USB MIDI, Chrome mostró 5 en la linealidad de ataque del filtro, el máximo 31 y la observación medida. El editor rechazó 32 y aceptó 31 en la copia local. Una nueva lectura del instrumento recuperó 5.

## Protección de los presets

Cada envío se restringió a un volcado **Upper Patch** sin dirección de banco. Se conservó una copia privada antes de la prueba. Al terminar se recuperó A108 · JN60 Piano y se compararon los volcados de Upper, Lower, programa actual, ajustes globales y el A108 guardado. No se enviaron volcados `PatchX` ni `AtrophyX` de escritura.

[Guía de intercambio SysEx de Behringer v1.1](https://mediadl.musictribe.com/media/PLM/data/docs/0722-AAF/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09_06_Rev.1.1.pdf)

## Comparaciones específicas del 12 de diciembre de 2026

Se repitieron los 20 campos pendientes en el mismo UB-Xa D y con la SSL 2+. Para cada comparación se midió el ajuste inicial (A), se cambió un solo campo (B) y se volvió al ajuste inicial (A). Se comprobó el volcado Upper recibido en cada condición. Para el ancho de pulso se aisló un oscilador, para la afinación y el seguimiento se tocaron notas separadas por octavas, y para el filtro se usó ruido como entrada. Las variaciones de envolvente se midieron con doce disparos por condición.

| Ajuste | A → B → A | Resultado |
| --- | --- | --- |
| Ancho de pulso mínimo del oscilador 1 | 8 → 120 → 8, con el mando cerca del mínimo y unísono configurado a una voz | La relación de amplitudes del segundo armónico y el fundamental pasó aproximadamente de 0,03 a 0,45 y luego a 0,02. |
| Ancho de pulso máximo del oscilador 1 | 160 → 240 → 160 | Con el mando cerca del máximo, el RMS pasó de 0,00801 a 0,00428 y volvió a 0,00780. |
| Velocidad de deriva de osciladores | 0 → 63 → 0, con cantidad de deriva a 55 | Dentro de una nota sostenida, la desviación estándar de afinación pasó de 4,9 a 45,2 y luego a 9,9 cents. Cada cifra resume dos notas. |
| Resonancia de 2 polos | 0 → 255 → 0, con la resonancia del panel alta | El RMS pasó de 0,00120 a 0,00286 y luego a 0,00137. El centroide espectral pasó de 132 a 105 y luego a 137 Hz. |
| Resonancia de 4 polos | 24 → 235 → 24, con la resonancia del panel alta | El RMS pasó de 0,00047 a 0,00485 y luego a 0,00050. En la condición B, la energía se concentró en torno a 100 Hz. |
| Frecuencia mínima de 2 polos | 0 → 48 → 0, con el cutoff al mínimo | A 0 la señal rondó 0,00015 RMS. A 48 subió a 0,00161 y volvió a unos 0,00015. |
| Variación de envolvente del filtro | 0 → 31 → 0, con una envolvente activa sobre ruido | La dispersión entre doce notas de la caída del centroide espectral pasó de unos 190 a 796 Hz y luego a 221 Hz. |
| Error de voltios por octava del filtro | 0 → 63 → 0, con seguimiento activo | Al disparar la nota MIDI 36, el centroide del ruido filtrado pasó de 164 a 254 y luego a 160 Hz. |
| Nota de referencia del filtro | 36 → 90 → 36, con seguimiento activo | Al disparar MIDI 36, el centroide pasó de 352 a 233 y luego a 298 Hz. Al disparar MIDI 84, pasó de 2.581 a 3.080 y luego a 2.597 Hz. |
| Sesgo del VCA con filtro de 2 polos | 48 → 255 → 48, con ese modo activo | El RMS pasó de 0,00142 a 0,01597 y luego a 0,00124. |

Quedaron sin un efecto atribuible con suficiente confianza los dos límites de LFO, las dos opciones de inversión del campo compartido, el error de seguimiento, la variación de seguimiento y la nota de referencia de los osciladores, la cantidad y la velocidad de deriva del filtro y la deriva de voltios por octava del filtro. Las diferencias que aparecieron no se separaron de las diferencias entre las medidas de control.

La prueba se hizo en el búfer temporal Upper. Después se recuperó A108 · JN60 Piano. Upper, Lower, programa actual, ajustes globales, A108 guardado y los perfiles Atrophy 1 y 2 coincidieron byte por byte con las lecturas iniciales.

## Repetición con señales específicas del 12 de diciembre de 2026

La copia de Upper activa se leyó antes de cada serie. Se cargaron cambios solo en ese búfer, sin cambiar de programa ni enviar volcados de escritura `PatchX` o `AtrophyX`. Al terminar, Upper se restauró desde su copia y Upper, Lower, Globals y Current Program volvieron a coincidir byte por byte. La interfaz queda sin afirmar los campos que no mostraron una diferencia repetible.

| Campo | Señal y comparación A → B → A | Resultado |
| --- | --- | --- |
| VCA · variación de envolvente | Dos series independientes de 16 disparos de la misma nota, con 0 → 31 → 0. Se comparó el RMS mediano de cada nota y su coeficiente de variación entre disparos. | En la primera serie, el RMS mediano fue 0,00366 → 0,00639 → 0,00348 y el coeficiente de variación 0,264 → 0,366 → 0,220. En la repetición fue 0,00430 → 0,00780 → 0,00358 y 0,189 → 0,419 → 0,194. La subida del nivel y de la dispersión en B se repitió; A2 volvió cerca de A. |
| Filtro · deriva | Ruido filtrado sostenido, dos notas por estado, 0 → 63 → 0. | El centroide mediano fue 117,9 → 122,9 → 122,3 Hz. La diferencia no superó de forma clara la variación entre A y A2. |
| Filtro · velocidad de deriva | Cantidad de deriva del filtro alta, dos notas sostenidas por estado, 0 → 63 → 0. | La dispersión de la caída del centroide fue 14,7 → 5,6 → 2,0 Hz; el sentido no se repitió al volver a A. |
| Filtro · deriva de voltios por octava | Doce reataques con la misma nota, 0 → 63 → 0. | Los centroides medianos fueron 5.005 → 5.221 → 4.878 Hz; la serie A2 no volvió al nivel de A. |
| Límites de LFO e inversión | Notas sostenidas con modulación activa; cada bit de inversión se aisló por separado. | Los picos de modulación y las medidas espectrales cambiaron entre controles A y A2, por lo que no se atribuye el cambio al campo. |
| Oscilador · error, variación y referencia | Barrido repetido de MIDI 36, 60 y 84, tres ciclos por estado. | El detector de tono no obtuvo lecturas estables en suficientes notas para confirmar un efecto. |

El campo VCA · variación de envolvente se añadió a la ayuda de la interfaz. Los demás campos anteriores siguen editables en la copia del perfil y sin una descripción de efecto confirmado.

## Atrophy por sonido de la biblioteca

En **Biblioteca**, abre una copia SysEx de un preset Desktop 0.3.124. En **Atrophy → Atrophy por sonido**, selecciona el sonido de destino y pulsa **Asociar perfil actual**. Puedes editar el perfil que venía incluido o leer primero uno de los perfiles del sintetizador con **Leer perfil Atrophy** y asociarlo al sonido elegido.

Al volver a abrir ese sonido en la biblioteca, se recuperan sus 32 parámetros, el panorama de las 16 voces y el nombre del perfil en la copia del editor. **Descargar volcado original** conserva los bytes recibidos del sintetizador. **Exportar copia editada** incluye la asociación. **Quitar asociación** recupera los datos Atrophy del volcado original sin modificar los demás campos de la copia que está abierta.

La exportación JSON de la biblioteca incluye las asociaciones. Las copias anteriores siguen siendo compatibles y restaurarlas conserva las asociaciones locales existentes. Si se restaura el mismo volcado con un perfil diferente, se conservan ambos en registros separados. En Chrome se comprobaron dos sonidos con asociaciones independientes, la recuperación al reabrir, la restauración JSON y la desvinculación, todo con MIDI desactivado.

## Generador C en el búfer Upper

La prueba del generador en el UB-Xa D Desktop 0.3.124 partió de un sonido que usaba un perfil Atrophy global. El perfil seleccionado se leyó y se incrustó en el búfer Upper temporal. Sutil cambió 4 parámetros en la prueba, Normal 9 y Extremo 13. En cada caso el programa devuelto coincidió con los datos esperados del búfer. Después de restaurar Upper, los cuatro volcados del instrumento y los ocho perfiles Atrophy guardados coincidieron byte por byte con las referencias. La prueba MIDI verificó valores y restauración. Los efectos acústicos de las combinaciones generadas se evalúan al tocar.

La prueba posterior del panorama aplicó valores a las 16 voces en Normal. El UB-Xa D devolvió los valores enviados. Después de deshacer, las cuatro áreas y los ocho perfiles globales volvieron a coincidir byte por byte con la referencia.
