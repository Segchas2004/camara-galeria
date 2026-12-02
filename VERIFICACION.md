# Verificación de la entrega

Fecha: 1 de diciembre de 2026 (Lima).

## Archivo entregado

- Aplicación: Cámara y Galería 1.0.0.
- Paquete Android: `com.chaka2026.camaragaleria`.
- Expo SDK 58; Android 7.0 o superior (minSdk 24).
- APK de distribución interna, firmado; no necesita Expo Go ni un servidor de desarrollo para abrir.
- Compilación final: `58f64b56-1e28-4009-b60a-00e499716dec`.
- SHA-256 del APK: `163ed4e708f11cb2f3b69866c4fa7f07b0d5eb880329b18957a8bc9dfae685d2`.

## Comprobaciones realizadas

- TypeScript sin errores.
- Dependencias compatibles según `expo install --check`.
- `expo-doctor`: 20 de 20 comprobaciones correctas.
- Empaquetado Android de producción correcto.
- Compilación EAS final completada e instalación correcta en el emulador Pixel 10.
- Firma del APK final verificada con Android apksigner.
- QR decodificado: coincide con la URL de descarga del APK final.
- Cámara denegada: se muestra la pantalla de permiso sin botones de captura.
- Al autorizar cámara: visor y disparador habilitados.
- Cámara posterior y frontal: transición correcta en el APK final.
- Foto: abre revisión; descartar vuelve al visor sin añadir imágenes a la galería.
- Guardar foto: número de imágenes en Galería aumentó de 3 a 4.
- Permiso de escritura denegado en Expo Go: aviso y captura conservada en revisión.
- Micrófono denegado: aviso; no se inicia la grabación.
- Durante la grabación: lente y modo bloqueados, botón Detener disponible.
- Detención manual: revisión de video disponible.
- Detención automática: clip de 30 segundos comprobado en Expo Go.
- Descarte de video: retorno a cámara sin crear un recurso en Galería.
- Video en APK final: guardado en Galería como `video/mp4`, duración 25,472 segundos; verificación de pistas de imagen y audio en el archivo MP4.
- El APK declara cámara y micrófono; no solicita lectura de fotos/videos en Android moderno. La escritura de almacenamiento para Android antiguo está limitada a API 32.

Las comprobaciones se hicieron durante el desarrollo, en Expo Go, en una primera compilación independiente y en el APK final. La corrección del cambio de lente se volvió a comprobar en el APK final. Las pruebas de sensores son de emulador: no sustituyen una demostración con cámara y micrófono físicos.

## Observación para el primer uso

Al conceder el permiso de micrófono por primera vez, el emulador necesitó volver a pulsar Grabar; en una prueba apareció el aviso recuperable «No se pudo grabar». Tras cerrar el aviso y reintentar, la grabación, revisión y guardado funcionaron. Si ocurre en el teléfono, espera a que la cámara esté lista y vuelve a pulsar Grabar.

## Comprobación pendiente en un teléfono físico

Instalar el APK y comprobar sensores frontal/posterior, sonido audible del micrófono y reproducción del archivo guardado en la app de Galería del dispositivo. No se afirma que estas pruebas físicas se hayan realizado.
