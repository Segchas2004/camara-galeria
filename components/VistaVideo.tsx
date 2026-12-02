import { StyleSheet } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';

// Reproductor separado para revisar el video capturado.
export function VistaVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} nativeControls contentFit="contain" style={styles.video} />;
}

const styles = StyleSheet.create({ video: { flex: 1, width: '100%' } });
