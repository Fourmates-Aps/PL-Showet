import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { log } from "@/logging";
import { persistor } from "@/redux/store";
import { logoutPurchases } from "@/services/subscription/logoutPurchases";
import { signOut as supabaseSignOut } from "@/supabase/auth/signOut"; // eslint-disable-line no-restricted-imports
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
import { useCallback, useState } from "react";

export const useSignOut = () => {
  const mediaPlayer = useMediaPlayer();
  const [isPending, setIsPending] = useState(false);
  const { unregisterDevicePushToken } = useNotificationsPermission();
  
  const signOut = useCallback(async () => {
    setIsPending(true);

    try {
      mediaPlayer.pause();

      // A push-token cleanup failure must never block the actual sign-out.
      try {
        await unregisterDevicePushToken();
      } catch (error) {
        log(`[useSignOut]: push token cleanup failed (continuing): ${error}`);
      }

      await supabaseSignOut();

      // Clear the RevenueCat identity so the NEXT user who logs in doesn't
      // inherit this user's RevenueCat/Stripe customer (the SPA singleton
      // otherwise survives the client-side logout).
      await logoutPurchases();
    } catch (error) {
      log(`[useSignOut]: Unable to sign out: ${error}`);
    } finally {
      // Always drop persisted local state, even if a step above failed, so the
      // UI can never get stuck in a half-logged-out state.
      persistor.purge();
      setIsPending(false);
    }
  }, [unregisterDevicePushToken]);

  return { signOut, isSignOutPending: isPending };
}