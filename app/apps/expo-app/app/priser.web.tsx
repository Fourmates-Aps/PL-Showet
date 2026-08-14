import { useEffect, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconCheck } from '@tabler/icons-react-native';
import { Purchases } from '@revenuecat/purchases-js';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { MemberBenefits } from '@/components/landing/MemberBenefits';
import { initializePurchases } from '@/services/subscription/initialize';
import { usePackages } from '@/services/subscription/usePackages';

const goToAuth = () => router.push('/auth');

const FEATURES = [
  'Adgang til alt indhold – både på lyd & video.',
  'Deltagelse i lodtrækninger om fodboldtrøjer - hver uge',
  'Alle fordele i vores gættespil Fixtures',
  'Spar op til 10% på fodboldrejser til England',
  'Spar 10% på vintage fodboldtrøjer + mystery boxes',
  'Skarpe barpriser til vores events',
];

const anonId = () => {
  const c = typeof crypto !== 'undefined' ? crypto : undefined;
  if (c?.randomUUID) return `web_${c.randomUUID()}`;
  return `web_${Date.now()}_${Math.random().toString(36).slice(2)}`;
};

const FeatureList = () => (
  <View style={styles.features}>
    {FEATURES.map((f) => (
      <View key={f} style={styles.featureRow}>
        <IconCheck size={17} color="#D0AE55" />
        <Text style={styles.featureText}>{f}</Text>
      </View>
    ))}
  </View>
);

const PlanCard = ({
  title,
  price,
  total,
  headline,
  highlighted,
}: {
  title: string;
  price?: string;
  total?: string;
  headline?: string;
  highlighted?: boolean;
}) => (
  <View style={[styles.card, highlighted && styles.cardHighlighted]}>
    <View style={styles.titleRow}>
      <Text style={styles.planTitle}>{title}</Text>
      {!!headline && (
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>{headline}</Text>
        </View>
      )}
    </View>
    {!!price && (
      <View style={styles.priceRow}>
        <Text style={styles.price}>{price}</Text>
        <Text style={styles.priceUnit}>/ måned</Text>
      </View>
    )}
    {!!total && <Text style={styles.total}>{total}</Text>}
    <FeatureList />
    <Pressable style={[styles.cta, highlighted && styles.ctaHighlighted]} onPress={goToAuth}>
      <Text style={[styles.ctaText, highlighted && styles.ctaTextHighlighted]}>BLIV MEDLEM</Text>
    </Pressable>
  </View>
);

const SkeletonCard = () => (
  <View style={styles.card}>
    <View style={[styles.skeletonBar, { width: '40%', height: 16 }]} />
    <View style={[styles.skeletonBar, { width: '60%', height: 34, marginTop: 14 }]} />
    <View style={[styles.skeletonBar, { width: '35%', height: 12, marginTop: 10 }]} />
    <View style={{ height: 24 }} />
    {[0, 1, 2, 3, 4].map((i) => (
      <View key={i} style={[styles.skeletonBar, { width: '85%', height: 12, marginBottom: 12 }]} />
    ))}
  </View>
);

const Plans = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 760;

  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Public pricing preview: only configure an anonymous RevenueCat user when
    // nothing is configured yet. If a real user is already signed in, DON'T
    // switch them to an anonymous id here — the price list doesn't need it and
    // it would detach their identity right before they buy.
    if (!Purchases.isConfigured()) {
      initializePurchases(anonId()).catch(() => {
        /* No RevenueCat config — fall back to the generic membership card. */
      });
    }
    setReady(true);
  }, []);

  const { items, isFetchingPackages } = usePackages();

  const showSkeleton = !ready || isFetchingPackages;
  const hasPrices = items.length > 0;

  return (
    <View style={styles.section}>
      <View style={[styles.plansRow, isDesktop && styles.plansRowDesktop]}>
        {showSkeleton ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : hasPrices ? (
          items.map((item, i) => (
            <PlanCard
              key={item.value}
              title={item.title}
              price={item.extra}
              total={item.description}
              headline={item.headline}
              highlighted={!!item.headline || (items.length === 1 && i === 0)}
            />
          ))
        ) : (
          <PlanCard title="PL Klubben" highlighted />
        )}
      </View>
      <Text style={styles.finePrint}>
        Prisen trækkes automatisk og kan opsiges når som helst. Køb gennemføres efter oprettelse.
      </Text>
    </View>
  );
};

export default function PriserPage() {
  return (
    <PageShell
      metaTitle="Bliv medlem — PL Showet"
      metaDescription="Bliv medlem af PL Showet: alle podcasts, eksklusive afsnit, fixtures-gættespil, konkurrencer, rejserabatter og meget mere."
    >
      <PageHero
        eyebrow="MEDLEMSKAB"
        title={'BLIV MEDLEM\nAF PL SHOWET'}
        subtitle="Én pris — alt indholdet. Vælg månedligt eller årligt og bliv en del af klubhuset."
      />
      <MemberBenefits />
      <Plans />
    </PageShell>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#0D0013',
    paddingVertical: 64,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  plansRow: {
    flexDirection: 'column',
    gap: 20,
    _web: {
      maxWidth: 860,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
  },
  plansRowDesktop: {
    _web: {
      flexDirection: 'row',
      alignItems: 'stretch',
    },
  },
  card: {
    flex: 1,
    backgroundColor: '#130019',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 28,
    position: 'relative',
  },
  cardHighlighted: {
    borderColor: '#D0AE55',
    borderWidth: 2,
  },
  // Title on the left, ribbon pushed to the right on the same row — so the
  // highlighted card's rows line up with the other card's (no extra leading line).
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
    minHeight: 26,
  },
  ribbon: {
    alignSelf: 'flex-start',
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  ribbonText: {
    fontFamily: 'InterBold',
    fontSize: 10,
    color: '#0D0013',
    letterSpacing: 0.5,
  },
  planTitle: {
    fontFamily: 'Anton',
    fontSize: 22,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  price: {
    fontFamily: 'Anton',
    fontSize: 40,
    color: '#FAF9FB',
    lineHeight: 44,
  },
  priceUnit: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.5)',
    marginBottom: 6,
  },
  total: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: 'rgba(250,249,251,0.45)',
    marginTop: 6,
  },
  features: {
    gap: 12,
    marginTop: 22,
    marginBottom: 26,
    // Grow to fill the card so the CTA pins to the bottom — both cards stretch to
    // equal height (plansRowDesktop alignItems: stretch) with aligned buttons.
    flexGrow: 1,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.7)',
    flex: 1,
  },
  cta: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaHighlighted: {
    backgroundColor: '#D0AE55',
  },
  ctaText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
  },
  ctaTextHighlighted: {
    color: '#0D0013',
  },
  finePrint: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(250,249,251,0.35)',
    textAlign: 'center',
    marginTop: 24,
    _web: { maxWidth: 520, marginHorizontal: 'auto' as any },
  },
  skeletonBar: {
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
});
