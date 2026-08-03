import { useEffect } from "react";
import { type Session } from "@/auth/types";
import { useDispatch } from "@/redux";
import { userActions } from "@/redux/user.slice";
import { initializePurchases } from "@/services/subscription/initialize";
// eslint-disable-next-line no-restricted-imports
import { supabase } from "@/supabase/client";
import * as tracking from "@/tracking";
import { syncCustomerInfo } from "@/services/subscription/syncCustomerInfo";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (__DEV__) return;

    tracking.initialize();
  }, [tracking]);

  const handleIsSignedIn = async (session: Session) => {
    if (__DEV__) {
      // console.info("[accessToken]:", session.access_token);
    } else {
      tracking.identify(session.user.id);
    }

    await initializePurchases(session.user.id);

    syncCustomerInfo();
  };

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      dispatch(userActions.setUserId(session?.user.id ?? null));

      if (session) handleIsSignedIn(session);
    });

    return () => listener.subscription.unsubscribe();
  }, [handleIsSignedIn]);

  return children;
};
