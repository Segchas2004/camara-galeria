# Cámara y Galería

Práctica de Programación de Aplicaciones Móviles: uso de la cámara y galería.
Expo SDK 58, React Native y TypeScript. No requiere Firebase, servidor ni API key.

## Usar la app

1. Instala el APK en un Android con cámara y micrófono.
2. Abre **Cámara y Galería** y concede el permiso de cámara.
3. **Cambiar lente** alterna frontal/posterior si el teléfono dispone de ambas.
4. En **FOTO**, pulsa el disparador para tomar una foto y revisarla.
5. En **VIDEO**, concede el permiso de micrófono y pulsa el botón rojo. Si acabas de autorizarlo y aún no aparece REC, pulsa de nuevo para empezar. Pulsa otra vez para detener. Se detiene automáticamente a los 30 segundos.
6. Revisa la foto o reproduce el video con los controles del reproductor.
7. **Guardar en galería** crea una copia persistente. **Descartar** borra el archivo temporal.

La cámara y el reproductor no se muestran simultáneamente. El modo y la lente quedan bloqueados al grabar. Al regresar de revisión, se espera de nuevo a `onCameraReady`.

## Abrir el proyecto

Requisitos: Node.js 22.13+ o 24.3+, npm y un teléfono físico con Expo Go compatible con SDK 58 (o el APK propio). La captura de video web no forma parte de esta práctica.

```powershell
npm.cmd ci
npx.cmd expo start --go
```

Escanea el QR desde Expo Go. Para repetir la compilación independiente:

Para demostrar el guardado utiliza preferentemente el APK propio: en la prueba de este proyecto, Expo Go devolvió una denegación de escritura, mientras que la app independiente guardó correctamente sin pedir lectura de la biblioteca.

```powershell
npx.cmd eas-cli login --browser
npx.cmd eas-cli build --platform android --profile preview
```

El perfil `preview` de `eas.json` genera un APK instalable. Al modificar los plugins o permisos nativos debes reconstruir el APK.

## Archivos para explicar al docente

| Archivo | Qué contiene |
| --- | --- |
| `App.tsx` | Permisos, `useRef`, `useState`, vista de cámara, captura, guardado y descarte. |
| `components/VistaVideo.tsx` | Reproductor de video separado; conserva el orden de los hooks. |
| `app.json` | Permisos nativos y configuración de Expo 58. |
| `eas.json` | Perfil de compilación Android en formato APK. |
| `package.json` | Versiones y módulos de la práctica. |

### Flujo de captura

`CameraView` → `takePictureAsync` / `recordAsync` → URI en caché → revisión → `MediaLibrary.Asset.create(uri)` → Galería.

La ruta alternativa es revisión → `new File(uri).delete()` → cámara. Descartar nunca crea una entrada en Galería. Si falla el guardado, se conserva la captura para volver a intentar; si falla el borrado, tampoco se afirma que el descarte terminó.

## Preguntas de cierre

1. **Abrir cámara y guardar en galería son permisos distintos.** La cámara permite utilizar el sensor; el permiso de escritura permite añadir el resultado a Fotos/Galería. La app no solicita leer toda la biblioteca. En Android moderno, guardar un archivo propio puede no mostrar un diálogo de almacenamiento.
2. **`cameraRef` es una referencia y `facing` es un estado.** La referencia apunta a la instancia nativa para ejecutar `takePictureAsync`, `recordAsync` y `stopRecording` sin provocar un render. El estado `facing` actualiza la propiedad declarativa `front/back` y cambia lo que React muestra.
3. **La captura pasa a galería al completarse `MediaLibrary.Asset.create(captura.uri)`.** Antes, su URI corresponde a un archivo temporal de caché, incluso si ya puede verse o reproducirse.
4. **`recordAsync` espera el final de la grabación.** La promesa entrega la URI cuando el video está terminado. `stopRecording` solo ordena finalizar; la URI llega como resultado de la promesa original. También finaliza por `maxDuration: 30`.
5. **Si se niega el micrófono, no se inicia video con audio.** Se explica el motivo y se permite reintentar o abrir Ajustes cuando ya no es posible volver a pedir permiso. El modo foto sigue disponible.

## Pruebas que deben demostrarse en un teléfono

| Acción | Resultado esperado |
| --- | --- |
| Negar cámara y conceder después | Sin captura antes de la autorización; visor después de concederla. |
| Cambiar lente | Alterna posterior/frontal donde exista el sensor. |
| Tomar foto sin guardar | Revisión disponible; foto ausente en Galería. |
| Guardar foto | Aparece en Fotos/Galería y vuelve al visor. |
| Descartar foto | Archivo temporal eliminado; no aparece en Galería. |
| Negar micrófono | Video no comienza; foto sigue disponible. |
| Video de 3 a 5 segundos | Detiene, reproduce con sonido y permite guardar en Galería. |
| Video de 30 segundos | Termina automáticamente y abre revisión. |
| Descartar video | Se elimina el temporal sin crear un recurso en Galería. |
| Negar permiso de guardar, si el SO lo solicita | Captura conservada, con mensaje para reintentar. |
| Volver de revisión | Captura deshabilitada hasta que la nueva cámara esté lista. |
| Pulsar rápidamente guardar/capturar | Una sola operación en curso. |

El emulador no sustituye la comprobación de sensores y audio reales. No se deben presentar pruebas de teléfono como realizadas si no se han ejecutado.

## Verificación del proyecto

```powershell
npm.cmd run typecheck
npx.cmd expo install --check
npx.cmd expo-doctor
npx.cmd expo export --platform android
```

## Referencias de la práctica

- https://docs.expo.dev/versions/v58.0.0/sdk/camera/
- https://docs.expo.dev/versions/v58.0.0/sdk/media-library/
- https://docs.expo.dev/versions/v58.0.0/sdk/video/
- https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/
