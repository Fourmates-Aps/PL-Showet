import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useMountAnim } from '@/components/landing/useMountAnim';

const HERO_IMAGE = require('@/assets/images/welcome.jpg');

const PHRASES = ['er bedre her.', 'er dit fællesskab.', 'er din passion.'];

const useTypewriter = () => {
  const [text, setText] = useState('');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [cursor, setCursor] = useState(true);
  const [started, setStarted] = useState(false);

  // Cursor blink — always active
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const id = setInterval(() => setCursor((v) => !v), 530);
    return () => clearInterval(id);
  }, []);

  // Delay start until mount animation settles
  useEffect(() => {
    if (Platform.OS !== 'web') {
      setText(PHRASES[0]);
      return;
    }
    const t = setTimeout(() => setStarted(true), 1050);
    return () => clearTimeout(t);
  }, []);

  // Typewriter loop
  useEffect(() => {
    if (!started) return;
    const phrase = PHRASES[phraseIdx];
    let t: ReturnType<typeof setTimeout>;

    if (!deleting) {
      if (text.length < phrase.length) {
        t = setTimeout(() => setText(phrase.slice(0, text.length + 1)), 72);
      } else {
        t = setTimeout(() => setDeleting(true), 2400);
      }
    } else {
      if (text.length > 0) {
        t = setTimeout(() => setText(text.slice(0, -1)), 36);
      } else {
        setDeleting(false);
        setPhraseIdx((i) => (i + 1) % PHRASES.length);
      }
    }

    return () => clearTimeout(t);
  }, [started, text, deleting, phraseIdx]);

  return { text, cursor, started };
};

export const Hero = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { text, cursor, started } = useTypewriter();

  const ruleRef = useRef<any>(null);
  const headlineRef = useRef<any>(null);
  const subheadRef = useRef<any>(null);
  const ctaRef = useRef<any>(null);

  useMountAnim([ruleRef, headlineRef, subheadRef, ctaRef]);

  return (
    <View style={styles.container}>
      <Image source={HERO_IMAGE} style={styles.image} resizeMode="cover" />
      <View style={styles.overlay} />
      <View style={styles.content}>
        <View ref={ruleRef} style={styles.rule} />

        {/* Headline block: static first line + animated second line */}
        <View ref={headlineRef} style={styles.headlineBlock}>
          <Text style={[styles.headline, isDesktop && styles.headlineDesktop]}>
            Premier League
          </Text>
          <View style={styles.typewriterRow}>
            <Text style={[styles.headline, styles.headlineLine2, isDesktop && styles.headlineDesktop]}>
              {text}
            </Text>
            {Platform.OS === 'web' && (
              <Text
                style={[
                  styles.headline,
                  styles.cursorChar,
                  isDesktop && styles.headlineDesktop,
                  { opacity: cursor ? 1 : 0 },
                ]}
              >
                |
              </Text>
            )}
          </View>
        </View>

        <Text ref={subheadRef} style={[styles.subheadline, isDesktop && styles.subheadlineDesktop]}>
          Podcast, tipspil og præmier — uge for uge.
        </Text>

        <View ref={ctaRef} style={[styles.ctaRow, isDesktop && styles.ctaRowDesktop]}>
          <Pressable
            style={styles.primaryButton}
            onPress={() => Linking.openURL('https://apps.apple.com/dk/app/pl-showet/id6736819030')}
          >
            <Text style={styles.primaryButtonText}>Download appen</Text>
          </Pressable>
          <Pressable style={styles.ghostButton} onPress={() => router.push('/auth')}>
            <Text style={styles.ghostButtonText}>Bliv medlem på web</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.scrollHint}>
        <View style={styles.scrollLine} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'flex-end',
    _web: { height: '100vh' as any },
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.82)',
  },
  content: {
    position: 'relative',
    zIndex: 2,
    paddingHorizontal: 28,
    paddingBottom: 88,
    paddingTop: 140,
    _web: {
      maxWidth: 1100,
      marginHorizontal: 'auto' as any,
      paddingHorizontal: 60,
      paddingBottom: 128,
      width: '100%',
    },
  },
  rule: {
    width: 36,
    height: 2,
    backgroundColor: '#DFB50C',
    marginBottom: 32,
  },
  headlineBlock: {
    marginBottom: 28,
  },
  typewriterRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  headline: {
    fontFamily: 'GoboldBold',
    fontSize: 48,
    color: '#FAF9FB',
    lineHeight: 54,
    letterSpacing: -0.5,
  },
  headlineLine2: {
    // keeps inline so cursor sits flush after last char
  },
  cursorChar: {
    color: '#DFB50C',
    marginLeft: 2,
  },
  headlineDesktop: {
    fontSize: 100,
    lineHeight: 104,
    letterSpacing: -2,
    maxWidth: 820,
  },
  subheadline: {
    fontFamily: 'Lato',
    fontSize: 15,
    color: 'rgba(250,249,251,0.45)',
    marginBottom: 52,
    maxWidth: 360,
    lineHeight: 24,
    letterSpacing: 0.2,
  },
  subheadlineDesktop: {
    fontSize: 17,
    lineHeight: 28,
    maxWidth: 420,
  },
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
  primaryButton: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontFamily: 'LatoBold',
    color: '#0D0013',
    fontSize: 14,
    letterSpacing: 0.8,
  },
  ghostButton: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 3,
  },
  ghostButtonText: {
    fontFamily: 'Lato',
    color: 'rgba(250,249,251,0.55)',
    fontSize: 14,
    letterSpacing: 0.3,
  },
  scrollHint: {
    position: 'absolute',
    bottom: 36,
    right: 60,
    zIndex: 2,
    alignItems: 'center',
    gap: 8,
    _web: { display: 'flex' as any },
  },
  scrollLine: {
    width: 1,
    height: 56,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
});
