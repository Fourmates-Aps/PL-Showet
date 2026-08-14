import { Image, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { MemberBenefits } from '@/components/landing/MemberBenefits';

const STORY = [
  'PL Showet er fan-dækning af Premier League - leveret af fans, for fans.\nVi har eksisteret siden 2021 og har til formål at skabe en faglig seriøs dækning af verdens bedste liga med et tvist af underholdning og hygge.',
  'Vi går meget op i at samtalen omkring den liga vi alle elsker skal foregå i øjenhøjde med vores ligesindede, nemlig andre Premier League-fans, hvorfor vi gør en dyd ud af at afholde events, komme afsted på halvårlige grupperejser & i det hele taget bare snakke og dyrke passionen med vores medfans.',
  'Vores mission er at skabe det fedeste klubhus for fans af engelsk fodbold på dansk grund.',
  'Vi håber du vil være med ombord!',
];

const Story = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.section}>
      <Image source={{ uri: '/images/app/om-pl-showet.JPG' }} style={styles.storyBg} resizeMode="cover" />
      <View style={styles.storyScrim} />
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
      <MemberBenefits />
    </PageShell>
  );
}

const styles = StyleSheet.create({
  section: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0D0013',
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  storyBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  storyScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Darken the photo so the story text stays readable; slightly heavier at the
    // top edge where the kicker/heading sit.
    backgroundColor: 'rgba(13,0,19,0.8)',
    _web: {
      background: 'linear-gradient(180deg, rgba(13,0,19,0.9) 0%, rgba(13,0,19,0.78) 45%, rgba(13,0,19,0.85) 100%)' as any,
    },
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
    position: 'relative',
    zIndex: 1,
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
});
