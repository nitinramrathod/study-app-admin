import '../global.css';
import '../i18n';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashIntro } from '../components/SplashIntro';
import { useAppStore } from '../store/useAppStore';
import {
  setBackgroundMusicAppActive,
  setBackgroundMusicEnabledState,
} from '../utils/backgroundMusic';

export default function RootLayout() {
  const router = useRouter();
  const isReady = useAppStore((s) => s.isReady);
  const backgroundMusicEnabled = useAppStore((s) => s.backgroundMusicEnabled);
  const initialize = useAppStore((s) => s.initialize);
  const syncAllNow = useAppStore((s) => s.syncAllNow);
  const [splashDone, setSplashDone] = useState(false);
  const [pendingNotif, setPendingNotif] = useState<{
    route: string;
    subject: 'MATH' | 'ENGLISH';
  } | null>(null);
  const handledNotificationIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Sync background music enabled preference once SQLite settings load
  useEffect(() => {
    if (!isReady) return;
    setBackgroundMusicEnabledState(backgroundMusicEnabled);
  }, [backgroundMusicEnabled, isReady]);

  // Auto-sync and pause/resume background music on foreground/background transitions
  useEffect(() => {
    setBackgroundMusicAppActive(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (nextState) => {
      setBackgroundMusicAppActive(nextState === 'active');
      if (nextState === 'active' && useAppStore.getState().isReady) {
        void syncAllNow();
      }
    });
    return () => {
      sub.remove();
      setBackgroundMusicAppActive(false);
    };
  }, [syncAllNow]);

  // Capture notification taps both when app is running and on cold start (app killed)
  useEffect(() => {
    const queueRouteFromResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const notifId = response.notification.request.identifier;
      if (handledNotificationIds.current.has(notifId)) return;
      const data = response.notification.request.content.data as
        | { route?: unknown; subject?: unknown }
        | undefined;
      const route = typeof data?.route === 'string' && data.route.length > 0 ? data.route : '/';
      const subject: 'MATH' | 'ENGLISH' =
        data?.subject === 'ENGLISH' || route.toLowerCase().includes('english')
          ? 'ENGLISH'
          : 'MATH';
      handledNotificationIds.current.add(notifId);
      setPendingNotif({ route: '/', subject });
    };

    Notifications.getLastNotificationResponseAsync()
      .then(queueRouteFromResponse)
      .catch(() => {});

    const sub = Notifications.addNotificationResponseReceivedListener(queueRouteFromResponse);
    return () => sub.remove();
  }, []);

  // Land on Home screen with the notification's specific tab selected once ready
  useEffect(() => {
    if (!isReady || !splashDone || !pendingNotif) return;
    const { subject } = pendingNotif;
    setPendingNotif(null);
    useAppStore.getState().setActiveSubject(subject);
    const timer = setTimeout(() => {
      router.replace('/' as never);
    }, 60);
    return () => clearTimeout(timer);
  }, [isReady, pendingNotif, router, splashDone]);

  if (!isReady || !splashDone) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SplashIntro onFinish={() => setSplashDone(true)} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#0f172a' },
          headerTintColor: '#f8fafc',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: '#020617' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="game/setup" options={{ title: 'Math Game Arena' }} />
        <Stack.Screen name="game/levels" options={{ title: 'Select Level (1–100)' }} />
        <Stack.Screen name="game/play" options={{ title: 'Math Arena', headerBackVisible: false }} />
        <Stack.Screen name="game/counting" options={{ title: 'Fruit Counting' }} />
        <Stack.Screen name="game/numbers" options={{ title: '1-2-3 Numbers Audio' }} />
        <Stack.Screen name="game/magic-tracing" options={{ title: 'Magic ABC & Number Tracing' }} />
        <Stack.Screen name="study/index" options={{ title: 'Study Room' }} />
        <Stack.Screen name="study/[slug]" options={{ title: 'Lesson' }} />
        <Stack.Screen name="english/lessons/index" options={{ title: 'English Grammar' }} />
        <Stack.Screen name="english/lessons/[slug]" options={{ title: 'English Lesson' }} />
        <Stack.Screen name="english/vocab" options={{ title: 'Daily Vocabulary' }} />
        <Stack.Screen name="english/revision" options={{ title: 'Vocabulary Revision' }} />
        <Stack.Screen name="english/abcd" options={{ title: 'ABCD Picture Phonics' }} />
        <Stack.Screen name="english/games/index" options={{ title: 'English Games' }} />
        <Stack.Screen name="english/games/play" options={{ title: 'English Arena', headerBackVisible: false }} />
        <Stack.Screen name="history" options={{ title: 'Progress & History' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
