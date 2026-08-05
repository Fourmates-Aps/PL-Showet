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

// ── Travel deals (API-ready) ─────────────────────────────────────────────
// Integration slot for the Travel Sense / internal trips API, rendered directly
// beneath the hero picture. To go live, replace `TRIPS` with the API result —
// e.g. `const { data: trips = [] } = useTravelDeals()` inside <TravelDeals /> —
// and the card grid renders automatically. Until then the section shows a
// "kommer snart" placeholder.
interface Trip {
  id: string;
  title: string;
  stadium?: string;
  date?: string;
  price?: string;
  image?: string;
  url?: string;
}

const TRIPS: Trip[] = [];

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

const GOLD = '#D0AE55';

// Each logo carries its own width/height (matched to its real crop) rather than
// a shared box — the source files have very different aspect ratios, so a single
// fixed box made some render tiny and others fill it edge-to-edge. Same treatment
// as the landing hero's partner strip (components/landing/TravelSection.tsx).
const PARTNERS: { name: string; logo: string; width: number; height: number }[] = [
  { name: 'Power', logo: '/images/app/sponsors/power.png', width: 122, height: 36 },
  { name: 'The Old Irish Pub', logo: '/images/app/sponsors/Shop-designs.png', width: 92, height: 49 },
  { name: 'Travel Sense', logo: '/images/app/sponsors/travelsense.png', width: 140, height: 26 },
  { name: 'Din Hjemmebane', logo: '/images/app/sponsors/dinhjemmebane.png', width: 96, height: 38 },
  // Held a touch smaller so it aligns with the others.
  { name: 'Telmore', logo: '/images/app/sponsors/telmore.svg', width: 160, height: 20 },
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
      <View ref={contentRef} style={styles.advWrap}>
        <View style={[styles.advPanel, isDesktop && styles.advPanelDesktop]}>
          <Text style={styles.advKicker}>DERFOR MEDLEMSKAB</Text>
          <Text style={[styles.advTitle, isDesktop && styles.advTitleDesktop]}>
            Fordele på dine <Text style={styles.advTitleGold}>rejser</Text>
          </Text>

          <View style={styles.advRow}>
            {ADVANTAGES.map((a, i) => (
              <View key={a.title} style={[styles.advCard, isDesktop && styles.advCardDesktop]}>
                <View style={styles.advBadge}>
                  <Text style={styles.advBadgeText}>{i + 1}</Text>
                </View>
                <View style={styles.advDisc}>
                  <a.Icon size={28} color={GOLD} />
                </View>
                <Text style={styles.advCardTitle}>{a.title}</Text>
                <Text style={styles.advCardDesc}>{a.desc}</Text>
              </View>
            ))}
          </View>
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
          <Image
            source={{ uri: '/images/app/sponsors/travelsense.png' }}
            style={styles.partnerLogoLg}
            resizeMode="contain"
          />
          <Text style={styles.partnerText}>
            Vi samarbejder med Travel Sense om at give dig de bedste priser og oplevelser på
            fodboldrejser til England.
          </Text>
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>OP TIL 10% RABAT SOM MEDLEM</Text>
          </View>
        </View>

        <View style={styles.partnerRight}>
          <Text style={styles.partnersLabel}>I SAMARBEJDE MED</Text>
          <View style={styles.partnersRow}>
            {PARTNERS.map((p) => (
              <Image
                key={p.name}
                source={{ uri: p.logo }}
                style={[styles.sponsorLogo, { width: p.width, height: p.height }]}
                resizeMode="contain"
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const TripCard = ({ trip }: { trip: Trip }) => (
  <Pressable style={styles.tripCard} onPress={() => (trip.url ? router.push(trip.url as any) : goToAuth())}>
    <View style={styles.tripImgWrap}>
      {trip.image ? (
        <Image source={{ uri: trip.image }} style={styles.tripImg} resizeMode="cover" />
      ) : (
        <View style={styles.tripImgFallback}>
          <IconPlane size={26} color="#D0AE55" />
        </View>
      )}
    </View>
    <View style={styles.tripBody}>
      <Text style={styles.cardTitle}>{trip.title}</Text>
      {!!(trip.stadium || trip.date) && (
        <Text style={styles.tripMeta}>{[trip.stadium, trip.date].filter(Boolean).join(' · ')}</Text>
      )}
      <View style={styles.tripFooter}>
        {!!trip.price && <Text style={styles.tripPrice}>{trip.price}</Text>}
        <View style={styles.tripBtn}>
          <Text style={styles.tripBtnText}>SE REJSE</Text>
        </View>
      </View>
    </View>
  </Pressable>
);

// Rendered right beneath the hero — the live-trips slot. Wire the API into
// `trips` (see the Trip integration note above); an empty list shows the
// placeholder below.
const TravelDeals = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const contentRef = useScrollFade({ y: 40 });

  const trips = TRIPS;
  const hasTrips = trips.length > 0;

  return (
    <View style={styles.section}>
      <View ref={contentRef} style={styles.sectionInner}>
        <Text style={styles.sectionKicker}>KOMMENDE REJSER</Text>
        <Text style={[styles.sectionHeading, isDesktop && styles.sectionHeadingDesktop]}>
          BOOK DIN NÆSTE FODBOLDREJSE
        </Text>
        <Text style={styles.sectionSub}>
          Live rejser fra vores partner Travel Sense — browse, sammenlign og book direkte her.
        </Text>

        {hasTrips ? (
          <View style={styles.grid}>
            {trips.map((t) => (
              <View key={t.id} style={[styles.tripItem, isDesktop && styles.cardDesktop]}>
                <TripCard trip={t} />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.comingCard}>
            <Text style={styles.comingBadge}>KOMMER SNART</Text>
            <Text style={styles.comingHeading}>Live rejser lige om lidt</Text>
            <Text style={styles.comingSub}>
              Vi er ved at koble Travel Sense-rejser på, så du kan browse, sammenligne og booke
              direkte fra denne side.
            </Text>
            <Pressable style={styles.primaryBtn} onPress={goToAuth}>
              <Text style={styles.primaryBtnText}>BLIV MEDLEM OG FÅ BESKED</Text>
            </Pressable>
          </View>
        )}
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
      <TravelDeals />
      <Advantages />
      <PartnerBand />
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
    color: '#D0AE55',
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
    backgroundColor: '#D0AE55',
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
    color: '#D0AE55',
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
    backgroundColor: '#D0AE55',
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
    color: '#D0AE55',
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

  // Advantages panel (MemberBenefits-style)
  advWrap: {
    _web: { maxWidth: 1180, marginHorizontal: 'auto' as any, width: '100%', paddingHorizontal: 16 },
  },
  advPanel: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(208,174,85,0.18)',
    backgroundColor: '#140019',
    padding: 24,
    _web: { background: 'linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%)' as any },
  },
  advPanelDesktop: {
    _web: { padding: 40 },
  },
  advKicker: {
    fontFamily: 'InterBold',
    fontSize: 11,
    color: '#D0AE55',
    letterSpacing: 2,
    marginBottom: 12,
  },
  advTitle: {
    fontFamily: 'Anton',
    fontSize: 26,
    color: '#FAF9FB',
    lineHeight: 32,
    marginBottom: 28,
  },
  advTitleDesktop: {
    fontSize: 34,
    lineHeight: 40,
  },
  advTitleGold: {
    color: '#D0AE55',
  },
  advRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  advCard: {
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
  advCardDesktop: {
    _web: {
      flexBasis: 'calc((100% - 32px) / 3)' as any,
      maxWidth: 'calc((100% - 32px) / 3)' as any,
      flexGrow: 0,
    },
  },
  advBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: '#D0AE55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  advBadgeText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
  },
  advDisc: {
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
  advCardTitle: {
    fontFamily: 'Anton',
    fontSize: 18,
    color: '#FAF9FB',
    marginBottom: 8,
  },
  advCardDesc: {
    fontFamily: 'Inter',
    fontSize: 13.5,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 21,
  },

  // Partner band — Travel Sense logo + sponsor strip
  partnerLogoLg: {
    width: 220,
    height: 46,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  partnerRight: {
    gap: 18,
  },
  partnersLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    color: 'rgba(250,249,251,0.4)',
    letterSpacing: 2.5,
  },
  partnersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 28,
  },
  sponsorLogo: {
    // width/height set per-partner inline (see PARTNERS) — the source logos
    // have very different aspect ratios.
  },

  // Travel deal cards (populated once the API is wired)
  tripItem: {
    width: '100%',
  },
  tripCard: {
    backgroundColor: '#130019',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    overflow: 'hidden',
    _web: { cursor: 'pointer' as any },
  },
  tripImgWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#1A0028',
  },
  tripImg: {
    width: '100%',
    height: '100%',
  },
  tripImgFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripBody: {
    padding: 18,
  },
  tripMeta: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: 'rgba(250,249,251,0.5)',
    marginTop: 6,
  },
  tripFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  tripPrice: {
    fontFamily: 'Anton',
    fontSize: 18,
    color: '#FAF9FB',
  },
  tripBtn: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  tripBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#0D0013',
    letterSpacing: 0.8,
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
