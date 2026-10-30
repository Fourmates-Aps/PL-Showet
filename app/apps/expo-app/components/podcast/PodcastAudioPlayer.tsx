import { useCallback, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web player, which styles primitives directly.
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import Video, { VideoRef } from "react-native-video";
import Slider from "@react-native-community/slider";
import { useFocusEffect } from "expo-router";
import { IconLock, IconPlayerPauseFilled, IconPlayerPlayFilled, IconRewindBackward15, IconRewindForward15 } from "@tabler/icons-react-native";
import { StyleSheet } from "react-native-unistyles";
import { PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { useResumePosition } from "@/utils/useResumePosition";
import type { Episode } from "@/types/Content";
import { previewSeconds, resolvePlayback } from "@/utils/getPlaybackUri";
import { episodeImage } from "@/utils/muxImage";
import { ArtworkDisc } from "@/components/mediaPlayer/ArtworkDisc";

/**
 * Native twin of `PodcastAudioPlayer.web.tsx` — the circular podcast player the
 * website opens for signed-out visitors on /oplev-podcasts.
 *
 * Same behaviour as the site, rebuilt on native primitives:
 *   • circular artwork with sonar rings, a sweeping gold arc and a slow pulse,
 *     all running only while audio plays;
 *   • hh:mm:ss seek row, then speed · −15 · play · +15 · mute;
 *   • premium episodes play only their short public preview clip, then show the paywall.
 *
 * Deliberate differences, all forced by the platform:
 *   • No volume slider. The site already drops it below 600px because phones have
 *     hardware volume; every phone is below 600px, so only the mute toggle stays.
 *   • The web glow is a blurred conic gradient. Views cannot blur natively, so it
 *     is a rotating gold arc with a soft shadow — same sweep, same timing.
 *
 * Opens paused, like the site: the audio card invites a tap on play, whereas the
 * video overlay starts on its own.
 *
 * A premium episode now resolves to its own preview asset — a separate ~30s clip
 * that simply does not contain the rest of the episode — so the cap below only
 * decides when the paywall appears. The boundary is the file, not the timer.
 */

const GOLD = "#DFB50C";
const GOLD_SOFT = "#F4D77A";
const CLOUD = "#FAF9FB";
const INK = "#130019";
/** hh:mm:ss with padded segments — the web audio player's format. */
const fmt = (seconds: number) => {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

interface Props {
  episode: Episode;
  /** Members stream in full; otherwise premium episodes stop at the 30s preview. */
  entitled: boolean;
  onUpgrade: () => void;
}

/* Artwork decoration now lives in `ArtworkDisc`, shared with the signed-in
   player, so the local sonar/spin/pulse implementations are gone. */

export const PodcastAudioPlayer = ({ episode, entitled, onUpgrade }: Props) => {
  const videoRef = useRef<VideoRef>(null);
  const { width } = useWindowDimensions();

  /* Autoplay. Opening this screen IS the request to play — the signed-in player
     starts the moment its sheet opens, and making a visitor tap play again after
     tapping an episode is a step the members' flow does not have. `isPlaying`
     stays false until `onLoad` clears `isLoading`, so the button shows the right
     state while the stream is still arriving. */
  const [wantsPlay, setWantsPlay] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const scrubbingRef = useRef(false);

  const cap = previewSeconds(episode);
  const isPreviewLocked = !entitled && !!episode.premium;

  /* Resume. This player is mounted fresh each time the screen opens
     (`app/player/[id].tsx` keys it by episode id), so the position cannot live
     in component state. A preview-locked episode opts out: the clip is only
     ~30s, so a stored position would sit in its final seconds and raise the
     paywall the moment the screen appeared. */
  const resume = useResumePosition(episode.id, !isPreviewLocked);
  const seekMax = isPreviewLocked ? cap : duration || 0;
  const artwork = episodeImage(episode);
  /* A video episode plays its video track here too, so the public player screen
     uses ONE component for both — the video fills the space the disc occupies
     for audio, and the title, scrubber and transport stay in the same places.
     That is what makes it the signed-in player's layout rather than a second
     design with its own overlaid controls. */
  const isVideo = episode.content_type === "Video" || !!episode.video_playback_id;

  /* Signed-out visitors, so no token: a premium episode resolves to its short
     public preview clip, which is all this player can ever reach. The cap below
     is now only about when to show the paywall — the file itself is the limit. */
  const playback = resolvePlayback(episode, { video: isVideo, entitled });
  const uri = playback.url;
  /* No preview to play (a premium episode whose clip hasn't been built yet):
     go straight to the paywall rather than staring at a player that can't move. */
  const showPaywall = previewEnded || (playback.mode === "unavailable" && isPreviewLocked);

  /* The site's `clamp(168px, 52vw, 280px)`. */
  const art = Math.round(Math.min(280, Math.max(168, width * 0.52)));
  const isPlaying = wantsPlay && !isLoading;

  /* Stop when the screen loses focus, as the web player does on blur, so a
     backgrounded page can never keep talking over the next one. */
  useFocusEffect(
    useCallback(() => {
      return () => {
        setWantsPlay(false);
        /* Write the exact spot on the way out: `track` only saves every few
           seconds, so without this, leaving the screen would round the position
           back to the last tick. */
        resume.flush();
      };
    }, [resume]),
  );

  /* Artwork motion is `ArtworkDisc`'s job now — it runs the same sonar, spin
     and pulse the signed-in player uses, from the same `isPlaying`. */

  /* ── Transport ────────────────────────────────────────────────────────────── */
  const seekTo = (raw: number) => {
    const t = Math.min(Math.max(0, raw), seekMax || raw);
    videoRef.current?.seek(t);
    setProgress(t);
    if (isPreviewLocked && t < cap) setPreviewEnded(false);
  };

  const togglePlay = () => {
    if (showPaywall) return onUpgrade();
    setWantsPlay((p) => !p);
  };

  const skip = (delta: number) => {
    const next = Math.max(0, progress + delta);
    seekTo(isPreviewLocked ? Math.min(next, cap) : next);
  };

  const cycleSpeed = () => {
    const i = (PLAYBACK_SPEEDS as readonly number[]).indexOf(speed);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  };

  return (
    <View style={styles.card}>
      {/* No card gradient any more: this sits inside the full-screen public
          player, which supplies the same radial ground the signed-in player
          uses. A second gradient here would sit as a panel on top of it. */}

      {/* The stage: takes all the slack between the top bar and the bottom
          group, and centres whatever it holds — the video for a video episode,
          the disc for audio. Both therefore land in the middle of the screen,
          as in the signed-in player. The video used to sit before this band
          rather than inside it, which pinned it to the top. */}
      <View style={styles.stageArea}>
        {!isVideo && <ArtworkDisc artwork={artwork} isPlaying={isPlaying} isMember={false} size={art} />}

        {/* One element for both: visible in the stage for video, hidden behind
            the disc for audio — exactly how the signed-in player hosts its
            media. Playback, `onProgress` and the preview cap are identical
            either way; only where the picture lands changes. */}
        <View style={isVideo ? styles.stage : styles.hiddenStage} pointerEvents="none">
          <Video
            ref={videoRef}
            source={uri ? { uri } : undefined}
            paused={!wantsPlay}
            rate={speed}
            muted={muted}
            resizeMode="contain"
            style={StyleSheet.absoluteFillObject}
            ignoreSilentSwitch="ignore"
            playInBackground
            playWhenInactive
            progressUpdateInterval={250}
            onLoad={(e) => {
              setDuration(e.duration);
              setIsLoading(false);

              /* Pick up where this episode was left. Returns null when there is
                 nothing worth resuming, and the stream then starts at 0. */
              const resumeAt = resume.read(e.duration);

              if (resumeAt !== null) {
                videoRef.current?.seek(resumeAt);
                setProgress(resumeAt);
              }
            }}
            onBuffer={(e) => setIsLoading(e.isBuffering)}
            onProgress={(e) => {
              const t = e.currentTime;
              if (isPreviewLocked && t >= cap) {
                videoRef.current?.seek(cap);
                setWantsPlay(false);
                setProgress(cap);
                setPreviewEnded(true);
                return;
              }
              /* While dragging, the playhead must not yank the thumb back. */
              if (!scrubbingRef.current) setProgress(t);

              /* Remember the position; `track` throttles the writes. */
              resume.track(t);
            }}
            onEnd={() => setWantsPlay(false)}
            onError={() => setIsLoading(false)}
          />
        </View>

        {/* The lock, once the 30-second preview is spent. It sits last inside
            the stage so it covers whichever of the two is showing — the disc on
            an audio episode, the video frame on a video one — and dims it with
            a scrim so the padlock reads against artwork of any brightness.
            `pointerEvents="none"` because there is nothing to tap: the app sells
            nothing, so this states what the episode is rather than offering a
            way to buy it. */}
        {showPaywall && (
          <View style={styles.lockOverlay} pointerEvents="none">
            <View style={styles.lockScrim} />
            <View style={styles.lockBadge}>
              <IconLock size={34} color={GOLD} />
            </View>
          </View>
        )}
      </View>

      {/* Title and series, centred under the disc — the signed-in player's
          anatomy. The public player used to show no title at all. */}
      <View style={styles.nowMeta}>
        <Text style={styles.nowTitle} numberOfLines={1} ellipsizeMode="tail">
          {episode.title}
        </Text>
        <Text style={styles.nowSubtitle} numberOfLines={1}>
          PL Showet
        </Text>
      </View>

      {/* Members-only banner, shown once the preview is spent.
          It says what the episode IS, not what to do about it: the app sells
          nothing, so there is no button and no "bliv medlem" wording. The old
          copy — "Forhåndsvisningen er slut" — described the player's state
          rather than the content, which left the listener with no idea why it
          had stopped. */}
      {showPaywall && (
        <View style={styles.memberOnly}>
          <IconLock size={16} color={GOLD} />
          <View style={styles.memberOnlyCopy}>
            <Text style={styles.memberOnlyTitle}>Kun for medlemmer</Text>
            <Text style={styles.memberOnlySub} numberOfLines={2}>
              Dette afsnit er forbeholdt medlemmer af PL Klubben.
            </Text>
          </View>
        </View>
      )}

      {/* Progress. */}
      <View style={styles.progressRow}>
        <Text style={styles.time}>{fmt(progress)}</Text>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={Math.max(seekMax, 1)}
          value={Math.min(progress, seekMax)}
          minimumTrackTintColor={GOLD}
          maximumTrackTintColor="rgba(250,249,251,0.22)"
          thumbTintColor={GOLD}
          onSlidingStart={() => {
            scrubbingRef.current = true;
          }}
          onValueChange={(v) => {
            setProgress(v);
            if (isPreviewLocked && v < cap) setPreviewEnded(false);
          }}
          onSlidingComplete={(v) => {
            seekTo(v);
            scrubbingRef.current = false;
          }}
          accessibilityLabel="Søgning"
        />
        <Text style={styles.time}>{fmt(seekMax)}</Text>
      </View>

      {/* Transport, laid out exactly like `Controls.tsx`: two flex: 1 groups
          either side of the play button, so it sits dead centre with the skip
          buttons equidistant. Speed on the left, flat gold play circle, and no
          volume button — the signed-in player has none either, and phones have
          hardware volume. */}
      <View style={styles.transport}>
        <View style={[styles.transportSide, styles.transportLeft]}>
          <Pressable onPress={cycleSpeed} style={styles.iconBtn} accessibilityLabel="Afspilningshastighed">
            <Text style={styles.speedText}>{`${speed}×`}</Text>
          </Pressable>
          <Pressable onPress={() => skip(-15)} style={styles.iconBtn} accessibilityLabel="15 sekunder tilbage">
            <IconRewindBackward15 size={24} color={CLOUD} />
          </Pressable>
        </View>

        <Pressable onPress={togglePlay} style={styles.playBtn} accessibilityRole="button" accessibilityLabel={isPlaying ? "Pause" : "Afspil"}>
          {wantsPlay ? <IconPlayerPauseFilled size={24} color={INK} /> : <IconPlayerPlayFilled size={24} color={INK} />}
        </Pressable>

        <View style={[styles.transportSide, styles.transportRight]}>
          <Pressable onPress={() => skip(15)} style={styles.iconBtn} accessibilityLabel="15 sekunder frem">
            <IconRewindForward15 size={24} color={CLOUD} />
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  /* Transparent and borderless: this now sits inside the full-screen public
     player, which supplies its own ground, rather than being a card on a
     dimmed list. */
  /* Fills the screen and distributes like the signed-in player: the stage takes
     the slack, everything else is anchored at the bottom. It used to be a
     content-sized column, which is why the whole group sat centred. */
  card: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 14,
  },
  /* Absorbs the free space, centring the disc in it. */
  stageArea: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  /* A video episode's picture, in the same band the disc occupies. */
  /* Centred in the stage band, not pinned above it. */
  stage: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000",
    overflow: "hidden",
  },
  /* Audio: the element still has to exist to play, it just must not be seen. */
  hiddenStage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },

  artWrap: { alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "rgba(223,181,12,0.55)",
  },
  glowArc: {
    position: "absolute",
    borderWidth: 3,
    borderColor: "transparent",
    borderTopColor: "rgba(223,181,12,0.55)",
    borderRightColor: "rgba(223,181,12,0.22)",
    boxShadow: "0 0 18px rgba(223,181,12,0.35)",
  },
  artImage: {
    width: "100%",
    height: "100%",
    borderWidth: 4,
    borderColor: GOLD,
    backgroundColor: "#1a1020",
    boxShadow: "0 0 44px rgba(223,181,12,0.4)",
  },

  /* Locked state over the stage. Centred on whatever the stage is showing. */
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  /* A scrim rather than a solid fill: the artwork stays readable underneath, so
     the listener still sees which episode is locked. */
  lockScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(14,10,22,0.62)",
  },
  lockBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(14,10,22,0.88)",
    borderWidth: 1.5,
    borderColor: "rgba(242,201,76,0.55)",
  },

  /* Members-only banner. Gold on a gold-tinted panel, matching the permission
     bar on the home screen and the player's own accent. */
  memberOnly: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
    maxWidth: 520,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.28)",
    backgroundColor: "rgba(242,201,76,0.08)",
  },
  memberOnlyCopy: { flex: 1, minWidth: 0 },
  memberOnlyTitle: { fontFamily: "InterBold", fontSize: 14, color: GOLD, letterSpacing: 0.2 },
  memberOnlySub: { fontFamily: "Inter", fontSize: 12, lineHeight: 16, color: "rgba(250,249,251,0.62)", marginTop: 1 },

  progressRow: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%", maxWidth: 520 },
  slider: { flex: 1, height: 32 },
  time: { fontFamily: "Inter", fontSize: 12, color: "rgba(250,249,251,0.7)", fontVariant: ["tabular-nums"] },

  transport: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: 520,
  },
  /* Equal halves either side of the play button, as in `Controls.tsx`. */
  transportSide: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  transportLeft: { justifyContent: "flex-end" },
  transportRight: { justifyContent: "flex-start" },
  nowMeta: {
    alignItems: "center",
    paddingHorizontal: 16,
    width: "100%",
  },
  nowTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: CLOUD,
    textAlign: "center",
  },
  nowSubtitle: {
    fontFamily: "Inter",
    fontSize: 12,
    color: "rgba(250,249,251,0.5)",
    marginTop: 2,
    textAlign: "center",
  },
  speedBtn: {
    minWidth: 46,
    height: 40,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "rgba(223,181,12,0.5)",
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  speedText: { fontFamily: "InterBold", fontSize: 13, color: GOLD_SOFT, fontVariant: ["tabular-nums"] },
  iconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  /* The signed-in player.s flat gold circle, not the gradient-and-glow pill. */
  playBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#F2C94C",
    marginHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
