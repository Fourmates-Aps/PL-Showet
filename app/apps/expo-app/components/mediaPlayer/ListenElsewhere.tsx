import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the player's other rows, which style RN primitives directly.
import { Pressable, Text } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconExternalLink } from "@tabler/icons-react-native";
import { episodeFeedUrl, openInPodcastApp, openInPodcastAppLabel } from "@/utils/podcastFeed";
import { getMemberFeedUrl } from "@/services/podcast/getMemberFeedUrl";
import { useIsMember } from "@/utils/useUserProfile";

/**
 * "Open in your podcast app" pill, sitting on the same row as the Audio/Video
 * tabs at the top of the expanded player.
 *
 * It is sized to the tabs (`dimension.core[250]`) so the two read as one line,
 * and it right-aligns itself with `marginLeft: auto` rather than relying on the
 * row's justification — an audio-only episode has no tabs, and the button must
 * not move to the other end of the row just because they are absent.
 *
 * Which feed it hands over depends on the listener:
 *
 *  • A member gets their private feed — every episode, premium included. It is
 *    the whole show rather than this one episode, because that is the thing
 *    worth subscribing to and it keeps working after this episode is finished.
 *  • Everyone else gets the public feed narrowed to this episode.
 *
 * A non-member on a premium episode gets no button at all. The public feed
 * carries no premium content, so the only feed we could hand them is one that
 * resolves to nothing — better to not offer it than to hand someone a
 * subscription that turns out to be empty.
 *
 * Purely additive: it never intercepts playback, so tapping an episode still
 * plays here in one tap exactly as before.
 */

const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.10)";

interface ListenElsewhereProps {
  /** Row id in `content` — the public feed is narrowed to this episode. */
  contentId?: number | null;
  /** Premium episodes are members-only and absent from the public feed. */
  isPremium?: boolean;
}

export const ListenElsewhere = ({ contentId, isPremium }: ListenElsewhereProps) => {
  const isMember = useIsMember();
  const [isOpening, setIsOpening] = useState(false);

  if (!contentId) return null;
  if (isPremium && !isMember) return null;

  const handlePress = async () => {
    /* The member path is a network round trip, so a second tap while it is in
       flight would open two apps. */
    if (isOpening) return;
    setIsOpening(true);

    try {
      /* Narrowed to this episode. The button sits on one episode, so handing
         over the whole catalogue was surprising — and a member following the
         full feed every time would collect duplicate library entries. Both
         feeds now mean the same thing: "this episode, in your podcast app". */
      const base = isMember ? await getMemberFeedUrl() : null;
      const memberUrl = base ? `${base}&episode=${contentId}` : null;

      /* Falling back to the public episode feed keeps the button working for a
         member whose link could not be fetched — but only on a free episode,
         since the public feed has nothing premium to offer. The failure is
         already counted as MEMBER_FEED_LINK_FAILED. */
      const url = memberUrl ?? (isPremium ? null : episodeFeedUrl(contentId));
      if (url) await openInPodcastApp(url);
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <Pressable
      style={[styles.button, isOpening && styles.busy]}
      onPress={handlePress}
      accessibilityRole="link"
      accessibilityState={{ busy: isOpening }}
      /* The visible label is deliberately the same string on both platforms so
         the two builds are pixel-identical; the platform-specific wording lives
         here, where a screen reader can still say "Apple Podcasts" on iOS. */
      accessibilityLabel={openInPodcastAppLabel}
    >
      <Text style={styles.buttonText} numberOfLines={1}>
        Åbn i app
      </Text>
      <IconExternalLink size={15} color={CLOUD} />
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  button: {
    /* Right-aligned regardless of whether the tabs share the row. */
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.core[50],
    height: theme.dimension.core[250],
    paddingHorizontal: theme.spacing.core[75],
    borderRadius: theme.dimension.borderRadius.round,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  /* Dimmed rather than swapped for a spinner: ActivityIndicator only takes a
     numeric size on Android, so any spinner sized to this icon would render
     differently on the two platforms and resize the pill mid-tap. */
  busy: {
    opacity: 0.5,
  },
  buttonText: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 13,
    color: CLOUD,
  },
}));
