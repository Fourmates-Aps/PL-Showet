import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const TEAMS = [
  { abbr: 'LIV', color: '#C8102E' },
  { abbr: 'MU', color: '#DA291C' },
  { abbr: 'ARS', color: '#EF0107' },
  { abbr: 'CHE', color: '#034694' },
  { abbr: 'TOT', color: '#132257' },
  { abbr: 'MCI', color: '#6CABDD' },
];

const STEPS = [
  {
    number: '1',
    title: 'Vær betalende medlem',
    desc: 'Aktive PL Showet Premium-medlemmer er berettiget til partner-rabatten.',
  },
  {
    number: '2',
    title: 'Find din rejse',
    desc: 'Gennemse rejsepakker til Premier League-kampe på Travel Sense.',
  },
  {
    number: '3',
    title: 'Kontakt os for rabat',
    desc: 'Skriv til os via appen, så sender vi din personlige rabatkode.',
  },
];

export default function RejserPage() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      {/* Hero */}
      <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
        <Image
          source={{ uri: '/images/app/on-tour.jpg' }}
          style={styles.heroBg}
          resizeMode="cover"
        />
        <View style={styles.heroOverlay} />
        <View style={styles.heroTextWrap}>
          <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>
            {'REJSER TIL\nPREMIER LEAGUE'}
          </Text>
          <Text style={styles.heroSub}>I samarbejde med Travel Sense</Text>
        </View>
      </View>

      {/* Body */}
      <View style={[styles.body, isDesktop && styles.bodyDesktop]}>
        {/* Partnership card */}
        <View style={styles.partnerCard}>
          <View style={styles.partnerCardTop}>
            <Text style={styles.partnerBrand}>travel sense ✈</Text>
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>{'OP TIL\n10% RABAT\nSOM MEDLEM'}</Text>
            </View>
          </View>
          <Text style={styles.partnerDesc}>
            Som betalende PL Showet-medlem har du adgang til eksklusive rejserabatter hos vores partner
            Travel Sense — Skandinaviens specialister i fodboldrejser til Premier League.
          </Text>
        </View>

        {/* Steps */}
        <View style={[styles.steps, isDesktop && styles.stepsDesktop]}>
          {STEPS.map((step) => (
            <View key={step.number} style={[styles.step, isDesktop && styles.stepDesktop]}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{step.number}</Text>
              </View>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* CTA */}
        <View style={styles.ctaRow}>
          <Pressable style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>FIND REJSER PÅ TRAVEL SENSE →</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn}>
            <Text style={styles.ghostBtnText}>Sådan aktiverer du din rabat</Text>
          </Pressable>
        </View>

        {/* Team badges */}
        <View style={styles.teamSection}>
          <Text style={styles.teamLabel}>POPULÆRE DESTINATIONER</Text>
          <View style={styles.teamRow}>
            {TEAMS.map((t) => (
              <View key={t.abbr} style={[styles.teamCircle, { backgroundColor: t.color }]}>
                <Text style={styles.teamAbbr}>{t.abbr}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D0013',
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 60,
  },

  // Hero
  hero: {
    position: 'relative',
    height: 260,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDesktop: { height: 320 },
  heroBg: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.78)',
  },
  heroTextWrap: {
    position: 'relative',
    alignItems: 'center',
    zIndex: 2,
    paddingHorizontal: 24,
  },
  heroTitle: {
    fontFamily: 'GoboldBold',
    fontSize: 34,
    color: '#FAF9FB',
    textAlign: 'center',
    lineHeight: 42,
    marginBottom: 10,
  },
  heroTitleDesktop: {
    fontSize: 52,
    lineHeight: 62,
  },
  heroSub: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: 'rgba(250,249,251,0.5)',
    textAlign: 'center',
  },

  // Body
  body: {
    paddingHorizontal: 20,
    paddingTop: 36,
    gap: 36,
  },
  bodyDesktop: {
    _web: {
      maxWidth: 860,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 0,
    },
  },

  // Partnership card
  partnerCard: {
    backgroundColor: '#130019',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 24,
    gap: 16,
  },
  partnerCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  partnerBrand: {
    fontFamily: 'LatoBold',
    fontSize: 18,
    color: '#FAF9FB',
    letterSpacing: 0.5,
  },
  discountBadge: {
    backgroundColor: '#DFB50C',
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  discountBadgeText: {
    fontFamily: 'LatoBold',
    fontSize: 11,
    color: '#0D0013',
    textAlign: 'center',
    lineHeight: 18,
    letterSpacing: 0.5,
  },
  partnerDesc: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 24,
  },

  // Steps
  steps: {
    flexDirection: 'column',
    gap: 16,
  },
  stepsDesktop: {
    _web: { flexDirection: 'row', gap: 20 },
    flexDirection: 'row',
  },
  step: {
    flex: 1,
    backgroundColor: '#130019',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 20,
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  stepDesktop: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  stepNum: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#DFB50C',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepNumText: {
    fontFamily: 'GoboldBold',
    fontSize: 14,
    color: '#DFB50C',
  },
  stepText: { flex: 1 },
  stepTitle: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: '#FAF9FB',
    marginBottom: 6,
  },
  stepDesc: {
    fontFamily: 'Lato',
    fontSize: 12,
    color: 'rgba(250,249,251,0.45)',
    lineHeight: 20,
  },

  // CTA
  ctaRow: {
    gap: 12,
    alignItems: 'flex-start',
  },
  primaryBtn: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
    _web: { cursor: 'pointer' as any },
  },
  primaryBtnText: {
    fontFamily: 'LatoBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
  },
  ghostBtn: {
    _web: { cursor: 'pointer' as any },
  },
  ghostBtnText: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(250,249,251,0.4)',
    textDecorationLine: 'underline',
  },

  // Teams
  teamSection: { gap: 16 },
  teamLabel: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.25)',
    letterSpacing: 2,
  },
  teamRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  teamCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamAbbr: {
    fontFamily: 'LatoBold',
    fontSize: 11,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
});
