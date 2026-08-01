import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import {
  IconBuildingStadium,
  IconClock,
  IconDiscount2,
  IconPlane,
  IconStar,
  IconTicket,
  IconUsers,
} from '@tabler/icons-react-native';
import { AnnouncementBar } from '@/components/landing/AnnouncementBar';
import { NavBar } from '@/components/landing/NavBar';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { useScrollFade } from '@/components/landing/useScrollFade';

const TITLE = 'Rejser til Premier League — PL Showet';
const DESCRIPTION =
  'Rejs til Premier League med PL Showet. Som medlem får du op til 10% rabat gennem Travel Sense, sikrede kampbilletter, eksklusive medlemsrejser og stadionoplevelser.';
const OG_IMAGE = 'https://plshowet.dk/images/app/on-tour.jpg';

const goToAuth = () => router.push('/auth');

const ADVANTAGES = [
  {
    Icon: IconDiscount2,
    title: 'Op til 10% rabat',
    desc: 'Spar på alle rejser booket gennem vores partner Travel Sense — kun for medlemmer.',
  },
  {
    Icon: IconTicket,
    title: 'Kampbilletter sikret',
    desc: 'Vi hjælper dig med billetter til de mest eftertragtede kampe på Englands stadioner.',
  },
  {
    Icon: IconUsers,
    title: 'Rejs med fællesskabet',
    desc: 'Tag afsted sammen med andre PL-fans fra klubhuset og oplev magien i flok.',
  },
  {
    Icon: IconBuildingStadium,
    title: 'Stadionoplevelser',
    desc: 'Guidede ture og oplevelser på de mest ikoniske stadioner i Premier League.',
  },
  {
    Icon: IconStar,
    title: 'Eksklusive medlemsrejser',
    desc: 'Adgang til rejsepakker og oplevelser, der kun tilbydes medlemmer af PL Showet.',
  },
  {
    Icon: IconClock,
    title: 'Prioriteret booking',
    desc: 'Book før alle andre, når nye rejser og pakker åbner for tilmelding.',
  },
];

const TEAMS = [
  { abbr: 'LIV', color: '#C8102E', name: 'LIVERPOOL' },
  { abbr: 'MU', color: '#DA291C', name: 'MAN UNITED' },
  { abbr: 'ARS', color: '#EF0107', name: 'ARSENAL' },
  { abbr: 'CHE', color: '#034694', name: 'CHELSEA' },
  { abbr: 'TOT', color: '#132257', name: 'TOTTENHAM' },
  { abbr: 'MCI', color: '#6CABDD', name: 'MAN CITY' },
];

const Hero = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.hero}>
      <Image source={{ uri: '/images/app/on-tour.jpg' }} style={styles.heroBg} resizeMode="cover" />
      <View style={styles.heroOverlay} />

      <View ref={contentRef} style={styles.heroInner}>
        <Text style={styles.heroKicker}>MEDLEMSFORDELE · REJSER</Text>
        <Text style={[styles.heroHeading, isDesktop && styles.heroHeadingDesktop]}>
          {'REJSER TIL\nPREMIER LEAGUE'}
        </Text>
        <Text style={styles.heroSub}>
          Oplev magien live på Englands største stadioner. Som medlem af PL Showet får du eksklusive
          fordele på rejser gennem Travel Sense.
        </Text>
        <View style={styles.heroBtnRow}>
          <Pressable style={styles.primaryBtn} onPress={goToAuth}>
            <Text style={styles.primaryBtnText}>BLIV MEDLEM</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn} onPress={goToAuth}>
            <Text style={styles.ghostBtnText}>SÅDAN FÅR DU RABAT</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const Advantages = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.section}>
      <View ref={contentRef} style={styles.sectionInner}>
        <Text style={styles.sectionKicker}>DERFOR MEDLEMSKAB</Text>
        <Text style={[styles.sectionHeading, isDesktop && styles.sectionHeadingDesktop]}>
          FORDELE PÅ DINE REJSER
        </Text>
        <Text style={styles.sectionSub}>
          Et medlemskab af PL Showet er din genvej til billigere og bedre fodboldrejser.
        </Text>

        <View style={styles.grid}>
          {ADVANTAGES.map((a) => (
            <View key={a.title} style={[styles.card, isDesktop && styles.cardDesktop]}>
              <View style={styles.cardIcon}>
                <a.Icon size={28} color="#DFB50C" />
              </View>
              <Text style={styles.cardTitle}>{a.title}</Text>
              <Text style={styles.cardDesc}>{a.desc}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const PartnerBand = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.partner}>
      <View ref={contentRef} style={[styles.partnerInner, isDesktop && styles.partnerInnerDesktop]}>
        <View style={styles.partnerLeft}>
          <View style={styles.partnerBrandRow}>
            <Text style={styles.partnerBrand}>travel sense</Text>
            <IconPlane size={20} color="#FAF9FB" />
          </View>
          <Text style={styles.partnerText}>
            Vi samarbejder med Travel Sense om at give dig de bedste priser og oplevelser på
            fodboldrejser til England.
          </Text>
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>OP TIL 10% RABAT SOM MEDLEM</Text>
          </View>
        </View>

        <View style={styles.teamRow}>
          {TEAMS.map((t) => (
            <View key={t.abbr} style={[styles.teamCircle, { backgroundColor: t.color }]}>
              <Text style={styles.teamAbbr}>{t.abbr}</Text>
              <Text style={styles.teamName}>{t.name}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const ComingSoon = () => {
  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.section}>
      <View ref={contentRef} style={styles.comingCard}>
        <Text style={styles.comingBadge}>KOMMER SNART</Text>
        <Text style={styles.comingHeading}>Book din rejse direkte her</Text>
        <Text style={styles.comingSub}>
          Vi er ved at koble live rejsedata på. Snart kan du browse, sammenligne og booke rejser til
          Premier League direkte fra denne side.
        </Text>
        <Pressable style={styles.primaryBtn} onPress={goToAuth}>
          <Text style={styles.primaryBtnText}>BLIV MEDLEM OG FÅ BESKED</Text>
        </Pressable>
      </View>
    </View>
  );
};

const FinalCta = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.finalCta}>
      <View ref={contentRef} style={styles.finalInner}>
        <Text style={[styles.finalHeading, isDesktop && styles.finalHeadingDesktop]}>
          KLAR TIL AT REJSE MED PL SHOWET?
        </Text>
        <Text style={styles.finalSub}>
          Bliv medlem i dag og lås op for rabatter, kampbilletter og eksklusive medlemsrejser.
        </Text>
        <Pressable style={styles.primaryBtn} onPress={goToAuth}>
          <Text style={styles.primaryBtnText}>BLIV MEDLEM</Text>
        </Pressable>
      </View>
    </View>
  );
};

