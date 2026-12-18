// Root of the app: settings, theme and the bottom tab bar. Design: features/settings/02_design.md
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TAB_ICONS } from '@/components/ComingSoon';
import { EmptyState } from '@/components/EmptyState';
import { getFlag, setFlag } from '@/db/settingsRepo';
import { useTabBarHidden } from '@/lib/fullScreen';
import { OPEN_SETTINGS_FLAG, SettingsProvider, useSettings } from '@/settings/SettingsProvider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Gestures (dragging routine exercises) need this at the root of the app.
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SettingsProvider renderError={(retry) => <LoadError retry={retry} />}>
          <AppTabs />
        </SettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/** Shown when the settings can't be read (it runs with the default settings). */
function LoadError({ retry }: { retry: () => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
      <EmptyState
        title={t('errors.loadSettings')}
        action={{ label: t('common.tryAgain'), onPress: retry }}
      />
    </View>
  );
}

type IconName = (typeof TAB_ICONS)[keyof typeof TAB_ICONS];

function tabIcon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    // The tab bar always passes our palette's hex strings.
    return <MaterialCommunityIcons name={name} color={color as string} size={size} />;
  };
}

function AppTabs() {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const router = useRouter();
  const tabBarHidden = useTabBarHidden(); // the Workout screen is full screen

  // Keep the window background in the theme color, so nothing flashes white between screens.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  // After a language restart, open on Settings so the user sees the change.
  useEffect(() => {
    getFlag(OPEN_SETTINGS_FLAG)
      .then((flag) => {
        if (!flag) return;
        setFlag(OPEN_SETTINGS_FLAG, null).catch(() => {});
        router.navigate('/settings');
      })
      .catch(() => {});
  }, [router]);

  return (
    <>
      <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: tabBarHidden
            ? { display: 'none' }
            : { backgroundColor: colors.background, borderTopColor: colors.border },
          sceneStyle: { backgroundColor: colors.background },
        }}>
        <Tabs.Screen
          name="(workout)"
          options={{ title: t('tabs.workout'), tabBarIcon: tabIcon(TAB_ICONS.workout) }}
        />
        <Tabs.Screen
          name="history"
          options={{ title: t('tabs.history'), tabBarIcon: tabIcon(TAB_ICONS.history) }}
        />
        <Tabs.Screen
          name="progress"
          options={{ title: t('tabs.progress'), tabBarIcon: tabIcon(TAB_ICONS.progress) }}
        />
        <Tabs.Screen
          name="body"
          options={{ title: t('tabs.body'), tabBarIcon: tabIcon(TAB_ICONS.body) }}
        />
        <Tabs.Screen
          name="settings"
          options={{ title: t('tabs.settings'), tabBarIcon: tabIcon(TAB_ICONS.settings) }}
        />
      </Tabs>
    </>
  );
}
