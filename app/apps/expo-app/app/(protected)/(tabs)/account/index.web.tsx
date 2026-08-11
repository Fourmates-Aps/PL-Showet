import { useState } from 'react';
import { useProfile, useUserProfileId } from '@/api/profile';
import { useActiveEntitlement } from '@/api/subscription';
import { useFixturesLifetimeStats } from '@/api/fixtures';
import { Avatar } from '@/components/Avatar';
import { CompetitionBar } from '@/components/landing/CompetitionBar';
import { MembershipCardModal } from '@/components/member/MembershipCardModal';
import { useSubscribe } from '@/services/subscription/useSubscribe';
import { clubs } from '@/types/club';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { IconArrowRight, IconChevronRight, IconCreditCard, IconGift, IconLock, IconTag } from '@tabler/icons-react-native';
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import Svg, { Circle } from 'react-native-svg';

const DARK = '#0E0A16';
const PANEL = '#1C1625';
const GOLD = '#F2C94C';
const GRAY = '#9CA3AF';
const CLOUD = '#FAF9FB';
const BORDER = 'rgba(255,255,255,0.08)';
const GOLD_SOFT = 'rgba(242,201,76,0.12)';

const CIRC_RADIUS = 30;
const CIRCUMFERENCE = 2 * Math.PI * CIRC_RADIUS;

const ProgressCircle = ({ pct }: { pct: number }) => {
  const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
  return (
    <Svg width={80} height={80} viewBox="0 0 80 80">
      <Circle cx={40} cy={40} r={CIRC_RADIUS} stroke="rgba(255,255,255,0.1)" strokeWidth={5} fill="none" />
      <Circle
        cx={40}
        cy={40}
        r={CIRC_RADIUS}
        stroke={GOLD}
        strokeWidth={5}
        fill="none"
        strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 40 40)"
      />
    </Svg>
  );
};

// Short synthetic member number derived from the profile id — same scheme as the
// home dashboard (index.web.tsx).
const memberNumberFor = (id?: string | null) => {
  if (!id) return '—';
  const n = parseInt(id.replace(/-/g, '').slice(-5), 16) % 100000;
  return `#PLS-${String(n).padStart(5, '0')}`;
};

const formatDate = (value?: string | number | Date | null) =>
  value ? new Date(value).toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