export default function OplevRejserPage() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <meta name="theme-color" content="#0D0013" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="PL Showet" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>

      <AnnouncementBar />
      <NavBar />
      <Hero />
      <Advantages />
      <PartnerBand />
      <ComingSoon />
      <FinalCta />
      <LandingFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D0013',
  },
  content: {
    flexGrow: 1,
  },

  // Hero
  hero: {
    position: 'relative',
    overflow: 'hidden',
    paddingVertical: 96,
    paddingHorizontal: 24,
    minHeight: 460,
    justifyContent: 'center',
  },
  heroBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.82)',
  },
  heroInner: {
    position: 'relative',
    zIndex: 2,
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  heroKicker: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 2,
    marginBottom: 16,
  },
  heroHeading: {
    fontFamily: 'Anton',
    fontSize: 40,
    color: '#FAF9FB',
    lineHeight: 46,
    marginBottom: 20,
  },
  heroHeadingDesktop: {
    fontSize: 60,
    lineHeight: 66,
  },
  heroSub: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: 'rgba(250,249,251,0.6)',
    lineHeight: 27,
    marginBottom: 36,
    maxWidth: 480,
  },
  heroBtnRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
  },

  // Shared buttons
  primaryBtn: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
    alignSelf: 'flex-start',
  },
  primaryBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
  },
  ghostBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: 'rgba(250,249,251,0.7)',
    letterSpacing: 0.5,
  },

  // Sections
  section: {
    backgroundColor: '#0D0013',
    paddingVertical: 80,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  sectionInner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  sectionKicker: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 14,
  },
  sectionHeading: {
    fontFamily: 'Anton',
    fontSize: 30,
    color: '#FAF9FB',
    lineHeight: 38,
    textAlign: 'center',
    marginBottom: 14,
  },
  sectionHeadingDesktop: {
    fontSize: 40,
    lineHeight: 48,
  },
  sectionSub: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 560,
    marginHorizontal: 'auto' as any,
    marginBottom: 48,
  },

  // Advantages grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#130019',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 8,
    padding: 26,
  },
  cardDesktop: {
    _web: { width: '31.5%' as any, flexGrow: 1 },
  },
  cardIcon: {
    fontSize: 30,
    marginBottom: 16,
  },
  cardTitle: {
    fontFamily: 'Anton',
    fontSize: 20,
    color: '#FAF9FB',
    marginBottom: 10,
  },
  cardDesc: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 23,
  },

  // Partner band
  partner: {
    backgroundColor: '#130019',
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  partnerInner: {
    flexDirection: 'column',
    gap: 40,
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  partnerInnerDesktop: {
    _web: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 60,
    },
  },
  partnerLeft: {
    _web: { maxWidth: 520 },
  },
  partnerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 16,
  },
  partnerBrand: {
    fontFamily: 'InterSemiBold',
    fontSize: 22,
    color: '#FAF9FB',
    letterSpacing: 0.5,
  },
  partnerText: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 26,
    marginBottom: 22,
  },
  discountBadge: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  discountBadgeText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 0.5,
  },
  teamRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  teamCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  teamAbbr: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
  teamName: {
    fontFamily: 'Inter',
    fontSize: 5,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.2,
  },

  // Coming soon
  comingCard: {
    backgroundColor: '#130019',
    borderWidth: 1,
    borderColor: 'rgba(223,181,12,0.3)',
    borderRadius: 10,
    paddingVertical: 48,
    paddingHorizontal: 32,
    alignItems: 'center',
    _web: {
      maxWidth: 760,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
  },
  comingBadge: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 2,
    marginBottom: 16,
  },
  comingHeading: {
    fontFamily: 'Anton',
    fontSize: 28,
    color: '#FAF9FB',
    textAlign: 'center',
    marginBottom: 14,
  },
  comingSub: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 520,
    marginBottom: 30,
  },

  // Final CTA
  finalCta: {
    backgroundColor: '#0D0013',
    paddingVertical: 90,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  finalInner: {
    alignItems: 'center',
    _web: {
      maxWidth: 800,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
  },
  finalHeading: {
    fontFamily: 'Anton',
    fontSize: 30,
    color: '#FAF9FB',
    lineHeight: 38,
    textAlign: 'center',
    marginBottom: 16,
  },
  finalHeadingDesktop: {
    fontSize: 44,
    lineHeight: 52,
  },
  finalSub: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 520,
    marginBottom: 32,
  },
});
