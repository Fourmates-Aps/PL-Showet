// eslint-disable-next-line no-restricted-imports -- matches the player's other rows, which style RN primitives directly.
import { Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconExternalLink } from "@tabler/icons-react-native";
import { episodeFeedUrl, openInPodcastApp, openInPodcastAppLabel } from "@/utils/podcastFeed";

/**
 * "Open in your podcast app" row at the foot of the expanded player.
 *
 * Purely additive: it sits below the transport controls and never intercepts
 * playback, so tapping an episode still plays here in one tap exactly as before.
 *
 * Hidden for premium episodes. The public feed carries only free content, so a
 * premium id resolves to an empty feed — better to not offer the button at all
 * than to hand someone a subscription that turns out to be empty.
 */

const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.10)";
const MUTED = "rgba(250,249,251,0.45)";

interface ListenElsewhereProps {
  /** Row id in `content` — the feed is narrowed to this episode. */
  contentId?: number | null;
  /** Premium episodes are members-only and absent from the public feed. */
  isPremium?: boolean;
}

export const ListenElsewhere = ({ contentId, isPremium }: ListenElsewhereProps) => {
  if (isPremium || !contentId) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>LYT ANDRE STEDER</Text>

      <Pressable
        style={styles.button}
        onPress={() => openInPodcastApp(episodeFeedUrl(contentId))}
        accessibilityRole="link"
        accessibilityLabel={openInPodcastAppLabel}
      >
        <IconExternalLink size={15} color={CLOUD} />
        <Text style={styles.buttonText}>{openInPodcastAppLabel}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    marginTop: theme.spacing.core[100],
    gap: 8,
  },
  label: {
    fontFamily: theme.font.family.InterBold,
    fontSize: 10,
    letterSpacing: 1.6,
    color: MUTED,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  buttonText: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 13,
    color: CLOUD,
  },
}));
