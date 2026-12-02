import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpRight, Building2, ClipboardList, FileClock, ShieldCheck } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import { useTheme } from '@/theme/ThemeProvider';
import { ConnectivityBanner } from '@/components/ui/ConnectivityBanner';

export default function WorkerHomeScreen() {
  const { identity } = useAuth();
  const { theme, typeScale } = useTheme();
  const router = useRouter();
  if (!identity) return null;

  const text = (size: number) => ({ color: theme.colors.text, fontSize: size * typeScale });
  const muted = (size: number) => ({ color: theme.colors.textMuted, fontSize: size * typeScale });
  const synthetic = identity.facility.isSynthetic;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topline}>
          <View style={styles.flex}>
            <Text style={[styles.eyebrow, muted(10)]}>BUSHO  /  FIELD WORKSPACE</Text>
            <Text style={[styles.greeting, text(25)]}>Good day, {identity.worker.displayName.split(' ')[0]}</Text>
            <Text style={muted(13)}>Your facility coordination space</Text>
          </View>
          <View style={[styles.avatar, { backgroundColor: theme.colors.infoSurface, borderColor: theme.colors.border }]}>
            <Text style={[styles.avatarText, { color: theme.colors.primary }]}>{identity.worker.displayName.trim().charAt(0).toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          {synthetic ? <StatusPill label="Synthetic Pilot" tone="warning" /> : null}
          <StatusPill label="Access verified" tone="success" />
        </View>

        <ConnectivityBanner />

        <View style={[styles.hero, { backgroundColor: theme.colors.primary }]}>
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}><ShieldCheck size={20} color="#FFFFFF" /></View>
            <Text style={styles.heroEyebrow}>YOUR WORKSPACE</Text>
            <View style={styles.heroSpacer} />
            <View style={styles.verifiedTag}><View style={styles.verifiedDot} /><Text style={styles.verifiedLabel}>Verified access</Text></View>
          </View>
          <Text style={styles.heroTitle}>Coordinate care, one verified step at a time.</Text>
          <Text style={styles.heroBody}>Record dated medicine observations and follow the response between your SHC and its linked PHC.</Text>
          <View style={styles.heroDivider} />
          <View style={styles.heroFacility}>
            <Building2 size={17} color="#DCEBFA" />
            <View style={styles.flex}>
              <Text style={styles.facilityCaption}>ASSIGNED FACILITY</Text>
              <Text style={styles.facilityName}>{identity.facility.name}</Text>
              <Text style={styles.facilityMeta}>{[identity.facility.district, 'AAM-SHC'].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open stockout cases"
            onPress={() => router.push('/(tabs)/stockouts' as never)}
            style={({ pressed }) => [styles.heroAction, { opacity: pressed ? 0.86 : 1 }]}
          >
            <Text style={styles.heroActionText}>Open stockouts</Text>
            <ArrowUpRight size={18} color={theme.colors.primary} />
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.flex}>
            <Text style={[styles.sectionTitle, text(19)]}>Your tools</Text>
            <Text style={muted(12)}>Everything for your facility workflow</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open medicine stockouts"
          onPress={() => router.push('/(tabs)/stockouts' as never)}
          style={({ pressed }) => [styles.toolCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, opacity: pressed ? 0.88 : 1 }]}
        >
          <View style={[styles.toolIcon, { backgroundColor: theme.colors.warningSurface }]}><ClipboardList size={22} color={theme.colors.warning} /></View>
          <View style={styles.toolCopy}>
            <View style={styles.toolTopline}><Text style={[styles.toolTitle, text(15)]}>Medicine stockouts</Text><ArrowUpRight size={17} color={theme.colors.textMuted} /></View>
            <Text style={[styles.toolDescription, muted(12)]}>Record physical observations and track each case through the SHC–PHC workflow.</Text>
            <Text style={[styles.toolMeta, { color: theme.colors.success }]}>CASE TRACKING</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open field updates"
          onPress={() => router.push('/(tabs)/updates' as never)}
          style={({ pressed }) => [styles.toolCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, opacity: pressed ? 0.88 : 1 }]}
        >
          <View style={[styles.toolIcon, { backgroundColor: theme.colors.infoSurface }]}><FileClock size={22} color={theme.colors.primary} /></View>
          <View style={styles.toolCopy}>
            <View style={styles.toolTopline}><Text style={[styles.toolTitle, text(15)]}>Field updates</Text><ArrowUpRight size={17} color={theme.colors.textMuted} /></View>
            <Text style={[styles.toolDescription, muted(12)]}>See the dated event history and any follow-up requested for your cases.</Text>
            <Text style={[styles.toolMeta, { color: theme.colors.info }]}>CASE HISTORY</Text>
          </View>
        </Pressable>

        <View style={[styles.governance, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
          <ShieldCheck size={17} color={theme.colors.success} />
          <Text style={[styles.governanceText, muted(11)]}>BUSHO supports coordination. It does not replace official registers, inventory systems or procurement authority. Quantities are dated observations, not live stock balances.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 18, paddingTop: 15, paddingBottom: 28, gap: 15 },
  topline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 4 },
  eyebrow: { fontWeight: '800', letterSpacing: 1.45, marginBottom: 2 },
  greeting: { fontWeight: '800', letterSpacing: -0.65 },
  avatar: { width: 48, height: 48, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 21, fontWeight: '800' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  hero: { borderRadius: 24, padding: 19, gap: 13 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  heroIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  heroEyebrow: { color: '#DCEBFA', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  heroSpacer: { flex: 1 },
  verifiedTag: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.13)', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999 },
  verifiedDot: { width: 6, height: 6, backgroundColor: '#B7E5C7', borderRadius: 3 },
  verifiedLabel: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 23, fontWeight: '800', letterSpacing: -0.55, lineHeight: 29, maxWidth: 310 },
  heroBody: { color: '#E1ECF6', fontSize: 13, lineHeight: 20 },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  heroFacility: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  facilityCaption: { color: '#BFD4E8', fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  facilityName: { color: '#FFFFFF', fontWeight: '700', fontSize: 14, lineHeight: 19 },
  facilityMeta: { color: '#DCEBFA', fontSize: 11 },
  heroAction: { minHeight: 48, backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroActionText: { color: '#0B3D6B', fontSize: 14, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  sectionTitle: { fontWeight: '800', letterSpacing: -0.3 },
  toolCard: { borderWidth: 1, borderRadius: 19, padding: 15, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  toolIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  toolCopy: { flex: 1, gap: 7 },
  toolTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  toolTitle: { fontWeight: '800' },
  toolDescription: { lineHeight: 18 },
  toolMeta: { fontSize: 9, letterSpacing: 1.1, fontWeight: '800' },
  governance: { borderWidth: 1, borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 2 },
  governanceText: { flex: 1, lineHeight: 17 },
});
