import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconCheck, IconX } from '@tabler/icons-react-native';
import { useScrollFade } from '@/components/landing/useScrollFade';

const GOLD = '#D0AE55';

// Each row: what a free listener gets vs. a member. The gap is the pitch.
const ROWS: { label: string; free: boolean }[] = [
  { label: 'Ugentlige podcasts', free: true },
  { label: 'Eksklusive medlemsafsnit', free: false },
  { label: 'Alt indhold på både lyd & video', free: false },
  { label: 'Alle fordele i gættespillet Fixtures', free: false },
  { label: 'Ugentlige lodtrækninger om fodboldtrøjer', free: false },
  { label: 'Op til 10% på fodboldrejser til England', free: false },
  { label: '10% på mystery boxes & vintage trøjer', free: false },
  { label: 'Skarpe barpriser til vores events', free: false },
  { label: 'Ingen reklamer', free: false },
];

const Mark = ({ on }: { on: boolean }) =>
  on ? (
    <View style={styles.markOn}>
      <IconCheck size={15} color="#0D0013" />
    </View>
  ) : (
    <View style={styles.markOff}>
      <IconX size={14} color="rgba(250,249,251,0.35)" />
    </View>
  );

export const MembershipComparison = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 760;

  const ref = useScrollFade({ y: 32 });

  return (
    <View style={styles.container}>
      <View ref={ref} style={styles.inner}>
        <Text style={styles.eyebrow}>DERFOR BLIVER DU MEDLEM</Text>
        <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
          Se alt det, du <Text style={styles.headingGold}>låser op</Text>
        </Text>

        <View style={styles.table}>
          {/* Header */}
          <View style={styles.headRow}>
            <View style={styles.labelCol} />
            <View style={styles.valueCol}>
              <Text style={styles.headFree}>Gratis</Text>
            </View>
            <View style={[styles.valueCol, styles.memberCol, styles.memberColHead]}>
              <Text style={styles.headMember}>Medlem</Text>
            </View>
          </View>

          {/* Rows */}
          {ROWS.map((r, i) => (
            <View key={r.label} style={[styles.row, i % 2 === 1 && styles.rowAlt]}>
              <Text style={styles.label} numberOfLines={2}>
                {r.label}
              </Text>
              <View style={styles.valueCol}>
                <Mark on={r.free} />
              </View>
              <View style={[styles.valueCol, styles.memberCol]}>
                <Mark on />
              </View>
            </View>
          ))}
        </View>

        <Pressable style={styles.cta} onPress={() => router.push('/priser')}>
          <Text style={styles.ctaText}>Bliv medlem</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: {
      maxWidth: 760,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: 'InterBold',
    fontSize: 11,
    color: GOLD,
    letterSpacing: 2,
    marginBottom: 12,
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 30,
    color: '#FAF9FB',
    lineHeight: 36,
    marginBottom: 32,
    textAlign: 'center',
  },
  headingDesktop: {
    fontSize: 40,
    lineHeight: 46,
  },
  headingGold: {
    color: GOLD,
  },
  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#130019',
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingLeft: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  labelCol: {
    flex: 1,
  },
  valueCol: {
    width: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  memberCol: {
    backgroundColor: 'rgba(208,174,85,0.08)',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(208,174,85,0.25)',
  },
  memberColHead: {
    backgroundColor: 'rgba(208,174,85,0.16)',
  },
  headFree: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: 'rgba(250,249,251,0.5)',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  headMember: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: GOLD,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 18,
    minHeight: 52,
  },
  rowAlt: {
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  label: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.82)',
    paddingRight: 14,
    lineHeight: 19,
  },
  markOn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOff: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 15,
    paddingHorizontal: 40,
    marginTop: 36,
  },
  ctaText: {
    fontFamily: 'InterBold',
    fontSize: 13,
    color: '#0D0013',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
