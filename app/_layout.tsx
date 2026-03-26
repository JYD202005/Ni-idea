import { Stack } from 'expo-router';
import { Platform } from 'react-native';

if (Platform.OS === 'web') {
  require('../assets/styles.css');
}

let Head: any = null;
if (Platform.OS === 'web') {
  Head = require('expo-router/head').default;
}

export default function RootLayout() {
  return (
    <>
      {Platform.OS === 'web' && Head && (
        <Head>
          <link
            rel="stylesheet"
            href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
            integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
            crossOrigin=""
          />
        </Head>
      )}
      <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
        <Stack.Screen name="index" />
      </Stack>
    </>
  );
}
