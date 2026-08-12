import { PlayerContext } from "@/components/player/usePlayer";
import { log } from "@/logging";
import { persistor } from "@/redux/store";
import { signOut as supabaseSignOut } from "@/supabase/auth/signOut"; // eslint-disable-line no-restricted-imports
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
import { useCallback, useContext, useState } from "react";

/**
 * Web variant — pauses the unified `PlayerProvider` instead of the retired
 * `MediaPlayerProvider` (no longer mounted on web; see `_layout.web.tsx`).
 * Reads the context directly (not via `usePlayer()`, which throws outside a
 * provider) because this hook also runs from the unauthenticated
 * `auth/register` screen, which sits outside `PlayerProvider` (only mounted
 * inside the protected app).
 */
export const useSignOut = () => {
  const player = useContext(PlayerContext);
  const [isPending, setIsPending] = useState(false);
  const { unregisterDevicePushToken } = useNotificationsPermission();

  const signOut = useCallback(async () => {
    setIsPending(true);

    try {
      player?.pause();
      await unregisterDevicePushToken();
      await supabaseSignOut();
      persistor.purge();
    } catch (error) {
      log(`[useSignOut]: Unable to sign out: ${error}`);
    } finally {
      setIsPending(false);
    }
  }, [unregisterDevicePushToken]);

  return { signOut, isSignOutPending: isPending };
};
