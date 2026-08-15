import { useState } from 'react';
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconArrowRight, IconLock, IconPlayerPlayFilled } from '@tabler/icons-react-native';
import { useScrollFade } from '@/components/landing/useScrollFade';

const GOLD = '#D0AE55';

const EPISODES = [
  {
    id: 1,
    badge: 'NYESTE AFSNIT',
    badgeBg: '#1A6B60',
    series: 'PL SHOWET #312',
    title: 'Titel på seneste afsnit af PL Showet',
    desc: 'Vi ser tilbage på weekendens kampe og kigger frem mod næste runde.',
    date: '16. maj 2024',
    duration: '1:02:15',
    image: '/images/app/runde-38-1.jpg',
    premium: false,
  },
  {
    id: 2,
    badge: 'MEDLEMSINDHOLD',
    badgeBg: '#2D0539',
    series: 'TRANSFER SPECIAL',
    title: 'Transfer Special: Sommerens rygter',
    desc: 'Hvem er på vej? Vi gennemgår de varmeste transferrygter.',
    date: '14. maj 2024',
    duration: '58:47',
    image: '/images/app/2025-08-14-transfer-showet.jpeg',
    premium: true,
  },
  {
    id: 3,
    badge: 'MEDLEMSINDHOLD',
    badgeBg: '#2D0539',
    series: 'TAKTISK TAVLE',
    title: 'Taktisk Analyse: Dominans på midten',
    desc: 'Vi dykker ned i de taktiske nøgler fra weekenden.',
    date: '12. maj 2024',
    duration: '45:32',
    image: '/images/app/runde-37.jpg',
    premium: true,
  },
  {
    id: 4,
    badge: 'MEDLEMSINDHOLD',
    badgeBg: '#2D0539',
    series: 'FANPANEL',
    title: 'Fanpanelet: Jeres spørgsmål',
    desc: 'Vi besvarer spørgsmål fra lytterne i denne uge.',
    date: '9. maj 2024',
    duration: '1:11:08',
    image: '/images/app/episode-1.webp',
    premium: true,
  },
];

type Episode = (typeof EPISODES)[0];

const EpisodeCard = ({ ep }: { ep: Episode }) => {
  const [hovered, setHovered] = useState(false);
  return (
  <Pressable
    style={[styles.card, hovered && styles.cardHover]}
    onHoverIn={() => setHovered(true)}
    onHoverOut={() => setHovered(false)}
    onPress={() => router.push('/auth')}
  >
    <View style={styles.imgWrap}>
      <Image source={{ uri: ep.image }} style={styles.img} resizeMode="cover" />
      <View style={styles.imgOverlay} />
      <View style={[styles.badge, { backgroundColor: ep.premium ? GOLD : ep.badgeBg }]}>
        <Text style={[styles.badgeText, ep.premium && styles.badgeTextDark]}>{ep.badge}</Text>
      </View>
      {ep.premium && (
        <View style={styles.lockCorner}>
          <IconLock size={14} color={GOLD} />
        </View>
      )}
      <View style={styles.imgBottom}>
        <View style={styles.playBtn}>
          <IconPlayerPlayFilled size={15} color="#0D0013" />
        </View>
        <View style={styles.durationPill}>
          <Text style={styles.durationText}>{ep.duration}</Text>
        </View>
      </View>
    </View>
    <View style={styles.body}>
      <Text style={styles.series}>{ep.series}</Text>
      <Text style={styles.title} numberOfLines={2}>
        {ep.title}
      </Text>
      <Text style={styles.desc} numberOfLines={2}>
        {ep.desc}
      </Text>
      <Text style={styles.date}>{ep.date}</Text>
    </View>
  </Pressable>
  );
};

export const PodcastSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const headerRef = useScrollFade({ y: 24 });
  const gridRef = useScrollFade({ y: 36, delay: 0.1 });

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <View ref={headerRef} style={styles.header}>
          <Text style={[styles.sectionTitle, isDesktop && styles.sectionTitleDesktop]}>
            NYESTE PODCASTS
          </Text>
          <Pressable onPress={() => router.push('/oplev-podcasts')} style={styles.seeAllRow}>
            <Text style={styles.seeAll}>SE ALLE PODCASTS</Text>
            <IconArrowRight size={13} color="rgba(250,249,251,0.45)" />
          </Pressable>
        </View>

        <View ref={gridRef} style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {EPISODES.map((ep) => (
            <EpisodeCard key={ep.id} ep={ep} />
          ))}
        </View>

        <Pressable style={styles.seeAllBtn} onPress={() => router.push('/oplev-podcasts')}>
          <Text style={styles.seeAllBtnText}>Se alle podcasts</Text>
          <IconArrowRight size={15} color="#0D0013" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#130019',
    paddingVertical: 80,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  sectionTitle: {
    fontFamily: 'Anton',
    fontSize: 24,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
  sectionTitleDesktop: {
    fontSize: 32,
  },
  seeAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seeAll: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: 'rgba(250,249,251,0.45)',
    letterSpacing: 0.8,
  },
  seeAllBtn: {
    alignSelf: 'center',
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    _web: { cursor: 'pointer' as any },
  },
  seeAllBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: '#0D0013',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'column',
    gap: 16,
  },
  gridDesktop: {
    flexDirection: 'row',
    gap: 16,
  },
  card: {
    backgroundColor: '#1A0028',
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    _web: { flex: 1, cursor: 'pointer' as any, transition: 'border-color 0.2s ease' as any },
  },
  cardHover: {
    borderColor: '#F2C94C',
  },
  imgWrap: {
    width: '100%',
    aspectRatio: 16 / 10,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#2D0539',
  },
  img: {
    width: '100%',
    height: '100%',
  },
  imgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  badgeText: {
    fontFamily: 'InterSemiBold',
    fontSize: 9,
    color: '#FAF9FB',
    letterSpacing: 0.8,
  },
  badgeTextDark: {
    color: '#0D0013',
  },
  lockCorner: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(208,174,85,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imgBottom: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {
    fontSize: 12,
    color: '#0D0013',
    marginLeft: 2,
  },
  durationPill: {
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  durationText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: '#FAF9FB',
  },
  body: {
    padding: 16,
    paddingBottom: 20,
  },
  series: {
    fontFamily: 'InterSemiBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.35)',
    letterSpacing: 1.5,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'InterSemiBold',
    fontSize: 15,
    color: '#FAF9FB',
    lineHeight: 22,
    marginBottom: 8,
  },
  desc: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: 'rgba(250,249,251,0.45)',
    lineHeight: 20,
    marginBottom: 12,
  },
  date: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(250,249,251,0.28)',
  },
});
