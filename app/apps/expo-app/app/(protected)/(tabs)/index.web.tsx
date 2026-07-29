import { useContent } from '@/api/content';
import { useMediaPlayer } from '@/components/mediaPlayer/useMediaPlayer';
import { Collection, Episode, TimelineContent } from '@/types/Content';
import { formatTime } from '@/utils/formatTime';
import { useEffect } from 'react';
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

// ── Type helpers ──────────────────────────────────────────
const isEpisode = (item: TimelineContent): item is Episode =>
  'playback_id' in item && !('episodes' in item);

const isCollection = (item: TimelineContent): item is Collection =>
  'episodes' in item;

const getThumbnail = (item: Episode | Collection): string => {
  if (isCollection(item)) {
    const ep = item.episodes[0];
    if (!ep) return '';
    return (ep.image ?? `https://image.mux.com/${ep.playback_id}/thumbnail.png?time=0`) as string;
  }
  return (item.image ?? `https://image.mux.com/${item.playback_id}/thumbnail.png?time=0`) as string;
};

const getTitle = (item: Episode | Collection): string =>
  isCollection(item) ? (item.data.name ?? '') : (item.title ?? '');

const getDescription = (item: Episode | Collection): string =>
  isCollection(item) ? (item.data.description ?? '') : (item.description ?? '');

const getFormattedDuration = (item: Episode | Collection): string | null => {
  if (isCollection(item)) return null;
  return formatTime(item.duration);
};

const getIsPremium = (item: Episode | Collection): boolean =>
  isCollection(item) ? item.episodes.some((e) => e.premium) : item.premium;

const getOverline = (item: Episode | Collection): string | null => {
  if (isCollection(item)) return null;
  if (item.tag) return item.tag.toUpperCase();
  if (item.episode != null) return `EP. ${item.episode}`;
  return null;
};

