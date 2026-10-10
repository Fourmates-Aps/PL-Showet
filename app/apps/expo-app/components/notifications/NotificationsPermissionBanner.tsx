import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the home screen it sits on, which styles RN primitives directly.
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconBell, IconX } from "@tabler/icons-react-native";
import { useDispatch, useSelector } from "@/redux";
import { userActions, userSelectors } from "@/redux/user.slice";
import { useConfig } from "@/utils/useConfig";
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
import { log } from "@/logging";

/**
 * The permission bar at the top of the signed-in home screen.
 *
 * It replaces `components/fixtures/NotificationsNudging`, which was a purple
 * `Message` card in the middle of the Fixtures page: wrong theme, wrong place,
 * and it came back every 14 or 28 days. This asks once, in one line, and then
 * never again.
 *
 * WHY A BAR AND NOT THE OS DIALOG ALONE. `useNotificationsLaunchPrompt` still
 * fires on first launch, but it can only ever show the system dialog while the
 * status is `undetermined` — once anyone has answered, iOS and Android refuse
 * to ask again, and the only route left is the Settings app. So on any device
 * where permission was already answered (an earlier install of the same bundle
 * id, for instance) the launch prompt is silently a no-op and the listener has
 * no way back. This bar is that way back, and `enableNotifications` already
 * knows the difference: it opens the OS dialog while `canAskAgain` is true and
 * deep-links to Settings once it is not.
 *
 * WHAT MAKES IT GO AWAY, AND WHAT DOES NOT. Three things retire it, and only
 * these three: permission is granted, the OS dialog is answered "no", or the
 * cross is tapped. Each one is an answer. Coming back from the Settings app
 * without having touched the toggle is not an answer, so the bar is still
 * there afterwards — see `handleAllow` for why that case is read differently.
 * Settings → Notifikationer remains the way back for anyone who changes their
 * mind later.
 */

const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const INK = "#0E0A16";
const CLOUD = "#FAF9FB";
const GRAY = "#9CA3AF";
const BORDER = "rgba(242,201,76,0.22)";

export const NotificationsPermissionBanner = () => {
  const dispatch = useDispatch();
  const { isNotificationsEnabled } = useConfig();
  const { permission, enableNotifications } = useNotificationsPermission();
  const dismissed = useSelector(userSelectors.selectNotificationsBannerDismissed);
  const [isAsking, setIsAsking] = useState(false);

  const dismiss = () => dispatch(userActions.dismissNotificationsBanner());

  const handleAllow = async () => {
    /* The OS dialog and the Settings deep link are both one-shot; a second tap
       while the first is in flight would stack two of them. */
    if (isAsking) return;
    setIsAsking(true);

    /* "Tillad" does one of two quite different things, and only one of them
       produces an answer the bar is entitled to act on.

       While the OS will still show its dialog, the user is asked outright and
       must pick. That is an answer, so the bar records that it is the one
       asking and lets `setNotificationsPermission` act on the result.

       Once the OS refuses to show that dialog again — any device where the
       question has been answered before, which is most of them, and the whole
       reason this bar exists — "Tillad" can only deep-link to the Settings
       app. Returning from there with the toggle still off means nothing in
       particular: the switch sits under a different heading on every Android
       skin and behind a submenu on iOS, and the trip is easy to abandon, lose
       track of, or be interrupted in. Reading that silence as "no" retired the
       bar for people who never answered at all — the bug this guard fixes. On
       that path nothing is recorded, the bar survives the round trip, and the
       cross stays the way to say no.

       The flag mirrors the branch inside `enableNotifications`, which picks
       the same two paths apart on the same value, so the two cannot drift. */
    const willShowOsDialog = permission?.canAskAgain ?? false;

    if (willShowOsDialog) {
      /* Set BEFORE asking, because the answer lands before this function
         returns: `requestPermissionsAsync` resolves straight into a dispatch.
         There is no later moment at which to record that the bar is what
         asked. Dismissing here instead would be wrong — at this point nobody
         knows yet whether the answer is yes. */
      dispatch(userActions.markNotificationsBannerAsked());
    }

    try {
      await enableNotifications();
    } catch (error) {
      /* A throw means nobody was ever actually asked — a device with no push
         support, say — so take the "asked" mark back off. Leaving it would let
         the next permission reading record a refusal that never happened, and
         retire the bar over an error. The bar stays, and can ask again. A
         no-op when the mark was never set, which is the Settings path. */
      dispatch(userActions.clearNotificationsBannerAsked());
      log(`[NotificationsPermissionBanner]: ${error}`);
    } finally {
      setIsAsking(false);
    }
  };

  /* `permission` is null until the launch prompt has read the current status.
     Rendering before then would flash the bar at listeners who already allow
     notifications. */
  if (!isNotificationsEnabled || dismissed || !permission || permission.granted) {
    return null;
  }

  return (
    <View style={styles.bar} accessibilityRole="alert">
      <View style={styles.iconWrap}>
        <IconBell size={18} color={GOLD} />
      </View>

      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          Slå notifikationer til
        </Text>
        <Text style={styles.body} numberOfLines={2}>
          Få besked om nye afsnit, kampe og præmier.
        </Text>
      </View>

      {/* Press feedback is explicit on both platforms. A Pressable with no
          pressed style gives none on iOS and none on Android either, and a
          button that looks inert when tapped is the complaint this bar exists
          to answer. */}
      <Pressable
        style={({ pressed }) => [styles.allow, pressed && styles.pressed, isAsking && styles.allowBusy]}
        onPress={handleAllow}
        accessibilityRole="button"
        accessibilityLabel="Tillad notifikationer"
        accessibilityState={{ busy: isAsking }}
      >
        {/* `size="small"` rather than a number: a numeric size is Android-only,
            and the fixed minWidth keeps the pill from resizing when the label
            swaps for the spinner. */}
        {isAsking ? <ActivityIndicator size="small" color={INK} /> : <Text style={styles.allowText}>Tillad</Text>}
      </Pressable>

      {/* Hit slop rather than a bigger box: the cross has to stay visually small
          next to the gold button without becoming hard to hit. */}
      <Pressable
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        onPress={dismiss}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Ikke nu, skjul besked om notifikationer"
      >
        <IconX size={16} color={GRAY} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  /* Aligned to the home screen's 20pt gutter: this sits outside `inner`, so it
     carries the same inset itself rather than inheriting it. */
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginTop: 16,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(242,201,76,0.12)",
  },
  /* minWidth 0 lets the two labels ellipsize instead of pushing the gold button
     off the end on a narrow screen. */
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 14,
    color: CLOUD,
  },
  body: {
    fontFamily: theme.font.family.Inter,
    fontSize: 12,
    lineHeight: 16,
    color: GRAY,
  },
  allow: {
    /* Wide enough for both states — "Tillad" at 13pt and the small spinner —
       so the pill does not jump width mid-tap. */
    minWidth: 72,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GOLD,
  },
  allowBusy: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.65,
  },
  allowText: {
    fontFamily: theme.font.family.InterBold,
    fontSize: 13,
    color: INK,
  },
  close: {
    width: 24,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
}));
