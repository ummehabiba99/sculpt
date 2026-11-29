import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { useColors } from '@/constants/theme';
import { DATABASE_NAME, migrate } from '@/db/schema';
import { I18nProvider } from '@/i18n';
import { AppProvider, useApp } from '@/state/app';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme();
  const c = useColors();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.card, primary: c.primary } }}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
        <I18nProvider>
          <AppProvider>
            <RootStack />
          </AppProvider>
        </I18nProvider>
      </SQLiteProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

function RootStack() {
  const c = useColors();
  const { ready, user, profile } = useApp();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  const signedIn = user !== null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="auth" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !profile.onboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && profile.onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout" options={{ gestureEnabled: false }} />
        <Stack.Screen name="exercise/[id]" />
        <Stack.Screen name="exercises" />
        <Stack.Screen name="plan-setup" />
        <Stack.Screen name="body" />
        <Stack.Screen name="activity" />
        <Stack.Screen name="goals" />
        <Stack.Screen name="reminders" />
      </Stack.Protected>
    </Stack>
  );
}
