import { useProfile, useUserProfileId } from '@/api/profile';
import { useFixturesLifetimeStats } from '@/api/fixtures';
import { Avatar } from '@/components/Avatar';
import { CompetitionBar } from '@/components/landing/CompetitionBar';
import { clubs } from '@/types/club';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import Svg, { Circle } from 'react-native-svg';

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
        stroke="#DFB50C"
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

export default function AccountDashboard() {
  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);
  const { data: stats } = useFixturesLifetimeStats(userId ?? null);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const club = profile?.fan_of ? clubs[profile.fan_of as keyof typeof clubs] : null;
  const gradientColors = (club?.colors.background ?? ['#2D0539', '#1A0028']) as [string, string, ...string[]];

  const displayName = profile?.public_name ?? 'Bruger';

  const memberId = profile?.id
    ? 'PLS-2026-' + String(parseInt(profile.id.replace(/-/g, '').slice(-7), 16) % 99999).padStart(5, '0')
    : '—';

  const validSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('da-DK', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—';

  const submissionCount = stats?.submissions ?? 0;
  const correctOutcomes = stats?.correct_outcomes ?? 0;
  const pct = submissionCount > 0 ? Math.round((correctOutcomes / submissionCount) * 100) : 0;
  const points = stats?.points ?? 0;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {/* Club-color gradient cover */}
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cover}
      >
        <View style={[styles.coverInner, isDesktop && styles.coverInnerDesktop]}>
          <Avatar profile={profile ?? null} size="xxl" />
          <View style={styles.coverText}>
            <Text style={styles.coverGreeting}>Hej {displayName}!</Text>
            <Text style={styles.coverSub}>Velkommen til dit PL Showet medlemsområde</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Dashboard content */}
      <View style={[styles.main, isDesktop && styles.mainDesktop]}>
        {/* Row 1: Membership Card + Widget buttons */}
        <View style={[styles.row, isDesktop && styles.rowDesktop]}>
          {/* Digital Membership Card */}
          <View style={[styles.memberCard, isDesktop && styles.memberCardDesktop]}>
            {/* Card header with club gradient */}
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.memberCardHeader}
            >
              <Text style={styles.memberCardHeaderTitle}>PL SHOWET</Text>
              <View style={styles.clubBadge}>
                <Text style={styles.clubBadgeText}>{profile?.fan_of ?? '—'}</Text>
              </View>
            </LinearGradient>

            {/* Card body */}
            <View style={styles.memberCardBody}>
              <View style={styles.memberCardTop}>
                <Avatar profile={profile ?? null} size="xxl" />
                <View style={styles.memberCardInfo}>
                  <Text style={styles.memberCardName}>{displayName.toUpperCase()}</Text>
                  <Text style={styles.memberCardClub}>
                    {club?.longName ?? ''}{club ? ' Fan' : ''}
                  </Text>
                  <View
                    style={[
                      styles.tierPill,
                      profile?.is_member
                        ? styles.tierPillPremium
                        : styles.tierPillFree,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tierPillText,
                        profile?.is_member
                          ? styles.tierPillTextPremium
                          : styles.tierPillTextFree,
                      ]}
                    >
                      {profile?.is_member ? 'PREMIUM' : 'GRATIS'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.memberCardDivider} />

              <View style={styles.memberCardDetails}>
                <View style={styles.memberCardDetailRow}>
                  <Text style={styles.detailLabel}>MEDLEMSNR.</Text>
                  <Text style={styles.detailValue}>{memberId}</Text>
                </View>
                <View style={styles.memberCardDetailRow}>
                  <Text style={styles.detailLabel}>GYLDIG SIDEN</Text>
                  <Text style={styles.detailValue}>{validSince}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Widget buttons: Rabatkoder + Lottomaskine */}
          <View style={[styles.widgetCol, isDesktop && styles.widgetColDesktop]}>
            <Pressable style={styles.widgetBtn} onPress={() => router.push('/settings' as any)}>
              <Text style={styles.widgetEmoji}>🏷️</Text>
              <View style={styles.widgetBtnText}>
                <Text style={styles.widgetBtnTitle}>RABATKODER</Text>
                <Text style={styles.widgetBtnSub}>{'Se dine eksklusive\nmedlemsrabatter'}</Text>
              </View>
              <Text style={styles.widgetArrow}>›</Text>
            </Pressable>
            <Pressable style={styles.widgetBtn} onPress={() => router.push('/settings' as any)}>
              <Text style={styles.widgetEmoji}>🎰</Text>
              <View style={styles.widgetBtnText}>
                <Text style={styles.widgetBtnTitle}>LOTTOMASKINE</Text>
                <Text style={styles.widgetBtnSub}>{'Prøv lykken og vind\npræmier hver uge'}</Text>
              </View>
              <Text style={styles.widgetArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        {/* Row 2: Subscription + Fixtures status */}
        <View style={[styles.row, isDesktop && styles.rowDesktop]}>
          {/* Dit Abonnement */}
          <View style={[styles.card, isDesktop && styles.halfCard]}>
            <Text style={styles.cardSectionLabel}>DIT ABONNEMENT</Text>
            <View style={styles.subStatusRow}>
              <View style={profile?.is_member ? styles.subBadgePremium : styles.subBadgeFree}>
                <Text style={profile?.is_member ? styles.subBadgePremiumText : styles.subBadgeFreeText}>
                  {profile?.is_member ? '⭐  PREMIUM' : 'GRATIS'}
                </Text>
              </View>
            </View>
            <View style={styles.subRow}>
              <Text style={styles.subRowLabel}>Status</Text>
              <Text style={styles.subRowValue}>{profile?.is_member ? 'Aktiv' : 'Inaktiv'}</Text>
            </View>
            <View style={styles.subRow}>
              <Text style={styles.subRowLabel}>Betaling</Text>
              <Text style={styles.subRowValue}>—</Text>
            </View>
            <View style={styles.subRow}>
              <Text style={styles.subRowLabel}>Næste forfald</Text>
              <Text style={styles.subRowValue}>—</Text>
            </View>
            <View style={styles.cardActions}>
              <Pressable style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>
                  {profile?.is_member ? 'ADMINISTRER ABONNEMENT' : 'BLIV PREMIUM MEDLEM'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Din Fixtures Status */}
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
            <Pressable style={styles.ghostBtn} onPress={() => router.push('/(protected)/(tabs)/fixtures' as any)}>
              <Text style={styles.ghostBtnText}>SE ALLE POINT →</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <CompetitionBar />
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

  // ─── Cover ────────────────────────────────────────────
  cover: {
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  coverInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  coverInnerDesktop: {
    _web: {
      maxWidth: 1200,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
  },
  coverText: {
    flex: 1,
  },
  coverGreeting: {
    fontFamily: 'GoboldBold',
    fontSize: 32,
    color: '#FAF9FB',
    letterSpacing: -0.5,
  },
  coverSub: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 5,
  },

  // ─── Main layout ──────────────────────────────────────
  main: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 20,
    gap: 20,
  },
  mainDesktop: {
    _web: {
      maxWidth: 1200,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },

  row: {
    flexDirection: 'column',
    gap: 16,
  },
  rowDesktop: {
    _web: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 20,
    },
    flexDirection: 'row',
  },

  // ─── Base card ────────────────────────────────────────
  card: {
    backgroundColor: '#130019',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 24,
  },
  halfCard: {
    _web: { flex: 1 },
    flex: 1,
  },
  cardSectionLabel: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.35)',
    letterSpacing: 2,
    marginBottom: 18,
  },

  // ─── Membership Card ──────────────────────────────────
  memberCard: {
    backgroundColor: '#130019',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
  },
  memberCardDesktop: {
    _web: { width: '52%' as any, flexShrink: 0 },
  },
  memberCardHeader: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memberCardHeaderTitle: {
    fontFamily: 'GoboldBold',
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 2.5,
  },
  clubBadge: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  clubBadgeText: {
    fontFamily: 'LatoBold',
    fontSize: 11,
    color: '#FAF9FB',
    letterSpacing: 1,
  },
  memberCardBody: {
    padding: 20,
  },
  memberCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginBottom: 20,
  },
  memberCardInfo: {
    flex: 1,
    gap: 7,
  },
  memberCardName: {
    fontFamily: 'GoboldBold',
    fontSize: 17,
    color: '#FAF9FB',
    letterSpacing: 0.5,
  },
  memberCardClub: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(250,249,251,0.5)',
  },
  tierPill: {
    alignSelf: 'flex-start',
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tierPillPremium: {
    backgroundColor: 'rgba(223,181,12,0.18)',
  },
  tierPillFree: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  tierPillText: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    letterSpacing: 1,
  },
  tierPillTextPremium: {
    color: '#DFB50C',
  },
  tierPillTextFree: {
    color: 'rgba(250,249,251,0.4)',
  },
  memberCardDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginBottom: 16,
  },
  memberCardDetails: {
    gap: 11,
  },
  memberCardDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.28)',
    letterSpacing: 1.5,
  },
  detailValue: {
    fontFamily: 'LatoBold',
    fontSize: 12,
    color: '#FAF9FB',
    letterSpacing: 0.5,
  },

  // ─── Widget buttons ───────────────────────────────────
  widgetCol: {
    gap: 12,
    flex: 1,
  },
  widgetColDesktop: {
    _web: { flex: 1 },
  },
  widgetBtn: {
    flex: 1,
    backgroundColor: '#130019',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  widgetEmoji: {
    fontSize: 26,
  },
  widgetBtnText: {
    flex: 1,
  },
  widgetBtnTitle: {
    fontFamily: 'LatoBold',
    fontSize: 12,
    color: '#FAF9FB',
    letterSpacing: 1,
    marginBottom: 5,
  },
  widgetBtnSub: {
    fontFamily: 'Lato',
    fontSize: 11,
    color: 'rgba(250,249,251,0.4)',
    lineHeight: 17,
  },
  widgetArrow: {
    fontFamily: 'LatoBold',
    fontSize: 20,
    color: 'rgba(250,249,251,0.25)',
  },

  // ─── Subscription card ────────────────────────────────
  subStatusRow: {
    marginBottom: 20,
  },
  subBadgePremium: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(223,181,12,0.15)',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  subBadgePremiumText: {
    fontFamily: 'LatoBold',
    fontSize: 10,
    color: '#DFB50C',
    letterSpacing: 1,
  },
  subBadgeFree: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  subBadgeFreeText: {
    fontFamily: 'LatoBold',
    fontSize: 10,
    color: 'rgba(250,249,251,0.4)',
    letterSpacing: 1,
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  subRowLabel: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(250,249,251,0.45)',
  },
  subRowValue: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: '#FAF9FB',
  },
  cardActions: {
    marginTop: 22,
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'LatoBold',
    fontSize: 11,
    color: '#0D0013',
    letterSpacing: 1,
  },

  // ─── Fixtures status card ─────────────────────────────
  fixturesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    marginBottom: 24,
  },
  progressWrap: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctLabel: {
    position: 'absolute',
    fontFamily: 'GoboldBold',
    fontSize: 16,
    color: '#FAF9FB',
    textAlign: 'center',
  },
  fixturesStats: {
    flex: 1,
    gap: 0,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingVertical: 8,
  },
  statDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  statVal: {
    fontFamily: 'GoboldBold',
    fontSize: 20,
    color: '#FAF9FB',
  },
  statDesc: {
    fontFamily: 'Lato',
    fontSize: 11,
    color: 'rgba(250,249,251,0.4)',
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 3,
    paddingVertical: 11,
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
    alignItems: 'center',
  },
  ghostBtnText: {
    fontFamily: 'LatoBold',
    fontSize: 10,
    color: 'rgba(250,249,251,0.6)',
    letterSpacing: 0.5,
  },
});
