# Ligaduras y pausas del secuenciador interno

## A035 · Chess+

Prueba del 10 de diciembre de 2026 con un UB-Xa D Desktop, firmware 0.3.124. La secuencia de fábrica tiene 17 pasos. En el volcado, el primer paso contiene las notas MIDI 72, 75, 67 y 70, y el segundo contiene cuatro marcadores 0x7F. Se seleccionó A035 por USB MIDI, se verificó el volcado activo contra el del banco y se arrancó el secuenciador interno con MIDI Start y reloj USB de 24 pulsos por negra. Se activó temporalmente el reenvío MIDI del secuenciador para registrar sus Note On y Note Off.

| Medición desde el inicio de la captura | Resultado |
| --- | --- |
| 1,120 s | Note On para las cuatro notas del paso 1 |
| Aproximadamente 1,68 s, comienzo del paso 2 | Las cuatro notas siguen activas, sin Note On ni Note Off nuevos |
| 2,075 s | Note Off para las cuatro notas, unos 955 ms después del ataque |
| 2,243 s | Note On del paso 3 |

El paso 2 liga las cuatro notas del paso 1. La salida de línea, medida con la SSL 2+ en ventanas de 20 ms, alcanzó un RMS normalizado de 0,029 de media entre 1,20 y 1,58 s. Entre 1,72 y 2,00 s se redujo a 0,00019 de media, comparable al nivel de fondo entre acordes. El ataque siguiente volvió a elevar el nivel a 0,037 de media entre 2,31 y 2,57 s. Cada media usa el canal con mayor nivel RMS en cada ventana. El sonido de Chess+ puede parecer una pausa al oído aunque el MIDI confirme la ligadura.

La prueba confirma el caso del acorde seguido por cuatro marcadores 0x7F. Queda por comprobar cómo interpretar otros usos del marcador y el bit alto de las notas del tercer paso.

## Recuperación del sonido activo

Antes de la prueba se guardaron copias locales privadas de Upper, Lower, programa actual y ajustes globales. Se identificó el sonido activo como A108 · JN60 Piano. Su Upper difería del preset guardado únicamente en el valor de resonancia. Al terminar se detuvo el secuenciador, se restauraron el reloj interno y el reenvío MIDI original, se volvió a seleccionar A108 y se restauró la resonancia por NRPN. Los volcados posteriores de Upper, Lower y ajustes globales coincidieron byte por byte con los iniciales. La prueba usó selección de programa, ajustes temporales y lecturas SysEx, sin escrituras de presets.

## A034 · Bass I

Prueba del 11 de diciembre de 2026 con el mismo UB-Xa D Desktop y firmware. En el volcado de A034, los tres primeros pasos son `B0 FF FF FF FF FF FF FF`, `FF FF FF FF FF FF FF FF` y `BC FF FF FF FF FF FF FF`. Los pasos 1 y 3 contienen las notas MIDI 48 y 60, respectivamente. El paso 2 está vacío.

Se confirmó que el sonido seleccionado coincidía con el volcado de A034. Se arrancó el secuenciador interno por USB a 120 BPM. En tres vueltas consecutivas, la nota 48 terminó unos 95–97 ms después de arrancar el paso 1. No hubo ningún Note On durante el paso 2, que empezó unos 125 ms después del paso 1. La nota 60 entró al inicio del paso 3, unos 250 ms después del primer ataque. El secuenciador pasó aproximadamente 153–155 ms sin notas activas entre ambos ataques, incluidos los últimos 28–30 ms del paso 1.

La salida de línea de la SSL 2+, medida en ventanas de 20 ms, decayó durante ese hueco. En las tres vueltas, los mínimos inmediatamente anteriores al siguiente ataque fueron 0,004, 0,012 y 0,007 RMS normalizado, frente a picos de 0,398 a 0,458 al volver a sonar. El paso vacío actúa como pausa y deja decaer la cola del sonido. Este resultado corresponde a ocho bytes `FF` en la secuencia de A034.

Se guardaron copias locales antes de la prueba. El estado inicial coincidía con A108 · JN60 Piano tal como estaba guardado, con resonancia 548. Después se restauraron la selección del sonido, el reloj interno y el reenvío MIDI original. Los volcados completos de Upper, Lower, programa actual y ajustes globales fueron idénticos a los originales. No se escribieron presets.

Fuentes:
- [Manual UB-Xa D, secuenciador, p. 10](https://mediadl.musictribe.com/media/PLM/data/docs/0718-AAL/M_BE_0718-AAL_UB-Xa%20D_EN.pdf#page=10)
- [Guía de intercambio SysEx de Behringer, v1.1](https://cdn.mediavalet.com/aunsw/musictribe/M_ZolFT2MEm5CiTQvZCxzA/YkqPSXM0I0uSlIHtGIsNkg/Original/Sysex%20Guide_BE_0722-AAF_UB-Xa_UB-Xa%20D_2024_09-06_Rev.1.1.pdf)
- [UB-Xa VX y notas del autor](https://aka-v-c-f.blogspot.com/2024/10/ub-xa-editor-v3.html)
