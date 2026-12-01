import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useNetworkState } from 'expo-network';
import { useTheme } from '@/theme/ThemeProvider';

export function ConnectivityBanner() {
  const network = useNetworkState();
  const { theme, typeScale } = useTheme();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  if (!offline) return null;

  return (
    <View accessibilityLiveRegion="polite" style={[styles.banner, { backgroundColor: theme.colors.warningSurface, borderColor: theme.colors.warning }]}>
      <WifiOff size={17} color={theme.colors.warning} />
      <View style={styles.copy}>
        <Text style={{ color: theme.colors.warning, fontSize: 12 * typeScale, fontWeight: '800' }}>You appear to be offline</Text>
        <Text style={{ color: theme.colors.warning, fontSize: 11 * typeScale, lineHeight: 16 }}>Refreshes and new submissions need a working connection. Unconfirmed submissions must be verified before retrying.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  copy: { flex: 1, gap: 3 },
});
