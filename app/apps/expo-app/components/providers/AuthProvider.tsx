import { useEffect } from "react";
import { type Session } from "@/auth/types";
import { useDispatch } from "@/redux";
import { userActions } from "@/redux/user.slice";
import { initializePurchases } from "@/services/subscription/initialize";
// eslint-disable-next-line no-restricted-imports
import { supabase } from "@/supabase/client";
import * as tracking from "@/tracking";
import { syncCustomerInfo } from "@/services/subscription/syncCustomerInfo";
import { log } from "@/logging";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (__DEV__) return;

    tracking.initialize();
  }, [tracking]);

  const handleIsSignedIn = (session: Session) => {
    if (__DEV__) {
      // console.info("[accessToken]:", session.access_token);
    } else {
      tracking.identify(session.user.id);
    }

    syncCustomerInfo();
  };

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        dispatch(userActions.setUserId(null));
        return;
      }

      // setUserId is what unlocks protected routes, including the purchase
      // screen — so RevenueCat has to be bound to the real user id BEFORE it
      // fires, not after. Dispatching first (the old order) left a window
      // where the app already treated the user as signed in while RevenueCat
      // was still bound to whatever identity it had before (e.g. the public
      // pricing page's anonymous preview id, or a previous user's session on
      // a shared/reused tab). A purchase made in that window is real money,
      // attributed to an id nobody can trace back to this account.
      //
      // If RevenueCat itself fails here, don't block a genuine sign-in over
      // it — fall through and sign the user in anyway; worst case they hit
      // the old race on this one sign-in rather than being locked out.
      initializePurchases(session.user.id)
        .catch((error) => log("Unable to bind RevenueCat identity on sign-in", { error }))
        .finally(() => {
          dispatch(userActions.setUserId(session.user.id));
          handleIsSignedIn(session);
        });
    });

    return () => listener.subscription.unsubscribe();
  }, [handleIsSignedIn]);

  return children;
};