// ── Component ─────────────────────────────────────────────
export default function HomeFeed() {
  const { data: rawItems = [], isLoading } = useContent();
  const mediaPlayer = useMediaPlayer();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const el = document.createElement('style');
    el.setAttribute('data-pls-home', '');
    el.textContent = `
      @keyframes plsPulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(223,181,12,0.5); }
        55% { box-shadow: 0 0 0 16px rgba(223,181,12,0); }
      }
    `;
    document.head.appendChild(el);
    return () => { document.querySelector('style[data-pls-home]')?.remove(); };
  }, []);

  const contentItems = rawItems.filter(
    (item) => isEpisode(item) || isCollection(item),
  ) as (Episode | Collection)[];

  const [hero, ...rest] = contentItems;

  const handlePlay = (item: Episode | Collection) => {
    if (isEpisode(item)) {
      mediaPlayer.load(item);
    } else if (item.episodes[0]) {
      mediaPlayer.load(item.episodes[0]);
    }
  };

  if (isLoading || !hero) return <View style={styles.page} />;

  const heroThumb = getThumbnail(hero);
  const heroTitle = getTitle(hero);
  const heroDesc = getDescription(hero);
  const heroDur = getFormattedDuration(hero);
  const heroOverline = getOverline(hero) ?? 'SENESTE AFSNIT';

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>

      {/* ── Hero ─────────────────────────────────────────── */}
      {isDesktop ? (
        <View style={styles.heroDesktopWrap}>
          {/* Left: image panel */}
          <View style={styles.heroPanelImage}>
            {!!heroThumb && (
              <Image source={{ uri: heroThumb }} style={styles.heroBg} resizeMode="cover" />
            )}
            <View style={styles.heroEdgeFade} />
          </View>
          {/* Right: editorial panel */}
          <View style={styles.heroPanelText}>
            <Text style={styles.heroOverline}>{heroOverline}</Text>
            <Text style={styles.heroTitleDesktop} numberOfLines={4}>
              {heroTitle}
            </Text>
            {!!heroDesc && (
              <Text style={styles.heroDescDesktop} numberOfLines={3}>
                {heroDesc}
              </Text>
            )}
            <Pressable style={styles.playBtnRow} onPress={() => handlePlay(hero)}>
              <View style={styles.playCircle}>
                <Text style={styles.playArrow}>▶</Text>
              </View>
              <View>
                <Text style={styles.playLabel}>Afspil</Text>
                {!!heroDur && <Text style={styles.playDurationSub}>{heroDur}</Text>}
              </View>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.heroMobileWrap}>
          {!!heroThumb && (
            <View style={styles.heroMobileImageBox}>
              <Image source={{ uri: heroThumb }} style={styles.heroBg} resizeMode="cover" />
              <View style={styles.heroMobileBottomFade} />
            </View>
          )}
          <View style={styles.heroMobileText}>
            <Text style={styles.heroOverline}>{heroOverline}</Text>
            <Text style={styles.heroTitleMobile} numberOfLines={3}>{heroTitle}</Text>
            <Pressable style={styles.playBtnRow} onPress={() => handlePlay(hero)}>
              <View style={styles.playCircle}>
                <Text style={styles.playArrow}>▶</Text>
              </View>
              {!!heroDur && <Text style={styles.playDurationInline}>{heroDur}</Text>}
            </Pressable>
          </View>
        </View>
      )}

      {/* ── Section divider ──────────────────────────────── */}
      <View style={[styles.dividerRow, isDesktop && styles.dividerRowDesktop]}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerLabel}>SENESTE AFSNIT</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* ── Content grid ─────────────────────────────────── */}
      <View style={[styles.gridWrap, isDesktop && styles.gridWrapDesktop]}>
        <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {rest.map((item) => {
            const key = isEpisode(item) ? `ep-${item.id}` : `col-${item.data.id}`;
            const thumb = getThumbnail(item);
            const dur = getFormattedDuration(item);
            const premium = getIsPremium(item);
            const overline = getOverline(item);
            const desc = getDescription(item);

            return (
              <Pressable key={key} style={styles.card} onPress={() => handlePlay(item)}>
                <View style={styles.cardImageWrap}>
                  {!!thumb && (
                    <Image source={{ uri: thumb }} style={styles.cardImage} resizeMode="cover" />
                  )}
                  {premium && (
                    <View style={styles.premiumBadge}>
                      <Text style={styles.premiumBadgeText}>PREMIUM</Text>
                    </View>
                  )}
                  <View style={styles.cardPlayHint}>
                    <Text style={styles.cardPlayHintIcon}>▶</Text>
                  </View>
                </View>
                <View style={styles.cardBody}>
                  {!!overline && <Text style={styles.cardOverline}>{overline}</Text>}
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {getTitle(item)}
                  </Text>
                  {!!desc && (
                    <Text style={styles.cardDesc} numberOfLines={1}>{desc}</Text>
                  )}
                  {!!dur && <Text style={styles.cardDuration}>{dur}</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D0013',
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 60,
  },

  // ── Desktop hero (split editorial) ───────────────────────
  heroDesktopWrap: {
    flexDirection: 'row',
    height: 440,
    backgroundColor: '#0D0013',
    _web: { height: '68vh', minHeight: 400, maxHeight: 560 },
  },
  heroPanelImage: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#130019',
    _web: { width: '58%', flexShrink: 0 },
    flex: 58,
  },
  heroBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroEdgeFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 140,
    _web: {
      background: 'linear-gradient(to right, transparent 0%, #0D0013 100%)' as any,
    },
  },
  heroPanelText: {
    justifyContent: 'center',
    backgroundColor: '#0D0013',
    _web: { width: '42%', flexShrink: 0 },
    flex: 42,
    paddingLeft: 48,
    paddingRight: 36,
    paddingVertical: 40,
  },

  // ── Mobile hero ──────────────────────────────────────────
  heroMobileWrap: {
    backgroundColor: '#0D0013',
  },
  heroMobileImageBox: {
    position: 'relative',
    height: 220,
    overflow: 'hidden',
    backgroundColor: '#130019',
  },
  heroMobileBottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 72,
    _web: {
      background: 'linear-gradient(to bottom, transparent, #0D0013)' as any,
    },
  },
  heroMobileText: {
    padding: 20,
    paddingTop: 14,
  },

  // ── Hero shared text ─────────────────────────────────────
  heroOverline: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    letterSpacing: 2.5,
    color: '#DFB50C',
    marginBottom: 14,
  },
  heroTitleDesktop: {
    fontFamily: 'GoboldBold',
    fontSize: 40,
    color: '#FAF9FB',
    lineHeight: 46,
    marginBottom: 16,
    _web: { letterSpacing: '-0.4px' as any },
  },
  heroTitleMobile: {
    fontFamily: 'GoboldBold',
    fontSize: 26,
    color: '#FAF9FB',
    lineHeight: 32,
    marginBottom: 18,
  },
  heroDescDesktop: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 24,
    marginBottom: 28,
  },

  // ── Play button ──────────────────────────────────────────
  playBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    alignSelf: 'flex-start',
    _web: { cursor: 'pointer' as any },
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#DFB50C',
    alignItems: 'center',
    justifyContent: 'center',
    _web: {
      animationName: 'plsPulse' as any,
      animationDuration: '2.4s' as any,
      animationTimingFunction: 'ease-in-out' as any,
      animationIterationCount: 'infinite' as any,
    },
  },
  playArrow: {
    fontSize: 18,
    color: '#0D0013',
    marginLeft: 3,
  },
  playLabel: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: '#FAF9FB',
    marginBottom: 2,
  },
  playDurationSub: {
    fontFamily: 'Lato',
    fontSize: 11,
    color: 'rgba(250,249,251,0.4)',
  },
  playDurationInline: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: 'rgba(250,249,251,0.6)',
  },

  // ── Section divider ──────────────────────────────────────
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 24,
  },
  dividerRowDesktop: {
    _web: {
      maxWidth: 1200,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(223,181,12,0.18)',
  },
  dividerLabel: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(223,181,12,0.45)',
    letterSpacing: 2,
  },

  // ── Grid ─────────────────────────────────────────────────
  gridWrap: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  gridWrapDesktop: {
    _web: {
      maxWidth: 1200,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  gridDesktop: {
    _web: {
      display: 'grid' as any,
      gridTemplateColumns: 'repeat(3, 1fr)' as any,
      gap: 24,
    },
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: '#130019',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    _web: {
      cursor: 'pointer' as any,
      transition: 'border-color 0.18s ease, transform 0.18s ease' as any,
    },
  },
  cardImageWrap: {
    position: 'relative',
    height: 130,
    overflow: 'hidden',
    _web: { aspectRatio: '3/2' as any, height: 'auto' as any },
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  premiumBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(13,0,19,0.82)',
    borderLeftWidth: 2,
    borderLeftColor: '#DFB50C',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 2,
  },
  premiumBadgeText: {
    fontFamily: 'LatoBold',
    fontSize: 8,
    color: '#DFB50C',
    letterSpacing: 1,
  },
  cardPlayHint: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(13,0,19,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPlayHintIcon: {
    fontSize: 10,
    color: 'rgba(250,249,251,0.75)',
    marginLeft: 2,
  },
  cardBody: {
    padding: 14,
  },
  cardOverline: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(223,181,12,0.6)',
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  cardTitle: {
    fontFamily: 'GoboldBold',
    fontSize: 14,
    color: '#FAF9FB',
    lineHeight: 20,
  },
  cardDesc: {
    fontFamily: 'Lato',
    fontSize: 11,
    color: 'rgba(250,249,251,0.32)',
    lineHeight: 16,
    marginTop: 4,
  },
  cardDuration: {
    fontFamily: 'LatoBold',
    fontSize: 10,
    color: 'rgba(250,249,251,0.28)',
    marginTop: 8,
  },
});
