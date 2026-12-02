# Cámara y Galería

Aplicación de la práctica de Programación de Aplicaciones Móviles, con React Native, TypeScript y Expo SDK 58. Se tomó como guía el documento «Uso de la Cámara y Galería» del curso.

Permite tomar fotos, grabar videos con sonido y elegir si se guardan en la galería o se descartan. No necesita Firebase ni un servidor.

## Funciones de la práctica

- Mostrar la cámara y cambiar entre frontal y posterior.
- Tomar una foto y revisarla antes de guardarla.
- Grabar videos con audio de hasta 30 segundos.
- Detener y reproducir el video capturado.
- Guardar fotos y videos en la galería.
- Borrar los archivos temporales al descartar.
- Gestionar los permisos de cámara, micrófono y escritura.

## Ejecutar el proyecto

Se necesita Node.js 22.13+ o 24.3+ y Expo Go compatible con SDK 58.

```powershell
npm.cmd ci
npx.cmd expo start --go
```

Después, escanear el QR con Expo Go. Para comprobar la cámara y el micrófono reales se debe usar un teléfono físico.

Para probar el guardado es mejor usar el APK: en el emulador, Expo Go devolvió un permiso de escritura denegado, mientras que la aplicación instalada guardó correctamente.

## Generar el APK

```powershell
npx.cmd eas-cli login --browser
npx.cmd eas-cli build --platform android --profile preview
```

El perfil `preview` está en `eas.json` y genera un APK para Android. Si se cambian los permisos o plugins de `app.json`, hay que volver a compilar.

## Archivos principales

- `App.tsx`: cámara, permisos, fotos, grabación, guardado y descarte.
- `components/VistaVideo.tsx`: reproductor para revisar el video.
- `app.json`: configuración y permisos nativos.
- `package.json`: dependencias y comandos del proyecto.
- `VERIFICACION.md`: pruebas realizadas y observaciones.

## Cómo funciona

La cámara guarda primero la captura en un archivo temporal. Su URI se usa para mostrar la foto o reproducir el video en la pantalla de revisión.

Al pulsar **Guardar en galería**, se ejecuta `MediaLibrary.Asset.create(captura.uri)`. Al pulsar **Descartar**, se borra el temporal con `File.delete()`. Si alguna operación falla, la captura queda disponible para volver a intentarlo.

Mientras se graba, los botones para cambiar de lente o modo quedan deshabilitados. Al volver de la revisión, se espera a `onCameraReady` antes de permitir otra captura.

## Preguntas de cierre

1. **¿Qué diferencia hay entre el permiso de cámara y el de galería?** El primero permite usar el sensor. El de escritura permite guardar el archivo en la galería. En Android moderno, guardar una captura propia puede no mostrar un diálogo adicional.
2. **¿Por qué `cameraRef` es una referencia y `facing` es un estado?** La referencia permite llamar a los métodos de la cámara. El estado cambia la lente que se muestra y hace que React actualice la pantalla.
3. **¿Cuándo pasa una captura de caché a galería?** Cuando termina correctamente `MediaLibrary.Asset.create(captura.uri)`. Antes de eso, solo existe como archivo temporal.
4. **¿Por qué hay que esperar a `recordAsync`?** La promesa devuelve la URI cuando termina la grabación. `stopRecording()` da la orden de detenerla, pero no devuelve el archivo.
5. **¿Qué ocurre si se niega el micrófono?** No se inicia el video con sonido. Se muestra un aviso y se puede volver a intentar. Las fotos no necesitan ese permiso.

## Detalles adicionales

Se personalizó el diseño y se añadió un contador durante la grabación. También hay acceso a Ajustes para revisar los permisos y un aviso al pulsar Atrás con una captura pendiente.

## Comprobar el proyecto

```powershell
npm.cmd run typecheck
npx.cmd expo install --check
npx.cmd expo-doctor
```

Las pruebas realizadas están en `VERIFICACION.md`. Queda pendiente comprobar la cámara y el sonido en un teléfono físico.

## Documentación

- [Cámara](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)
- [Galería](https://docs.expo.dev/versions/v58.0.0/sdk/media-library/)
- [Video](https://docs.expo.dev/versions/v58.0.0/sdk/video/)
- [Archivos](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/)
