import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { log } from "@/logging";
import { persistor } from "@/redux/store";
import { signOut as supabaseSignOut } from "@/supabase/auth/signOut"; // eslint-disable-line no-restricted-imports
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
import { wait } from "@/utils/wait";
import { useCallback, useState } from "react";

export const useSignOut = () => {
  const mediaPlayer = useMediaPlayer();
  const [isPending, setIsPending] = useState(false);
  const { unregisterDevicePushToken } = useNotificationsPermission();
  
  const signOut = useCallback(async () => {
    setIsPending(true);

    try {
      mediaPlayer.pause();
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
}