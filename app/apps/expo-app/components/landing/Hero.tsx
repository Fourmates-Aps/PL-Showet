import { useRef } from 'react';
import { Image, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useMountAnim } from '@/components/landing/useMountAnim';

const HERO_BG = require('@/assets/images/welcome.jpg');

export const Hero = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const titleRef = useRef<any>(null);
  const subRef = useRef<any>(null);
  const ctaRef = useRef<any>(null);

  useMountAnim([titleRef, subRef, ctaRef], { y: 20, stagger: 0.12 });

  // ── Mobile: matchday-poster hero ─────────────────────
  // The hosts photo IS the hero (a podcast's people are its product), full-bleed
  // with content anchored to the bottom over a strong ink gradient — faces stay
  // clear up top, text reads on the dark base. Signature: an "on-air" gold dot
  // + weekly-cadence kicker, the one true fact the headline omits.
  if (!isDesktop) {
    return (
      <View style={styles.container}>
        <View style={styles.bgColor} />
        <Image source={{ uri: '/images/app/pls-hosts.png' }} style={styles.posterImg} resizeMode="cover" />
        <View style={styles.posterScrim} />

        <View style={styles.posterContent}>
          <View ref={titleRef}>
            <View style={styles.kickerRow}>
              <View style={styles.onAirDot} />
              <Text style={styles.kicker}>NYT AFSNIT HVER UGE</Text>
            </View>
            <Text style={styles.posterHeadline}>
              Velkommen til det danske{' '}
              <Text style={styles.headlineGold}>Premier League-klubhus!</Text>
            </Text>
          </View>

          <Text ref={subRef} style={styles.posterSub}>
            Ugentlige analyser på lyd & video, fanperspektiver, events & meget mere — samlet ét sted.
          </Text>

          <View ref={ctaRef} style={styles.posterCtaCol}>
            <Pressable style={styles.posterPrimaryBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.primaryBtnText}>Bliv medlem</Text>
            </Pressable>
            <Pressable style={styles.posterGhostBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.ghostBtnText}>Login</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // ── Desktop: split layout (text left, full-height photo right) ──
  return (
    <View style={[styles.container, styles.containerDesktop]}>
      {/* Dark purple background */}
      <View style={styles.bgColor} />
      {/* Subtle background texture */}
      <Image source={HERO_BG} style={styles.bgTexture} resizeMode="cover" />
      <View style={styles.bgOverlay} />

      {/* Two-column layout */}
      <View style={[styles.layout, styles.layoutDesktop]}>
        {/* LEFT: text */}
        <View style={[styles.leftCol, styles.leftColDesktop]}>
          <View ref={titleRef}>
            <Text style={[styles.headline, styles.headlineDesktop]}>
              Velkommen til det danske{' '}
              <Text style={styles.headlineGold}>Premier League-klubhus!</Text>
            </Text>
          </View>

          <Text ref={subRef} style={[styles.sub, styles.subDesktop]}>
            PL Showet er for dig, der lever og ånder for engelsk fodbold. Vi giver dig ugentlige
            analyser på lyd & video, fanperspektiver, underholdning, events & meget mere. Få adgang
            til det hele, som medlem!
          </Text>

          <View ref={ctaRef} style={[styles.ctaRow, styles.ctaRowDesktop]}>
            <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.primaryBtnText}>Bliv medlem</Text>
            </Pressable>
            <Pressable style={styles.ghostBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.ghostBtnText}>Login</Text>
            </Pressable>
          </View>
        </View>

        {/* RIGHT: photo — fills full height */}
        <View style={styles.rightCol}>
          <Image source={{ uri: '/images/app/pls-hosts.png' }} style={styles.rightImg} resizeMode="cover" />
          {/* Gradient fade: image blends into the dark left side */}
          {Platform.OS === 'web' && <View style={styles.rightFade} />}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0D0013',
    // Mobile: the poster fills the first screen under announcement (40) + nav
    // (68). svh tracks the real viewport as mobile browser chrome collapses.
    _web: { minHeight: 'calc(100svh - 108px)' as any },
    minHeight: 560,
  },
  containerDesktop: {
    // Fill exactly the remaining viewport after announcement (40px) + nav (68px).
    _web: { minHeight: 'calc(100vh - 108px)' as any },
    minHeight: 560,
  },
  bgColor: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0D0013',
  },
  bgTexture: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    opacity: 0.08,
  },
  bgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Radial-ish gradient effect via a semi-transparent purple
    backgroundColor: 'rgba(13,0,19,0.6)',
  },

  // ── Layout ──────────────────────────────────────────
  layout: {
    position: 'relative',
    zIndex: 2,
    flexDirection: 'column',
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 32,
    justifyContent: 'center',
  },
  layoutDesktop: {
    _web: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'stretch',
      paddingHorizontal: 0,
      paddingTop: 0,
      paddingBottom: 0,
      height: '100%' as any,
      minHeight: 'inherit' as any,
    },
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  // ── Left column ──────────────────────────────────────
  leftCol: {
    justifyContent: 'center',
  },
  leftColDesktop: {
    _web: {
      width: '52%' as any,
      flexShrink: 0,
      paddingLeft: '7%' as any,
      paddingRight: 48,
      paddingTop: 80,
      paddingBottom: 80,
    },
  },

  // ── Headline ─────────────────────────────────────────
  headline: {
    fontFamily: 'Anton',
    fontSize: 30,
    color: '#FAF9FB',
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  headlineDesktop: {
    fontSize: 46,
    lineHeight: 52,
    letterSpacing: -0.8,
  },
  h2Row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  headlineGold: {
    color: '#D0AE55',
  },

  // ── Sub ──────────────────────────────────────────────
  sub: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 26,
    marginTop: 22,
    marginBottom: 36,
    maxWidth: 480,
  },
  subDesktop: {
    fontSize: 16,
    lineHeight: 28,
  },

  // ── CTA ──────────────────────────────────────────────
  ctaRow: {
    flexDirection: 'column',
    gap: 12,
    alignSelf: 'flex-start',
  },
  ctaRowDesktop: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  primaryBtn: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: '#0D0013',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  ghostBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: 'rgba(250,249,251,0.65)',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // ── Right column: full-height photo ──────────────────
  rightCol: {
    _web: {
      position: 'relative' as any,
      flex: 1,
      overflow: 'hidden' as any,
    },
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  rightImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  // Left-to-right gradient fade so photo bleeds into the dark bg
  rightFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    _web: {
      width: '45%' as any,
      background: 'linear-gradient(to right, #0D0013 0%, rgba(13,0,19,0.5) 60%, transparent 100%)' as any,
    },
  },

  // ── Mobile: matchday-poster hero ─────────────────────
  posterImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    // Bias toward the top so the hosts' faces sit in the visible upper band.
    _web: { objectPosition: '50% 18%' as any },
  },
  // Bottom-heavy ink gradient: dark base for the text, faces stay legible up top.
  posterScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13,0,19,0.45)',
    _web: {
      background:
        'linear-gradient(to top, #0D0013 0%, #0D0013 16%, rgba(13,0,19,0.72) 44%, rgba(13,0,19,0.28) 70%, rgba(13,0,19,0.18) 100%)' as any,
    },
  },
  posterContent: {
    position: 'relative',
    zIndex: 2,
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 44,
  },
  // Signature: an "on-air" status dot — a podcast is on air, refreshed weekly.
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 16,
  },
  onAirDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D0AE55',
    _web: { boxShadow: '0 0 0 4px rgba(208,174,85,0.18)' as any },
  },
  kicker: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    letterSpacing: 2.5,
    color: '#D0AE55',
  },
  posterHeadline: {
    fontFamily: 'Anton',
    fontSize: 36,
    lineHeight: 40,
    color: '#FAF9FB',
    letterSpacing: -0.6,
  },
  posterSub: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 24,
    color: 'rgba(250,249,251,0.72)',
    marginTop: 16,
    marginBottom: 30,
    maxWidth: 460,
  },
  posterCtaCol: {
    gap: 12,
  },
  posterPrimaryBtn: {
    backgroundColor: '#D0AE55',
    borderRadius: 4,
    paddingVertical: 16,
    alignItems: 'center',
  },
  posterGhostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
});
