import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Building2, ClipboardList, Home, RefreshCw } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const items = [
  { route: '/(tabs)', path: '/', label: 'Home', Icon: Home },
  { route: '/(tabs)/stockouts', path: '/stockouts', label: 'Stockouts', Icon: ClipboardList },
  { route: '/(tabs)/updates', path: '/updates', label: 'Field updates', Icon: RefreshCw },
  { route: '/(tabs)/facility', path: '/facility', label: 'Facility', Icon: Building2 },
] as const;

function WorkerTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, typeScale } = useTheme();
  const insets = useSafeAreaInsets();
  // Expo Router omits route groups such as "(tabs)" from the public pathname.
  const currentPath = pathname.replace('/(tabs)', '') || '/';

  return (
    <View style={[styles.dockWrap, { backgroundColor: theme.colors.background, paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={[styles.bar, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, shadowColor: theme.mode === 'highContrast' ? 'transparent' : '#102A43' }]}>
        {items.map(({ route, path: itemPath, label, Icon }) => {
          const active = currentPath === itemPath || (itemPath !== '/' && currentPath.startsWith(itemPath + '/'));
          return (
            <Pressable
              key={route}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => router.replace(route as never)}
              style={({ pressed }) => [styles.item, { opacity: pressed ? 0.72 : 1 }]}
              hitSlop={4}
            >
              <View style={[styles.iconWrap, { backgroundColor: active ? theme.colors.infoSurface : 'transparent' }]}>
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} color={active ? theme.colors.primary : theme.colors.textMuted} />
              </View>
              <Text numberOfLines={1} style={[styles.label, { color: active ? theme.colors.primary : theme.colors.textMuted, fontSize: 10 * typeScale, fontWeight: active ? '800' : '600' }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function WorkerTabsLayout() {
  const { theme } = useTheme();
  return (
    <Tabs
      tabBar={() => <WorkerTabBar />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.background },
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="stockouts" options={{ title: 'Stockouts' }} />
      <Tabs.Screen name="updates" options={{ title: 'Field updates' }} />
      <Tabs.Screen name="facility" options={{ title: 'Facility' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dockWrap: { paddingHorizontal: 14, paddingTop: 8 },
  bar: {
    flexDirection: 'row', borderWidth: 1, borderRadius: 24, paddingHorizontal: 5, paddingVertical: 7,
    shadowOpacity: 0.09, shadowRadius: 18, shadowOffset: { width: 0, height: 7 }, elevation: 5,
  },
  item: { flex: 1, minHeight: 55, alignItems: 'center', justifyContent: 'center', gap: 3 },
  iconWrap: { width: 50, height: 30, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
});
