# Tamabot UB-Xa Editor — instrucciones de desarrollo

## Objetivo
Construir un editor web online para el Behringer UB-Xa D (desktop), con feedback MIDI bidireccional real. El usuario (Nacho / Tamabot) dirige el diseño y prueba el hardware; Codex se encarga de implementar, depurar, documentar y probar el software con la máxima autonomía posible.

## Arquitectura y despliegue
- Aplicación web estática, HTML/CSS/JavaScript o TypeScript si aporta valor. Sin servidor MIDI, sin cuentas de usuario, sin dependencias innecesarias.
- Web MIDI API sobre HTTPS (GitHub Pages), inicialmente Chrome/Edge de escritorio en macOS; USB MIDI y selección manual de entrada/salida/canal. No prometer compatibilidad con Safari/iOS sin comprobarla.
- Repositorio independiente Tamabot-UBXa-Editor. No modificar otros repositorios. Mantener el sitio en una rama o carpeta de despliegue documentada; preparar PR y describir cualquier paso manual de publicación.
- Separar transporte MIDI, catálogo de parámetros, codificación/decodificación, estado del editor y UI. Mantener pruebas ejecutables localmente; evitar GitHub Actions salvo necesidad y autorización para gastar cuota.

## Requisitos prioritarios (MVP)
1. Verificar los mensajes MIDI específicos del UB-Xa D contra documentación oficial, anotando fuente, revisión y firmware aplicable. No asumir que UB-Xa con teclado y UB-Xa D son idénticos. Validar identificadores, unidades, rangos, valores discretos, transmisión y recepción, parámetros por parte y ajustes globales.
2. Al mover un knob físico, actualizar su equivalente virtual sin retransmitir el mensaje recibido. Al mover un knob virtual, enviar el valor correspondiente al sintetizador. No confundir eco o estado local con confirmación del hardware. Evitar bucles, limitar frecuencia de mensajes y gestionar desconexiones, cambios de puerto, canales y mensajes intercalados.
3. Implementar CC/NRPN según lo documentado, incluidas variantes MSB/LSB si el dispositivo las utiliza. Mantener precisión nativa de cada parámetro, hasta 14 bits cuando proceda.
4. No enviar valores por defecto al conectar. Mostrar valores desconocidos como tales. Monitor MIDI con RX/TX, fuente, canal, parámetro y valor. Simulador independiente para probar sin sintetizador real.
5. Investigar solicitudes/volcados SysEx del preset actual y cambios de preset. Pedir permiso SysEx solo cuando sea necesario; separar operaciones de lectura de las de escritura. Sincronizar automáticamente solo si el protocolo lo permite. No sobrescribir presets del hardware sin confirmación explícita. Si hay funciones no documentadas, marcarlas como pendientes y solicitar una captura MIDI puntual, no inventar comandos.
6. UI responsive de aspecto profesional inspirado en la estructura del UB-Xa D, con knobs animados, etiquetas, unidades y edición precisa con ratón, teclado y gestos. Mantener controles hardware y software sincronizados; evitar introducir funciones no soportadas.

## Fases posteriores
Panel completo, osciladores, mezcla, filtro, ADSR gráficas, LFO, modulación, Atrophy y partes Upper/Lower si están disponibles y controlables por MIDI. Biblioteca local (IndexedDB o equivalente), importación/exportación, A/B, undo/redo, randomización por sección, morphing de parámetros compatibles. Diferenciar claramente edición de sonido, biblioteca local y escritura en hardware. No prometer integración AU/VST3: la entrega solicitada es web.

## Punto de partida
index.html contiene MIDI Lab v0.1, un prototipo de 24 controles con codificación/decodificación NRPN y simulación de cutoff. No está validado con el hardware. No tiene sincronización SysEx, y su mapa de parámetros y gestión de mensajes deben revisarse. No tratarlo como especificación oficial.

## Pruebas y forma de trabajar
- Antes de alterar el prototipo, conservarlo en el historial git o como referencia.
- Añadir pruebas de mensajes MIDI entrantes/salientes, límites, canal, mensajes incompletos/intercalados, CC/RPN, ausencia de retransmisión, conexión/desconexión, estado desconocido y SysEx cuando se implemente. Probar interfaz y modo simulado sin hardware. Verificar que la página carga desde un subdirectorio de GitHub Pages.
- Ejecutar pruebas en el entorno disponible; corregir errores y repetir. No declarar pruebas físicas superadas si no se han realizado.
- Trabajar de forma autónoma y por etapas verificables; no pedir al usuario que compile ni ejecute comandos si puede hacerlo Codex. No pedir decisiones menores. Documentar avances, pendientes, comandos de prueba, decisiones y limitaciones en README.md.
- Pedir al usuario una prueba física corta solo cuando sea imprescindible. Primero, conectar el sintetizador y comprobar un parámetro (cutoff) en ambos sentidos, recogiendo mensajes RX/TX si falla. Después ampliar cobertura. No enviar mensajes destructivos ni actualizar firmware.
- Entrega de cada etapa: código, pruebas y resultados reales, instrucciones breves de uso, limitaciones y PR/commit cuando esté permitido.
