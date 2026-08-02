import { log } from "@/logging";
import { useDispatch } from "@/redux";
import { userActions } from "@/redux/user.slice";
import { supabase } from "@/supabase/client";
import { User } from "@supabase/supabase-js";
import { router } from "expo-router";
import { useCallback } from "react";
import { Session } from "./types";
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";

export type SupabaseSignInSuccessProps = { session: Session; user: User };

export const useSupabaseSignInSuccess = () => {
  const dispatch = useDispatch();
  const { registerDevicePushToken} = useNotificationsPermission();

  const handleSupabaseSignInSuccess = useCallback(
    async (userId: string) => {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        log("Kunne ikke hente bruger", { error });
        return;
      }

      if (!profile.fan_of) {
        router.navigate("/auth/select-club");
        return;
      }

      if (!profile.avatar_url) {
        router.navigate("/auth/upload-photo");
        return;
      }

      dispatch(userActions.setDidCompleteOnboarding());

      // Members land on their digital membership card right after logging in.
      // Non-members fall through to the default home. This only runs on the
      // login action itself, so a persisted session opening the app is unaffected.
      if (profile.is_member) {
        router.replace("/medlemskort");
      }

      await registerDevicePushToken();
    },
    [dispatch, registerDevicePushToken],
  );

  return [handleSupabaseSignInSuccess];
};
