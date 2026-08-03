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

  return (
    <View style={styles.container}>
      {/* Dark purple background */}
      <View style={styles.bgColor} />
      {/* Subtle background texture */}
      <Image source={HERO_BG} style={styles.bgTexture} resizeMode="cover" />
      <View style={styles.bgOverlay} />

      {/* Two-column layout */}
      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        {/* LEFT: text */}
        <View style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
          <View ref={titleRef}>
            <Text style={[styles.headline, isDesktop && styles.headlineDesktop]}>
              Velkommen til det danske{' '}
              <Text style={styles.headlineGold}>Premier League-klubhus!</Text>
            </Text>
          </View>

          <Text ref={subRef} style={[styles.sub, isDesktop && styles.subDesktop]}>
            PL Showet er for dig, der lever og ånder for engelsk fodbold. Vi giver dig ugentlige
            analyser på lyd & video, fanperspektiver, underholdning, events & meget mere. Få adgang
            til det hele, som medlem!
          </Text>

          <View ref={ctaRef} style={[styles.ctaRow, isDesktop && styles.ctaRowDesktop]}>
            <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.primaryBtnText}>Bliv medlem</Text>
            </Pressable>
            <Pressable style={styles.ghostBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.ghostBtnText}>Login</Text>
            </Pressable>
          </View>
        </View>

        {/* RIGHT: photo — only on desktop, fills full height */}
        {isDesktop && (
          <View style={styles.rightCol}>
            <Image
              source={{ uri: '/images/app/pls-hosts.png' }}
              style={styles.rightImg}
              resizeMode="cover"
            />
            {/* Gradient fade: image blends into the dark left side */}
            {Platform.OS === 'web' && <View style={styles.rightFade} />}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0D0013',
    // On web: fill exactly the remaining viewport after announcement (40px) + nav (68px)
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
    flex: 1,
    flexDirection: 'column',
    paddingHorizontal: 28,
    paddingTop: 60,
    paddingBottom: 60,
    justifyContent: 'center',
  },
  layoutDesktop: {
    _web: {
      flexDirection: 'row',
      alignItems: 'stretch',
      paddingHorizontal: 0,
      paddingTop: 0,
      paddingBottom: 0,
      height: '100%' as any,
      minHeight: 'inherit' as any,
    },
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
});
