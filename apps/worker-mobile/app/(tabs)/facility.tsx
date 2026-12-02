import React from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Building2, Check, ChevronRight, Languages, LogOut, ShieldCheck, SlidersHorizontal, Type, UserRound } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConnectivityBanner } from '@/components/ui/ConnectivityBanner';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAuth } from '@/features/auth';
import { useTheme } from '@/theme/ThemeProvider';
import type { ThemeMode, TypeScale } from '@/theme/tokens';

const SCALE_OPTIONS: { value: TypeScale; label: string; description: string }[] = [
  { value: 'A-', label: 'A−', description: 'Smaller' },
  { value: 'A', label: 'A', description: 'Default' },
  { value: 'A+', label: 'A+', description: 'Larger' },
];

export default function FacilityScreen() {
  const { identity, signOut } = useAuth();
  const { theme, typeScale, mode, setMode, typeScaleChoice, setTypeScaleChoice, preferencesReady } = useTheme();
  const text = (size: number) => ({ color: theme.colors.text, fontSize: size * typeScale });
  const muted = (size: number) => ({ color: theme.colors.textMuted, fontSize: size * typeScale });

  if (!identity) return null;

  const chooseMode = (nextMode: ThemeMode) => setMode(nextMode);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.eyebrow, muted(10)]}>ACCOUNT & PREFERENCES</Text>
          <Text style={[styles.title, text(25)]}>Facility & profile</Text>
          <Text style={muted(13)}>Your verified assignment and how BUSHO looks on this device.</Text>
        </View>

        {identity.facility.isSynthetic ? <StatusPill label="Synthetic Pilot" tone="warning" /> : null}
        <ConnectivityBanner />

        <Card style={styles.profileCard}>
          <View style={styles.headingRow}>
            <View style={[styles.iconTile, { backgroundColor: theme.colors.infoSurface }]}><UserRound size={21} color={theme.colors.primary} /></View>
            <View style={styles.flex}>
              <Text style={[styles.name, text(18)]}>{identity.worker.displayName}</Text>
              <Text style={muted(12)}>SHC health worker</Text>
            </View>
            <StatusPill label="Active" tone="success" />
          </View>
          <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />
          <View style={styles.detailRow}>
            <Languages size={17} color={theme.colors.textMuted} />
            <View style={styles.flex}>
              <Text style={[styles.detailLabel, muted(10)]}>PREFERRED LANGUAGE</Text>
              <Text style={[styles.value, text(14)]}>{identity.worker.preferredLanguage}</Text>
            </View>
            <ChevronRight size={17} color={theme.colors.textSubtle} />
          </View>
        </Card>

        <Card style={styles.profileCard}>
          <View style={styles.headingRow}>
            <View style={[styles.iconTile, { backgroundColor: theme.colors.successSurface }]}><Building2 size={21} color={theme.colors.success} /></View>
            <View style={styles.flex}>
              <Text style={[styles.name, text(16)]}>{identity.facility.name}</Text>
              <Text style={muted(12)}>{identity.facility.district ?? 'District not listed'} · AAM-SHC</Text>
            </View>
          </View>
          <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />
          <View style={styles.detailRow}>
            <ShieldCheck size={17} color={theme.colors.success} />
            <Text style={[styles.value, { color: theme.colors.success, fontSize: 12 * typeScale }]}>Verified worker and facility assignment</Text>
          </View>
        </Card>

        <View style={styles.sectionHeading}>
          <View style={[styles.sectionIcon, { backgroundColor: theme.colors.infoSurface }]}><SlidersHorizontal size={18} color={theme.colors.primary} /></View>
          <View style={styles.flex}>
            <Text style={[styles.sectionTitle, text(17)]}>Display & accessibility</Text>
            <Text style={muted(12)}>Make BUSHO easier to read and use</Text>
          </View>
          {preferencesReady ? <StatusPill label="Saved on device" tone="success" /> : <StatusPill label="Loading" tone="neutral" />}
        </View>

        <Card style={styles.preferenceCard}>
          <View style={styles.preferenceHeader}>
            <View style={[styles.preferenceIcon, { backgroundColor: theme.colors.surfaceSubtle }]}><Type size={19} color={theme.colors.primary} /></View>
            <View style={styles.flex}>
              <Text style={[styles.preferenceTitle, text(14)]}>Text size</Text>
              <Text style={muted(11)}>Choose a comfortable reading size</Text>
            </View>
          </View>
          <View style={styles.scaleRow} accessibilityRole="radiogroup">
            {SCALE_OPTIONS.map((option) => {
              const selected = typeScaleChoice === option.value;
              return (
                <Pressable key={option.value} disabled={!preferencesReady} accessibilityRole="radio"
                  accessibilityLabel={option.description} accessibilityState={{ selected }}
                  onPress={() => setTypeScaleChoice(option.value)}
                  style={[styles.scaleOption, { borderColor: selected ? theme.colors.primary : theme.colors.border, backgroundColor: selected ? theme.colors.infoSurface : theme.colors.surface, opacity: preferencesReady ? 1 : 0.5 }]}>
                  <Text style={{ color: selected ? theme.colors.primary : theme.colors.text, fontWeight: '800', fontSize: option.value === 'A+' ? 21 : option.value === 'A-' ? 15 : 18 }}>{option.label}</Text>
                  <Text style={{ color: selected ? theme.colors.primary : theme.colors.textMuted, fontSize: 10 * typeScale, fontWeight: '600' }}>{option.description}</Text>
                  {selected ? <View style={[styles.selectedMark, { backgroundColor: theme.colors.primary }]}><Check size={10} color="#FFFFFF" /></View> : null}
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={styles.preferenceCard}>
          <View style={styles.preferenceHeader}>
            <View style={[styles.preferenceIcon, { backgroundColor: theme.colors.surfaceSubtle }]}><ShieldCheck size={19} color={theme.colors.primary} /></View>
            <View style={styles.flex}>
              <Text style={[styles.preferenceTitle, text(14)]}>Display contrast</Text>
              <Text style={muted(11)}>High contrast increases text and border clarity</Text>
            </View>
          </View>
          <View style={styles.modeRow}>
            {([{ value: 'light', label: 'Standard' }, { value: 'highContrast', label: 'High contrast' }] as const).map((option) => {
              const selected = mode === option.value;
              return (
                <Pressable key={option.value} disabled={!preferencesReady} accessibilityRole="radio"
                  accessibilityLabel={option.label} accessibilityState={{ selected }}
                  onPress={() => chooseMode(option.value)}
                  style={[styles.modeOption, { backgroundColor: selected ? theme.colors.primary : theme.colors.surfaceSubtle, borderColor: selected ? theme.colors.primary : theme.colors.border, opacity: preferencesReady ? 1 : 0.5 }]}>
                  <Text style={{ color: selected ? '#FFFFFF' : theme.colors.text, fontSize: 12 * typeScale, fontWeight: '700' }}>{option.label}</Text>
                  {selected ? <Check size={15} color="#FFFFFF" /> : null}
                </Pressable>
              );
            })}
          </View>
        </Card>

        <View style={[styles.privacyNote, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
          <ShieldCheck size={17} color={theme.colors.success} />
          <Text style={[styles.privacyText, muted(11)]}>Display preferences are stored on this device. Your role and facility assignment remain controlled by BUSHO and cannot be changed here.</Text>
        </View>

        <Button label="Sign out securely" variant="secondary" onPress={() => void signOut()} style={styles.signOut} />
        <Text style={[styles.footer, muted(11)]}>BUSHO supports coordination. It does not replace official registers, inventory systems or procurement authority.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingTop: 17, paddingBottom: 34, gap: 14 },
  header: { gap: 5 },
  eyebrow: { fontWeight: '800', letterSpacing: 1.35 },
  title: { fontWeight: '800', letterSpacing: -0.6 },
  profileCard: { padding: 16, gap: 14 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  iconTile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 4 },
  name: { fontWeight: '800', lineHeight: 22 },
  separator: { height: 1 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailLabel: { fontWeight: '800', letterSpacing: 0.8 },
  value: { fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 7 },
  sectionIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontWeight: '800' },
  preferenceCard: { padding: 15, gap: 14 },
  preferenceHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  preferenceIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  preferenceTitle: { fontWeight: '800' },
  scaleRow: { flexDirection: 'row', gap: 8 },
  scaleOption: { flex: 1, minHeight: 68, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2, position: 'relative' },
  selectedMark: { position: 'absolute', right: 6, top: 6, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeOption: { flex: 1, minHeight: 46, borderWidth: 1, borderRadius: 13, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  privacyNote: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  privacyText: { flex: 1, lineHeight: 17 },
  signOut: { marginTop: 3 },
  footer: { lineHeight: 17, textAlign: 'center', paddingHorizontal: 6 },
});
