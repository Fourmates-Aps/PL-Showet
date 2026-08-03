import { Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const STEPS = [
  { n: '1', title: 'Opret din konto', body: 'Download appen eller opret en konto på web.' },
  { n: '2', title: 'Lyt og deltag', body: 'Følg podcasten og deltag i ugens tipkonkurrencer.' },
  { n: '3', title: 'Konkurrér', body: 'Udfordr venner og klatr på leaderboardet.' },
  { n: '4', title: 'Vind præmier', body: 'Deltag i eksklusive medlemskonkurrencer og trækninger.' },
];

const Step = ({ n, title, body }: { n: string; title: string; body: string }) => (
  <View style={styles.step}>
    <View style={styles.stepBubble}>
      <Text style={styles.stepN}>{n}</Text>
    </View>
    <Text style={styles.stepTitle}>{title}</Text>
    <Text style={styles.stepBody}>{body}</Text>
  </View>
);

export const HowItWorks = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.label}>SÅDAN FUNGERER DET</Text>
        <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
          Kom i gang på få minutter
        </Text>
        <Text style={styles.intro}>
          Vær med i fællesskabet hele Premier League-sæsonen.
        </Text>
        <View style={[styles.stepsRow, isDesktop && styles.stepsRowDesktop]}>
          {STEPS.map((s) => <Step key={s.n} {...s} />)}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#430057',
    paddingVertical: 80,
    paddingHorizontal: 24,
  },
  inner: {
    _web: { maxWidth: 1100, marginHorizontal: 'auto' as any, width: '100%' },
  },
  label: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    letterSpacing: 2,
    color: '#D0AE55',
    marginBottom: 12,
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 32,
    color: '#FAF9FB',
    marginBottom: 12,
  },
  headingDesktop: { fontSize: 48 },
  intro: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: '#CCC5CE',
    marginBottom: 48,
    lineHeight: 24,
  },
  stepsRow: {
    flexDirection: 'column',
    gap: 16,
  },
  stepsRowDesktop: {
    flexDirection: 'row',
    gap: 24,
  },
  step: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  stepBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#900DB5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepN: {
    fontFamily: 'Anton',
    fontSize: 16,
    color: '#FAF9FB',
  },
  stepTitle: {
    fontFamily: 'InterSemiBold',
    fontSize: 16,
    color: '#FAF9FB',
    marginBottom: 8,
  },
  stepBody: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: '#CCC5CE',
    lineHeight: 22,
  },
});
