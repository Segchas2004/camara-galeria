import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, AppState, BackHandler, Image, Linking,
  Pressable, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import {
  CameraView, useCameraPermissions, useMicrophonePermissions,
  type CameraMode, type CameraType,
} from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { File } from 'expo-file-system';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { VistaVideo } from './components/VistaVideo';

type Captura = { uri: string; tipo: 'foto' | 'video' };

function Boton({ title, onPress, disabled = false, secondary = false }: {
  title: string; onPress: () => void; disabled?: boolean; secondary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, secondary && s.secondary, disabled && s.disabled, pressed && s.pressed]}>
    <Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text>
  </Pressable>;
}

function CamaraApp() {
  // ref accede a la instancia nativa; los estados actualizan la interfaz.
  const cameraRef = useRef<CameraView | null>(null);
  const actionLock = useRef(false);
  const recordingRef = useRef(false);
  const [permisoCamara, pedirCamara, consultarCamara] = useCameraPermissions();
  const [permisoMicrofono, pedirMicrofono] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [modo, setModo] = useState<CameraMode>('picture');
  const [ready, setReady] = useState(false);
  const [captura, setCaptura] = useState<Captura | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [grabando, setGrabando] = useState(false);
  const [deteniendo, setDeteniendo] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [activa, setActiva] = useState(AppState.currentState === 'active');
  const [errorCamara, setErrorCamara] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        if (recordingRef.current) cameraRef.current?.stopRecording();
        setReady(false);
      }
      setActiva(state === 'active');
      if (state === 'active') void consultarCamara();
    });
    return () => sub.remove();
  }, [consultarCamara]);

  useEffect(() => {
    if (!grabando) return;
    const inicio = Date.now();
    const timer = setInterval(() => setSegundos(Math.min(30, Math.floor((Date.now() - inicio) / 1000))), 200);
    return () => clearInterval(timer);
  }, [grabando]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (grabando) { detenerVideo(); return true; }
      if (ocupado) return true;
      if (!captura) return false;
      Alert.alert('Captura pendiente', 'Guarda o descarta la captura antes de salir.', [
        { text: 'Seguir revisando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => void descartarCaptura() },
      ]);
      return true;
    });
    return () => sub.remove();
  }, [grabando, ocupado, captura]);

  function bloquear() {
    if (actionLock.current) return false;
    actionLock.current = true;
    setOcupado(true);
    return true;
  }
  function desbloquear() { actionLock.current = false; setOcupado(false); }

  async function solicitarCamara() {
    if (!bloquear()) return;
    try {
      if (permisoCamara?.canAskAgain === false) await Linking.openSettings();
      else await pedirCamara();
    } catch { Alert.alert('Permiso de cámara', 'No se pudo abrir la solicitud. Revisa los permisos en Ajustes.'); }
    finally { desbloquear(); }
  }

  function cambiarLente() {
    if (recordingRef.current || actionLock.current) return;
    setReady(false); setErrorCamara(null); setAviso('');
    setFacing(actual => actual === 'back' ? 'front' : 'back');
  }
  function cambiarModo(nuevo: CameraMode) {
    if (recordingRef.current || actionLock.current || nuevo === modo) return;
    setReady(false); setErrorCamara(null); setAviso(''); setModo(nuevo);
  }

  async function tomarFoto() {
    if (!cameraRef.current || !ready || recordingRef.current || !bloquear()) return;
    setAviso('');
    try {
      // La promesa devuelve una URI temporal: todavía no hay entrada en Galería.
      const foto = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (!foto?.uri) throw new Error('Captura sin URI');
      setReady(false); setCaptura({ uri: foto.uri, tipo: 'foto' });
    } catch { Alert.alert('No se pudo tomar la foto', 'Espera a que la cámara esté lista y vuelve a intentarlo.'); }
    finally { desbloquear(); }
  }

  async function iniciarVideo() {
    if (!cameraRef.current || !ready || recordingRef.current || !bloquear()) return;
    setAviso('');
    try {
      let permiso = permisoMicrofono;
      if (!permiso?.granted) permiso = await pedirMicrofono();
      if (!permiso.granted) {
        Alert.alert('Permiso de micrófono', 'El video con sonido requiere acceso al micrófono.',
          permiso.canAskAgain ? [{ text: 'Entendido' }] : [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Abrir Ajustes', onPress: () => void Linking.openSettings() },
          ]);
        return;
      }
      if (!cameraRef.current || AppState.currentState !== 'active') return;
      recordingRef.current = true; setSegundos(0); setGrabando(true); setDeteniendo(false);
      // recordAsync se resuelve cuando stopRecording o maxDuration detiene el video.
      const video = await cameraRef.current.recordAsync({ maxDuration: 30 });
      if (!video?.uri) throw new Error('Video sin URI');
      setReady(false); setCaptura({ uri: video.uri, tipo: 'video' });
    } catch { Alert.alert('No se pudo grabar', 'Revisa la cámara y el micrófono e intenta grabar de nuevo.'); }
    finally {
      recordingRef.current = false; setGrabando(false); setDeteniendo(false); desbloquear();
    }
  }

  function detenerVideo() {
    if (!recordingRef.current) return;
    try { cameraRef.current?.stopRecording(); setDeteniendo(true); }
    catch { setDeteniendo(false); Alert.alert('Video', 'No se pudo detener. La grabación termina a los 30 segundos.'); }
  }

  async function guardarCaptura() {
    if (!captura || !bloquear()) return;
    try {
      // Solo escritura: no se solicita acceso de lectura a toda la biblioteca.
      const permiso = await MediaLibrary.requestPermissionsAsync(true, []);
      if (!permiso.granted) {
        Alert.alert('Autoriza guardar en la galería', 'Tu captura sigue disponible para revisar o descartar.',
          permiso.canAskAgain ? [{ text: 'Entendido' }] : [
            { text: 'Continuar revisando', style: 'cancel' },
            { text: 'Abrir Ajustes', onPress: () => void Linking.openSettings() },
          ]);
        return;
      }
      // Este es el momento en que la captura pasa de caché a recurso persistente.
      await MediaLibrary.Asset.create(captura.uri);
      // Si la limpieza falla, la copia de Galería ya está guardada correctamente.
      try { const file = new File(captura.uri); if (file.exists) file.delete(); } catch { /* La caché la gestiona el SO. */ }
      setReady(false); setCaptura(null); setAviso('Guardado. Busca tu captura en Fotos o Galería.');
    } catch { Alert.alert('No se pudo guardar', 'La captura se mantiene. Puedes intentarlo otra vez o descartarla.'); }
    finally { desbloquear(); }
  }

  async function descartarCaptura() {
    if (!captura || !bloquear()) return;
    try {
      const archivo = new File(captura.uri);
      if (archivo.exists) archivo.delete();
      // Si delete falla no se sale de revisión ni se afirma que el archivo se borró.
      setReady(false); setCaptura(null); setAviso('Captura descartada. No se guardó en la galería.');
    } catch { Alert.alert('No se pudo descartar', 'La captura se mantiene. Vuelve a intentarlo.'); }
    finally { desbloquear(); }
  }

  const header = <View style={s.header}>
    <View><Text style={s.eyebrow}>PRÁCTICA DE LABORATORIO</Text><Text style={s.title}>Cámara y Galería</Text></View>
    <View style={s.logo}><View style={s.logoLens} /></View>
  </View>;

  if (!permisoCamara) return <SafeAreaView style={s.screen}>{header}
    <View style={s.center}><ActivityIndicator color="#64e6c5" /><Text style={s.body}>Consultando permiso de cámara…</Text></View>
  </SafeAreaView>;

  if (!permisoCamara.granted) return <SafeAreaView style={s.screen}>{header}
    <View style={s.center}><View style={s.permissionArt}><View style={s.largeLens} /></View>
      <Text style={s.hero}>Tu próxima captura{ '\n' }empieza aquí.</Text>
      <Text style={s.body}>Permite usar la cámara para tomar fotos y videos. Tú decides qué guardar en tu galería.</Text>
      <Boton title={permisoCamara.canAskAgain ? 'Permitir cámara' : 'Abrir Ajustes'} onPress={() => void solicitarCamara()} disabled={ocupado} />
      <Text style={s.footnote}>El micrófono se solicita al grabar video.</Text>
    </View>
  </SafeAreaView>;

  // Revisión y cámara son salidas excluyentes: nunca hay dos CameraView activas.
  if (captura) return <SafeAreaView style={s.screen}>{header}
    <View style={s.reviewHeading}><Text style={s.subtitle}>{captura.tipo === 'foto' ? 'Revisar foto' : 'Revisar video'}</Text>
      <Text style={s.pending}>SIN GUARDAR</Text></View>
    <View style={s.preview}>{captura.tipo === 'foto'
      ? <Image source={{ uri: captura.uri }} resizeMode="contain" style={s.media} accessibilityLabel="Foto capturada" />
      : <VistaVideo key={captura.uri} uri={captura.uri} />}</View>
    <View style={s.reviewActions}><Text style={s.body}>¿Te quedas con esta captura?</Text>
      <Boton title={ocupado ? 'Procesando…' : 'Guardar en galería'} onPress={() => void guardarCaptura()} disabled={ocupado} />
      <Boton title="Descartar" onPress={() => void descartarCaptura()} disabled={ocupado} secondary />
      <Text style={s.footnote}>Solo se guarda en tu galería si tú lo eliges.</Text>
    </View>
  </SafeAreaView>;

  return <SafeAreaView style={s.screen}>{header}
    <View style={s.viewfinder}>
      {(activa || grabando) && !errorCamara && <CameraView key={intento} ref={cameraRef} style={StyleSheet.absoluteFill}
        facing={facing} mode={modo} videoQuality="720p" mirror={facing === 'front'}
        onCameraReady={() => setReady(true)}
        onMountError={() => { setReady(false); setErrorCamara('No se pudo iniciar esta cámara. Prueba la otra lente o vuelve a intentarlo.'); }} />}
      <View pointerEvents="none" style={s.viewTop}><View style={s.pill}><View style={[s.dot, grabando && s.red]} />
        <Text style={s.pillText}>{grabando ? `REC  00:${String(segundos).padStart(2, '0')} / 00:30` : ready ? 'Cámara lista' : 'Iniciando cámara…'}</Text></View>
        <Text style={s.lens}>{facing === 'back' ? 'POSTERIOR' : 'FRONTAL'}</Text></View>
      {errorCamara && <View style={s.error}><Text style={s.body}>{errorCamara}</Text>
        <Boton title="Reintentar" onPress={() => { setReady(false); setErrorCamara(null); setIntento(x => x + 1); }} />
      </View>}
      <View pointerEvents="none" style={s.viewBottom}><Text style={s.viewCaption}>{modo === 'picture' ? 'Encuadra tu momento' : 'Video con sonido · hasta 30 s'}</Text></View>
    </View>
    <View style={s.controls}>
      <View style={s.modeRow}>{(['picture', 'video'] as const).map(mode => <Pressable key={mode}
        accessibilityRole="button" accessibilityState={{ selected: modo === mode, disabled: ocupado || grabando }}
        onPress={() => cambiarModo(mode)} disabled={ocupado || grabando} style={[s.mode, modo === mode && s.modeSelected]}>
        <Text style={[s.modeText, modo === mode && s.modeTextSelected]}>{mode === 'picture' ? 'FOTO' : 'VIDEO'}</Text>
      </Pressable>)}</View>
      <View style={s.captureRow}>
        <View style={s.sideSlot}><Text style={s.limit}>{modo === 'picture' ? 'FOTO' : '30 s'}</Text><Text style={s.small}>{modo === 'picture' ? 'Revisar antes' : 'Máximo'}</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel={grabando ? 'Detener video' : modo === 'picture' ? 'Tomar foto' : 'Grabar video'}
          accessibilityState={{ disabled: grabando ? deteniendo : !ready || ocupado }}
          disabled={grabando ? deteniendo : !ready || ocupado}
          onPress={grabando ? detenerVideo : modo === 'picture' ? () => void tomarFoto() : () => void iniciarVideo()}
          style={({ pressed }) => [s.shutter, !ready && !grabando && s.disabled, pressed && s.pressed]}>
          {ocupado && !grabando ? <ActivityIndicator color="#64e6c5" /> : <View style={[s.shutterInner, modo === 'video' && s.videoShutter, grabando && s.stop]} />}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Cambiar frontal/posterior" disabled={ocupado || grabando}
          onPress={cambiarLente} style={[s.sideSlot, (ocupado || grabando) && s.disabled]}>
          <Text style={s.flip}>↻</Text><Text style={s.small}>Cambiar lente</Text>
        </Pressable>
      </View>
      <Text accessibilityLiveRegion="polite" style={s.captureLabel}>{deteniendo ? 'Finalizando video…' : grabando ? 'Toca para detener' : modo === 'picture' ? 'Tomar foto' : 'Grabar video'}</Text>
      <Text accessibilityLiveRegion="polite" style={aviso ? s.notice : s.footnote}>{aviso || 'Captura, revisa y decide qué guardar.'}</Text>
    </View>
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><StatusBar barStyle="light-content" /><CamaraApp /></SafeAreaProvider>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0a121c' },
  header: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: '#8a9aab', fontSize: 10, fontWeight: '700', letterSpacing: 2, marginBottom: 5 },
  title: { color: '#f3f7fb', fontSize: 25, fontWeight: '700', letterSpacing: -0.7 },
  logo: { width: 36, height: 29, borderWidth: 2, borderColor: '#64e6c5', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  logoLens: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#64e6c5' },
  center: { flex: 1, justifyContent: 'center', padding: 28, gap: 22 },
  permissionArt: { alignSelf: 'center', width: 108, height: 84, borderRadius: 22, borderWidth: 3, borderColor: '#64e6c5', justifyContent: 'center', alignItems: 'center', marginBottom: 16, backgroundColor: '#102b2c' },
  largeLens: { width: 42, height: 42, borderRadius: 21, borderWidth: 4, borderColor: '#64e6c5' },
  hero: { color: '#f3f7fb', fontSize: 32, fontWeight: '700', textAlign: 'center', letterSpacing: -1 },
  body: { color: '#c0cbd6', fontSize: 15, lineHeight: 23, textAlign: 'center' },
  footnote: { color: '#8293a6', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  button: { minHeight: 52, backgroundColor: '#64e6c5', borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  buttonText: { color: '#09201b', fontSize: 16, fontWeight: '700' },
  secondary: { backgroundColor: '#192633', borderWidth: 1, borderColor: '#304153' },
  secondaryText: { color: '#f0f4f8' },
  disabled: { opacity: 0.35 }, pressed: { opacity: 0.7 },
  viewfinder: { flex: 1, marginHorizontal: 14, backgroundColor: '#111f2c', borderRadius: 26, overflow: 'hidden', minHeight: 140 },
  viewTop: { position: 'absolute', top: 16, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  pill: { backgroundColor: '#071018cc', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#64e6c5' }, red: { backgroundColor: '#ff6576' },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '600' }, lens: { color: '#fff', fontSize: 9, letterSpacing: 1, fontWeight: '700', backgroundColor: '#07101899', padding: 8, borderRadius: 12 },
  viewBottom: { position: 'absolute', bottom: 16, left: 0, right: 0, alignItems: 'center' },
  viewCaption: { color: '#fff', fontSize: 12, backgroundColor: '#07101899', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14 },
  error: { flex: 1, justifyContent: 'center', gap: 20, padding: 25 },
  controls: { paddingTop: 18, paddingBottom: 12, paddingHorizontal: 22, gap: 10 },
  modeRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  mode: { borderRadius: 18, minWidth: 85, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
  modeSelected: { backgroundColor: '#19352f' },
  modeText: { color: '#879aab', fontSize: 12, fontWeight: '700', letterSpacing: 1.5 }, modeTextSelected: { color: '#64e6c5' },
  captureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingTop: 4 },
  sideSlot: { minWidth: 85, minHeight: 65, alignItems: 'center', justifyContent: 'center', gap: 3 },
  limit: { color: '#c4d1dd', fontSize: 18, fontWeight: '700' }, small: { color: '#8a9aab', fontSize: 10 },
  flip: { color: '#e2eaf2', fontSize: 35, lineHeight: 39 },
  shutter: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: '#e1f6f0', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#e1f6f0' },
  videoShutter: { backgroundColor: '#ff6576' }, stop: { width: 31, height: 31, borderRadius: 7 },
  captureLabel: { color: '#e1e9f1', textAlign: 'center', fontSize: 13, fontWeight: '600' },
  notice: { color: '#64e6c5', textAlign: 'center', fontSize: 12, lineHeight: 18 },
  reviewHeading: { paddingHorizontal: 22, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subtitle: { color: '#e4edf5', fontSize: 18, fontWeight: '600' },
  pending: { fontSize: 9, color: '#f4cb8f', letterSpacing: 1, backgroundColor: '#362c1c', padding: 8, borderRadius: 12, overflow: 'hidden' },
  preview: { flex: 1, backgroundColor: '#03080d', marginHorizontal: 14, borderRadius: 24, overflow: 'hidden', minHeight: 120 },
  media: { width: '100%', height: '100%' },
  reviewActions: { paddingHorizontal: 22, paddingVertical: 18, gap: 12 },
});
