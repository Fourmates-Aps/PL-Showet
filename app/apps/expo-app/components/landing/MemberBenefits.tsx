import { Image, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useScrollFade } from '@/components/landing/useScrollFade';
import { useMembershipBenefits } from '@/api/membershipBenefits';

const GOLD = '#D0AE55';

// Per-benefit imagery. Swap any `image` path to change a card's graphic.
// `fit: 'contain'` is for transparent/cut-out art (e.g. the plane) so the whole
// object shows on the dark card; photos default to 'cover'.
type Benefit = { image: string; text: string; fit?: 'cover' | 'contain'; scale?: number };

// Fallback shown until the admin-managed `membership_benefits` table loads (or
// when it is empty). Keeps parity with the seeded rows.
const BENEFITS: Benefit[] = [
  { image: '/images/app/pls-hosts.png', text: 'Adgang til alt eksklusivt indhold – både på lyd & video.' },
  { image: '/images/app/win-shirts.png', text: 'Deltagelse i lodtrækninger om fodboldtrøjer – hver uge!' },
  { image: '/images/app/fixtures.png', text: 'Få adgang til alle fordelene i vores gættespil Fixtures.' },
  { image: '/images/app/plane-sunset.jpg', text: 'Spar op til 10% på fodboldrejser til England.' },
  { image: '/images/app/mystery-box.png', text: 'Spar 10% på mystery boxes & vintage fodboldtrøjer.' },
  { image: '/images/app/wine.jpg', text: 'Skarpe barpriser til vores events!' },
];

export const MemberBenefits = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const { data: managed } = useMembershipBenefits();
  const benefits: Benefit[] = managed && managed.length > 0 ? managed : BENEFITS;

  const panelRef = useScrollFade({ y: 32 });

  return (
    <View style={styles.container}>
      <View ref={panelRef} style={[styles.panel, isDesktop && styles.panelDesktop]}>
        <Text style={[styles.title, isDesktop && styles.titleDesktop]}>
          Bliv medlem og få eksklusive <Text style={styles.titleGold}>fordele</Text>
        </Text>

        <View style={styles.cardsRow}>
          {benefits.map((b, i) => (
            <View key={`${b.text}-${i}`} style={[styles.card, isDesktop && styles.cardDesktop]}>
              <View style={styles.imageWrap}>
                <Image
                  source={{ uri: b.image }}
                  style={[styles.image, b.scale ? { transform: [{ scale: b.scale }] } : null]}
                  resizeMode={b.fit ?? 'cover'}
                />
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{i + 1}</Text>
                </View>
              </View>
              <Text style={styles.cardText}>{b.text}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    paddingVertical: 64,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  panel: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(208,174,85,0.18)',
    backgroundColor: '#140019',
    padding: 24,
    _web: {
      maxWidth: 1180,
      marginHorizontal: 'auto' as any,
      width: '100%',
      background: 'linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%)' as any,
    },
  },
  panelDesktop: {
    _web: { padding: 40 },
  },
  title: {
    fontFamily: 'Anton',
    fontSize: 24,
    color: '#FAF9FB',
    lineHeight: 30,
    marginBottom: 24,
  },
  titleDesktop: {
    fontSize: 30,
    lineHeight: 36,
    marginBottom: 32,
  },
  titleGold: {
    color: GOLD,
  },
  cardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  card: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    backgroundColor: '#0D0013',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 10,
  },
  cardDesktop: {
    // Exactly six across on desktop (5 gaps of 14px), no grow/shrink so the
    // last card can't wrap onto its own row and stretch full-width.
    _web: {
      flexBasis: 'calc((100% - 70px) / 6)' as any,
      maxWidth: 'calc((100% - 70px) / 6)' as any,
      flexGrow: 0,
      flexShrink: 0,
    },
  },
  imageWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#08000c',
    marginBottom: 14,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
  },
  cardText: {
    fontFamily: 'Inter',
    fontSize: 12.5,
    color: 'rgba(250,249,251,0.62)',
    lineHeight: 18,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
});
