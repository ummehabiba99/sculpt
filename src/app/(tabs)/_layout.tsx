import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { useI18n, type StringKey } from '@/i18n';
import { useStepSensor } from '@/state/steps';

const TABS: { name: string; label: StringKey; icon: IconName }[] = [
  { name: 'index', label: 'tab_today', icon: 'today' },
  { name: 'plan', label: 'tab_plan', icon: 'calendar' },
  { name: 'progress', label: 'tab_progress', icon: 'stats-chart' },
  { name: 'nutrition', label: 'tab_nutrition', icon: 'restaurant' },
  { name: 'profile', label: 'tab_profile', icon: 'person' },
];

export default function TabsLayout() {
  const c = useColors();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  useStepSensor();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.dim,
        // Explicit height: Devanagari labels are taller than the default bar allows.
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.border,
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', lineHeight: 16 },
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.label),
            tabBarIcon: ({ color }) => <Ionicons name={tab.icon} size={22} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
