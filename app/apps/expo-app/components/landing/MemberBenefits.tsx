import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import {
  IconAdOff,
  IconBallFootball,
  IconHeadphones,
  IconPlane,
  IconTrophy,
} from '@tabler/icons-react-native';
import { useScrollFade } from '@/components/landing/useScrollFade';

const BENEFITS = [
  {
    Icon: IconHeadphones,
    label: 'EKSKLUSIVE PODCASTS',
    desc: 'Flere ugentlige afsnit kun for medlemmer.',
  },
  {
    Icon: IconTrophy,
    label: 'KONKURRENCER HVER UGE',
    desc: 'Vind fede præmier fra Premier League.',
  },
  {
    Icon: IconBallFootball,
    label: 'FIXTURES GÆTTESPIL',
    desc: 'Dyst mod andre fans i vores gættespil.',
  },
  {
    Icon: IconPlane,
    label: 'REJSER MED RABAT',
    desc: 'Op til 10% rabat på fodboldrejser.',
  },
  {
    Icon: IconAdOff,
    label: 'INGEN REKLAMER',
    desc: 'Nyd indholdet uden forstyrrelser.',
  },
];

export const MemberBenefits = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const leftRef = useScrollFade({ y: 32 });
  const rightRef = useScrollFade({ y: 32, delay: 0.12 });

  return (
    <View style={styles.container}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* Left */}
        <View ref={leftRef} style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
          <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
            {'BLIV MEDLEM\nOG FÅ EKSKLUSIVE\n'}
            <Text style={styles.headingGold}>FORDELE</Text>
          </Text>
          <Pressable style={styles.cta} onPress={() => router.push('/auth')}>
            <Text style={styles.ctaText}>SE ALLE FORDELE</Text>
          </Pressable>
        </View>

        {/* Benefit cards */}
        <View ref={rightRef} style={[styles.cards, isDesktop && styles.cardsDesktop]}>
          {BENEFITS.map((b) => (
            <View key={b.label} style={[styles.card, isDesktop && styles.cardDesktop]}>
              <View style={styles.cardIcon}>
                <b.Icon size={26} color="#DFB50C" />
              </View>
              <Text style={styles.cardLabel}>{b.label}</Text>
              <Text style={styles.cardDesc}>{b.desc}</Text>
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
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    flexDirection: 'column',
    gap: 40,
  },
  innerDesktop: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 60,
    },
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftCol: {},
  leftColDesktop: {
    _web: { width: 240, flexShrink: 0 },
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 26,
    color: '#FAF9FB',
    lineHeight: 34,
    marginBottom: 28,
  },
  headingDesktop: {
    fontSize: 30,
    lineHeight: 38,
  },
  headingGold: {
    color: '#DFB50C',
  },
  cta: {
    borderWidth: 1,
    borderColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
  },
  ctaText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 1,
  },
  cards: {
    flexDirection: 'column',
    gap: 10,
    flex: 1,
  },
  cardsDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  card: {
    backgroundColor: '#130019',
    borderRadius: 4,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  cardDesktop: {
    flex: 1,
    minWidth: 0,
  },
  cardIcon: {
    fontSize: 26,
    marginBottom: 10,
  },
  cardLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 9,
    color: '#DFB50C',
    letterSpacing: 1.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  cardDesc: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 19,
  },
});