export default function AccountDashboard() {
  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);
  const { data: stats } = useFixturesLifetimeStats(userId ?? null);
  const { data: activeEntitlement } = useActiveEntitlement();
  const subscribe = useSubscribe();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [cardOpen, setCardOpen] = useState(false);
  const [cardHover, setCardHover] = useState(false);

  const displayName = profile?.public_name ?? 'Medlem';
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const isMember = !!profile?.is_member || !!profile?.is_legacy_member;
  const today = new Date().toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();

  const memberNumber = memberNumberFor(profile?.id);
  const validUntil = activeEntitlement?.expirationDate
    ? new Date(activeEntitlement.expirationDate).toLocaleDateString('da-DK', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';

  const fanClub = profile?.fan_of ? clubs[profile.fan_of as keyof typeof clubs] : null;
  const watermarkSource = fanClub?.logo ?? { uri: '/images/pllogo.png' };

  const submissionCount = stats?.submissions ?? 0;
  const correctOutcomes = stats?.correct_outcomes ?? 0;
  const pct = submissionCount > 0 ? Math.round((correctOutcomes / submissionCount) * 100) : 0;
  const points = stats?.points ?? 0;

  const planLabel = activeEntitlement?.productIdentifier?.includes('annual')
    ? 'Årligt medlemskab'
    : activeEntitlement?.productIdentifier?.includes('monthly')
      ? 'Månedligt medlemskab'
      : isMember
        ? 'Medlemskab'
        : '—';
  const renewLabel = activeEntitlement?.willRenew ? 'Næste fornyelse' : 'Udløber den';
  const nextDue = formatDate(activeEntitlement?.expirationDate);

  const handleSubscription = () => {
    if (isMember) {
      router.push('/settings/subscription' as any);
      return;
    }
    subscribe({ source: 'account' });
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* ── Header ───────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{today}</Text>
          <Text style={styles.h1}>Hej {firstName}</Text>
          <Text style={styles.subtitle}>
            {isMember
              ? "Velkommen til dit medlemsområde — her er dit medlemskort og dine fordele."
              : "Velkommen indenfor: Spil med i Fixtures & kig dig lidt omkring. Du kan også blive medlem og få adgang til det hele som PL-fan!"}
          </Text>
        </View>

        {/* ── Membership card + quick actions ──────────── */}
        <View style={[styles.topGrid, isDesktop && styles.topGridDesktop]}>
          {isMember ? (
            <Pressable
              style={[styles.memberCard, isDesktop && styles.memberCardDesktop]}
              onPress={() => setCardOpen(true)}
              onHoverIn={() => setCardHover(true)}
              onHoverOut={() => setCardHover(false)}
            >
              <LinearGradient colors={['#cc2b2b', '#8b0000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.memberCardBg} />
              <Image source={watermarkSource} style={styles.memberWatermark} resizeMode="contain" />
              <View style={[styles.memberSheen, cardHover && styles.memberSheenActive]} pointerEvents="none" />

              <View style={styles.memberBrand}>
                <Image source={{ uri: '/images/pllogo.png' }} style={styles.memberBrandCrest} resizeMode="contain" />
                <Text style={styles.memberBrandWordmark}>PL SHOWET</Text>
              </View>

              <Text style={[styles.memberHint, cardHover && styles.memberHintActive]}>SE MEDLEMSKORT →</Text>

              <View style={[styles.memberBottomRow, isDesktop && styles.memberBottomRowDesktop]}>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberTierLabel}>{planLabel}</Text>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <View style={styles.memberDetails}>
                    <View>
                      <Text style={styles.memberDetailLabel}>Medlemsnr.</Text>
                      <Text style={styles.memberDetailValue}>{memberNumber}</Text>
                    </View>
                    <View>
                      <Text style={styles.memberDetailLabel}>Gyldig til</Text>
                      <Text style={styles.memberDetailValue}>{validUntil}</Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.memberAvatarRing, isDesktop && styles.memberAvatarRingDesktop]}>
                  <Avatar profile={profile ?? null} size="xxl" />
                </View>
              </View>
            </Pressable>
          ) : (
            <Pressable style={[styles.lockedCard, isDesktop && styles.memberCardDesktop]} onPress={() => router.push('/priser' as any)}>
              <Image source={{ uri: "/images/pllogo.png" }} style={styles.lockedWatermark} resizeMode="contain" />
              <View style={styles.lockedIconWrap}>
                <IconLock size={20} color={GOLD} />
              </View>
              <Text style={styles.lockedTitle}>{'Her kunne dit\ndigitale medlemskort være.'}</Text>
              <Text style={styles.lockedSub}>{'Bliv medlem, aktivér dit medlemskort\n& få adgang til alle fordelene som medlem!'}</Text>
              <Pressable style={styles.lockedCta} onPress={() => router.push('/priser' as any)}>
                <Text style={styles.lockedCtaText}>Bliv medlem</Text>
              </Pressable>
            </Pressable>
          )}

          <View style={[styles.actionCol, isDesktop && styles.actionColDesktop]}>
            <Pressable style={styles.actionCard} onPress={() => router.push((isMember ? '/rabatkoder' : '/priser') as any)}>
              <View style={styles.actionIcon}>
                {isMember ? <IconTag size={20} color={GOLD} /> : <IconLock size={18} color={GOLD} />}
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionTitle}>Rabatkoder</Text>
                <Text style={styles.actionSub}>
                  {isMember ? 'Se dine eksklusive medlemsrabatter' : 'Bliv medlem for at få adgang til rabatter'}
                </Text>
              </View>
              <IconChevronRight size={18} color={GOLD} />
            </Pressable>

            <Pressable style={styles.actionCard} onPress={() => router.push((isMember ? '/fixtures/prizes' : '/priser') as any)}>
              <View style={styles.actionIcon}>
                {isMember ? <IconGift size={20} color={GOLD} /> : <IconLock size={18} color={GOLD} />}
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionTitle}>Lodtrækninger</Text>
                <Text style={styles.actionSub}>
                  {isMember ? 'Se aktuelle lodtrækninger og vind præmier' : 'Bliv medlem for at deltage i lodtrækninger'}
                </Text>
              </View>
              <IconChevronRight size={18} color={GOLD} />
            </Pressable>
          </View>
        </View>

        {/* ── Subscription + Fixtures status ───────────── */}
        <View style={[styles.row, isDesktop && styles.rowDesktop]}>
          <View style={[styles.card, isDesktop && styles.halfCard]}>
            <Text style={styles.cardSectionLabel}>DIT ABONNEMENT</Text>
            <View style={styles.subHeader}>
              <View style={styles.subIcon}>
                <IconCreditCard size={18} color={GOLD} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.subPlan}>{planLabel}</Text>
                <View style={[styles.statusPill, isMember ? styles.statusActive : styles.statusInactive]}>
                  <View style={[styles.statusDot, { backgroundColor: isMember ? '#4ADE80' : GRAY }]} />
                  <Text style={[styles.statusText, { color: isMember ? '#4ADE80' : GRAY }]}>{isMember ? 'Aktiv' : 'Inaktiv'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.subRows}>
              <View style={styles.subRow}>
                <Text style={styles.subRowLabel}>Status</Text>
                <Text style={styles.subRowValue}>{isMember ? 'Aktivt medlemskab' : 'Ingen'}</Text>
              </View>
              <View style={[styles.subRow, styles.subRowLast]}>
                <Text style={styles.subRowLabel}>{renewLabel}</Text>
                <Text style={styles.subRowValue}>{nextDue}</Text>
              </View>
            </View>

            <Pressable style={styles.primaryBtn} onPress={handleSubscription}>
              <Text style={styles.primaryBtnText}>{isMember ? 'Administrer abonnement' : 'Bliv premium medlem'}</Text>
            </Pressable>
          </View>

          <View style={[styles.card, isDesktop && styles.halfCard]}>
            <Text style={styles.cardSectionLabel}>DIN FIXTURES STATUS</Text>
            <View style={styles.fixturesRow}>
              <View style={styles.progressWrap}>
                <ProgressCircle pct={pct} />
                <Text style={styles.pctLabel}>{pct}%</Text>
              </View>
              <View style={styles.fixturesStats}>
                <View style={styles.statRow}>
                  <Text style={styles.statVal}>{points}</Text>
                  <Text style={styles.statDesc}>Point i alt</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statRow}>
                  <Text style={styles.statVal}>{submissionCount}</Text>
                  <Text style={styles.statDesc}>Bud afgivet</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statRow}>
                  <Text style={styles.statVal}>{correctOutcomes}</Text>
                  <Text style={styles.statDesc}>Rigtige udfald</Text>
                </View>
              </View>
            </View>
            <Pressable style={styles.ghostBtn} onPress={() => router.push('/fixtures' as any)}>
              <Text style={styles.ghostBtnText}>Se alle point</Text>
              <IconArrowRight size={14} color={GOLD} />
            </Pressable>
          </View>
        </View>
      </View>

      <CompetitionBar />

      {!!profile && <MembershipCardModal visible={cardOpen} onClose={() => setCardOpen(false)} profile={profile} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 20 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { _web: { maxWidth: 1240, marginHorizontal: 'auto' as any, width: '100%', paddingHorizontal: 40, paddingTop: 32 } },

  // ─── Header ───────────────────────────────────────────
  header: { marginBottom: 40 },
  eyebrow: { fontFamily: 'InterSemiBold', fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 4 },
  h1: { fontFamily: 'Anton', fontSize: 34, color: CLOUD, marginBottom: 8 },
  subtitle: { fontFamily: 'Inter', fontSize: 14, color: GRAY, maxWidth: 560 },

  // ─── Top grid ─────────────────────────────────────────
  topGrid: { flexDirection: 'column', gap: 24, marginBottom: 48 },
  topGridDesktop: { _web: { display: 'grid' as any, gridTemplateColumns: '2fr 1fr' as any, gap: 24 } },

  // ─── Membership card (mirrors home) ───────────────────
  memberCard: {
    position: 'relative',
    borderRadius: 18,
    padding: 36,
    minHeight: 268,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(242,201,76,0.3)',
    backgroundColor: '#8b0000',
    _web: {
      boxShadow: '0 24px 56px rgba(60,0,0,0.45)' as any,
      cursor: 'pointer' as any,
      transition: 'transform 0.2s ease, box-shadow 0.2s ease' as any,
    },
  },
  memberCardDesktop: {},
  memberCardBg: { ...StyleSheet.absoluteFillObject },
  memberWatermark: { position: 'absolute', right: -70, bottom: -70, width: 320, height: 320, opacity: 0.18 },
  memberSheen: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    left: '-30%' as any,
    width: '35%' as any,
    backgroundColor: 'rgba(242,201,76,0.28)',
    _web: {
      transform: 'skewX(-18deg) translateX(-140%)' as any,
      transition: 'transform 0.7s cubic-bezier(0.22,1,0.36,1)' as any,
    },
  },
  memberSheenActive: { _web: { transform: 'skewX(-18deg) translateX(380%)' as any } },
  memberBrand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberBrandCrest: { width: 34, height: 34 },
  memberBrandWordmark: { fontFamily: 'Anton', fontSize: 16, letterSpacing: 0.5, color: CLOUD },
  memberHint: {
    position: 'absolute',
    top: 36,
    right: 36,
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    letterSpacing: 1.2,
    color: 'rgba(242,201,76,0.6)',
    opacity: 0,
    _web: { transition: 'opacity 0.2s ease, transform 0.2s ease' as any, transform: 'translateX(-4px)' as any },
  },
  memberHintActive: { opacity: 1, _web: { transform: 'translateX(0)' as any } },
  memberBottomRow: { flexDirection: 'column', gap: 24 },
  memberBottomRowDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  memberInfo: { flexShrink: 1 },
  memberTierLabel: { fontFamily: 'InterSemiBold', fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 6 },
  memberName: { fontFamily: 'Anton', fontSize: 27, color: CLOUD, marginBottom: 18 },
  memberDetails: { flexDirection: 'row', gap: 40 },
  memberDetailLabel: { fontFamily: 'InterSemiBold', fontSize: 10, letterSpacing: 1, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  memberDetailValue: { fontFamily: 'Inter', fontSize: 14, color: CLOUD },
  memberAvatarRing: {
    padding: 3,
    marginTop: 20,
    borderRadius: 54,
    backgroundColor: GOLD,
    alignSelf: 'center',
    flexShrink: 0,
    _web: { boxShadow: '0 8px 20px rgba(0,0,0,0.35)' as any },
  },
  memberAvatarRingDesktop: { marginTop: 0, marginLeft: 32 },

  // ─── Locked (non-member) card ─────────────────────────
  lockedCard: {
    position: 'relative',
    borderRadius: 18,
    padding: 36,
    minHeight: 268,
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#16101f',
    gap: 8,
    _web: { cursor: 'pointer' as any },
  },
  lockedWatermark: { position: 'absolute', right: -60, top: -40, width: 260, height: 260, opacity: 0.05 },
  lockedIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(242,201,76,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  lockedTitle: { fontFamily: 'Anton', fontSize: 22, lineHeight: 28, color: CLOUD, marginBottom: 10 },
  lockedSub: { fontFamily: 'Inter', fontSize: 13.5, lineHeight: 21, color: GRAY, marginBottom: 22, maxWidth: 380 },
  lockedCta: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    _web: { cursor: 'pointer' as any },
  },
  lockedCtaText: { fontFamily: 'InterSemiBold', fontSize: 13, color: GOLD, letterSpacing: 0.5 },

  // ─── Quick actions ────────────────────────────────────
  actionCol: { flexDirection: 'column', gap: 16 },
  actionColDesktop: { _web: { height: '100%' as any } },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: PANEL,
    borderRadius: 16,
    padding: 20,
    _web: { cursor: 'pointer' as any, transition: 'background-color 0.15s ease' as any },
  },
  actionIcon: { width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: BORDER, alignItems: 'center', justifyContent: 'center' },
  actionText: { flex: 1, minWidth: 0 },
  actionTitle: { fontFamily: 'InterSemiBold', fontSize: 15, color: CLOUD, marginBottom: 2 },
  actionSub: { fontFamily: 'Inter', fontSize: 12, color: GRAY, lineHeight: 17 },

  // ─── Row (subscription + fixtures) ────────────────────
  row: { flexDirection: 'column', gap: 20 },
  rowDesktop: { _web: { flexDirection: 'row', alignItems: 'stretch', gap: 24 }, flexDirection: 'row' },
  card: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 24 },
  halfCard: { _web: { flex: 1 }, flex: 1 },
  cardSectionLabel: { fontFamily: 'InterSemiBold', fontSize: 10, color: GRAY, letterSpacing: 2, marginBottom: 18 },

  // ─── Subscription card ────────────────────────────────
  subHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
  subIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: GOLD_SOFT, alignItems: 'center', justifyContent: 'center' },
  subPlan: { fontFamily: 'Anton', fontSize: 16, color: CLOUD, marginBottom: 6 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9 },
  statusActive: { backgroundColor: 'rgba(74,222,128,0.12)' },
  statusInactive: { backgroundColor: 'rgba(255,255,255,0.06)' },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: 'InterSemiBold', fontSize: 11, letterSpacing: 0.3 },
  subRows: { borderTopWidth: 1, borderTopColor: BORDER, marginBottom: 22 },
  subRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: BORDER },
  subRowLast: { borderBottomWidth: 0 },
  subRowLabel: { fontFamily: 'Inter', fontSize: 13.5, color: GRAY },
  subRowValue: { fontFamily: 'InterSemiBold', fontSize: 13.5, color: CLOUD },
  primaryBtn: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 14, alignItems: 'center', _web: { cursor: 'pointer' as any } },
  primaryBtnText: { fontFamily: 'InterSemiBold', fontSize: 13, color: DARK, letterSpacing: 0.3 },

  // ─── Fixtures status card ─────────────────────────────
  fixturesRow: { flexDirection: 'row', alignItems: 'center', gap: 24, marginBottom: 22 },
  progressWrap: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  pctLabel: { position: 'absolute', fontFamily: 'Anton', fontSize: 16, color: CLOUD, textAlign: 'center' },
  fixturesStats: { flex: 1 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: 9 },
  statDivider: { height: 1, backgroundColor: BORDER },
  statVal: { fontFamily: 'Anton', fontSize: 20, color: CLOUD },
  statDesc: { fontFamily: 'Inter', fontSize: 11.5, color: GRAY },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
    _web: { cursor: 'pointer' as any },
  },
  ghostBtnText: { fontFamily: 'InterSemiBold', fontSize: 12, color: GOLD, letterSpacing: 0.3 },
});
