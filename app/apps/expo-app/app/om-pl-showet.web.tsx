import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import {
  IconAdOff,
  IconBallFootball,
  IconHeadphones,
  IconPlane,
  IconTrophy,
} from '@tabler/icons-react-native';
import { PageHero, PageShell } from '@/components/landing/PageShell';

const goToAuth = () => router.push('/auth');

const GOLD = '#D0AE55';

const STORY = [
  'PL Showet er fan-dækning af Premier League - leveret af fans, for fans.\nVi har eksisteret siden 2021 og har til formål at skabe en faglig seriøs dækning af verdens bedste liga med et tvist af underholdning og hygge.',
  'Vi går meget op i at samtalen omkring den liga vi alle elsker skal foregå i øjenhøjde med vores ligesindede, nemlig andre Premier League-fans, hvorfor vi gør en dyd ud af at afholde events, komme afsted på halvårlige grupperejser & i det hele taget bare snakke og dyrke passionen med vores medfans.',
  'Vores mission er at skabe det fedeste klubhus for fans af engelsk fodbold på dansk grund.',
  'Vi håber du vil være med ombord!',
];

const OFFERINGS = [
  { Icon: IconHeadphones, title: 'Eksklusive podcasts', desc: 'Flere ugentlige afsnit kun for medlemmer.' },
  { Icon: IconTrophy, title: 'Konkurrencer hver uge', desc: 'Vind fede præmier fra Premier League.' },
  { Icon: IconBallFootball, title: 'Fixtures gættespil', desc: 'Dyst mod andre fans om ugens resultater.' },
  { Icon: IconPlane, title: 'Rejser med rabat', desc: 'Op til 10% rabat på fodboldrejser til England.' },
  { Icon: IconAdOff, title: 'Ingen reklamer', desc: 'Nyd alt indholdet uden forstyrrelser.' },
];

const Story = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.section}>
      <View style={styles.storyInner}>
        <Text style={styles.kicker}>VORES HISTORIE</Text>
        <Text style={[styles.storyHeading, isDesktop && styles.storyHeadingDesktop]}>
          FANPERSPEKTIVET PÅ PREMIER LEAGUE
        </Text>
        {STORY.map((p) => (
          <Text key={p.slice(0, 24)} style={styles.storyText}>
            {p}
          </Text>
        ))}
      </View>
    </View>
  );
};

const Offerings = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.sectionAlt}>
      <View style={styles.offWrap}>
        <View style={[styles.offPanel, isDesktop && styles.offPanelDesktop]}>
          <Text style={styles.offKicker}>DET FÅR DU SOM MEDLEM</Text>
          <Text style={[styles.offTitle, isDesktop && styles.offTitleDesktop]}>
            Mere end bare <Text style={styles.offTitleGold}>fodbold</Text>
          </Text>

          <View style={styles.offRow}>
            {OFFERINGS.map((o, i) => (
              <View key={o.title} style={[styles.offCard, isDesktop && styles.offCardDesktop]}>
                <View style={styles.offBadge}>
                  <Text style={styles.offBadgeText}>{i + 1}</Text>
                </View>
                <View style={styles.offDisc}>
                  <o.Icon size={28} color={GOLD} />
                </View>
                <Text style={styles.offCardTitle}>{o.title}</Text>
                <Text style={styles.offCardDesc}>{o.desc}</Text>
              </View>
            ))}
          </View>

          <Pressable style={styles.offCta} onPress={goToAuth}>
            <Text style={styles.ctaText}>BLIV MEDLEM</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export default function OmPlShowetPage() {
  return (
    <PageShell
      metaTitle="Om PL Showet"
      metaDescription="PL Showet er Danmarks hyggeligste Premier League-klubhus — for dig, der lever og ånder for engelsk fodbold."
    >
      <PageHero
        eyebrow="OM OS"
        title={'OM\nPL SHOWET'}
        subtitle="Danmarks hyggeligste PL-klubhus — for dig, der lever og ånder for engelsk fodbold."
        bgImage="/images/app/become-member-3.jpg"
      />
      <Story />
      <Offerings />
    </PageShell>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#0D0013',
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  sectionAlt: {
    backgroundColor: '#130019',
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  kicker: {
    fontFamily: 'InterBold',
    fontSize: 11,
    color: '#D0AE55',
    letterSpacing: 2,
    marginBottom: 14,
  },
  storyInner: {
    _web: {
      maxWidth: 780,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  storyImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    marginBottom: 36,
    backgroundColor: '#130019',
  },
  storyHeading: {
    fontFamily: 'Anton',
    fontSize: 30,
    color: '#FAF9FB',
    lineHeight: 38,
    marginBottom: 24,
  },
  storyHeadingDesktop: {
    fontSize: 42,
    lineHeight: 50,
  },
  storyText: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: 'rgba(250,249,251,0.6)',
    lineHeight: 28,
    marginBottom: 18,
    maxWidth: 680,
  },
  offeringsInner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 40,
  },
  card: {
    width: '100%',
    backgroundColor: '#0D0013',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 8,
    padding: 24,
  },
  cardDesktop: {
    _web: { width: '31.5%' as any, flexGrow: 1 },
  },
  cardIcon: {
    marginBottom: 14,
  },
  cardTitle: {
    fontFamily: 'Anton',
    fontSize: 19,
    color: '#FAF9FB',
    marginBottom: 8,
  },
  cardDesc: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 22,
  },
  cta: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignSelf: 'flex-start',
  },
  ctaText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
  },

  // Offerings panel (MemberBenefits-style)
  offWrap: {
    _web: { maxWidth: 1180, marginHorizontal: 'auto' as any, width: '100%', paddingHorizontal: 16 },
  },
  offPanel: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(208,174,85,0.18)',
    backgroundColor: '#140019',
    padding: 24,
    _web: { background: 'linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%)' as any },
  },
  offPanelDesktop: {
    _web: { padding: 40 },
  },
  offKicker: {
    fontFamily: 'InterBold',
    fontSize: 11,
    color: GOLD,
    letterSpacing: 2,
    marginBottom: 12,
  },
  offTitle: {
    fontFamily: 'Anton',
    fontSize: 26,
    color: '#FAF9FB',
    lineHeight: 32,
    marginBottom: 28,
  },
  offTitleDesktop: {
    fontSize: 34,
    lineHeight: 40,
  },
  offTitleGold: {
    color: GOLD,
  },
  offRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  offCard: {
    position: 'relative',
    flexGrow: 1,
    flexBasis: 240,
    minWidth: 220,
    backgroundColor: '#0D0013',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 22,
  },
  offCardDesktop: {
    _web: {
      flexBasis: 'calc((100% - 32px) / 3)' as any,
      maxWidth: 'calc((100% - 32px) / 3)' as any,
      flexGrow: 0,
    },
  },
  offBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offBadgeText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
  },
  offDisc: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(208,174,85,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(208,174,85,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  offCardTitle: {
    fontFamily: 'Anton',
    fontSize: 18,
    color: '#FAF9FB',
    marginBottom: 8,
  },
  offCardDesc: {
    fontFamily: 'Inter',
    fontSize: 13.5,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 21,
  },
  offCta: {
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignSelf: 'flex-start',
    marginTop: 32,
  },
});
