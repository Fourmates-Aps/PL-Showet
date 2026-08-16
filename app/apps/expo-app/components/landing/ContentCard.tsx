import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconHeadphones, IconLock, IconPlayerPlayFilled, IconVideo } from '@tabler/icons-react-native';
import { Episode } from '@/types/Content';
import { formatTime } from '@/utils/formatTime';

const GOLD = '#D0AE55';

const goToAuth = () => router.push('/auth');

/** An episode is "video" when it is video-typed or carries a video track. */
const hasVideo = (item: Episode) => item.content_type === 'Video' || !!item.video_playback_id;

const artworkFor = (item: Episode): string | undefined => {
  if (item.image) return item.image;
  const id = item.content_type === 'Video' ? item.video_playback_id : item.playback_id;
  // Width-capped so the browser decodes a small image, not the full-res original —
  // decoding many full-size thumbnails at once OOM-crashed iOS Safari.
  return id ? `https://image.mux.com/${id}/thumbnail.jpg?width=640` : undefined;
};

const dateLabel = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('da-DK', { day: 'numeric', month: 'short', year: 'numeric' });
};

const seriesLabel = (item: Episode) =>
  item.tag ?? (item.content_type === 'Video' ? 'VIDEO' : 'PODCAST');

export const ContentCard = ({ item, onPress }: { item: Episode; onPress?: (item: Episode) => void }) => {
  const artwork = artworkFor(item);
  const isVideo = hasVideo(item);
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      style={[styles.card, hovered && styles.cardHover]}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => (onPress ? onPress(item) : goToAuth())}
    >
      <View style={styles.imgWrap}>
        {artwork ? (
          <Image source={{ uri: artwork }} style={styles.img} resizeMode="cover" />
        ) : (
          <View style={styles.imgFallback} />
        )}
        <View style={styles.imgOverlay} />

        <View style={[styles.badge, item.premium ? styles.badgePremium : styles.badgeDefault]}>
          <Text style={[styles.badgeText, item.premium && styles.badgeTextDark]}>
            {item.premium ? 'MEDLEMSINDHOLD' : seriesLabel(item)}
          </Text>
        </View>

        {/* Gold-ringed lock corner for premium content — matches the landing
            page's podcast cards (components/landing/PodcastSection.tsx). */}
        {item.premium && (
          <View style={styles.lockCorner}>
            <IconLock size={14} color={GOLD} />
          </View>
        )}

        <View style={styles.imgBottom}>
          <View style={styles.playBtn}>
            <IconPlayerPlayFilled size={15} color="#0D0013" />
          </View>
          <View style={styles.metaRow}>
            {/* Format badge (audio vs. video) lives in the bottom row so the
                top-right corner is free for the premium lock. */}
            <View style={styles.formatBadge}>
              {isVideo ? <IconVideo size={12} color="#FAF9FB" /> : <IconHeadphones size={12} color="#FAF9FB" />}
              <Text style={styles.formatBadgeText}>{isVideo ? 'VIDEO' : 'LYD'}</Text>
            </View>
            {item.duration > 0 && (
              <View style={styles.durationPill}>
                <Text style={styles.durationText}>{formatTime(item.duration)}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.series}>{seriesLabel(item)}</Text>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        {!!item.description && (
          <Text style={styles.desc} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <Text style={styles.date}>{dateLabel(item.created_at)}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A0028',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    _web: { cursor: 'pointer' as any, transition: 'border-color 0.2s ease' as any },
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
  imgFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#2D0539',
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
  badgeDefault: {
    backgroundColor: '#1A6B60',
  },
  badgePremium: {
    backgroundColor: GOLD,
  },
  badgeText: {
    fontFamily: 'InterBold',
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
  formatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 7,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  formatBadgeText: {
    fontFamily: 'InterBold',
    fontSize: 9,
    color: '#FAF9FB',
    letterSpacing: 0.8,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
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
