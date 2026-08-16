import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";

export default function NotFoundScreen() {
  const [redirecting, setRedirecting] = useState(false);

  // Self-heal password-recovery links. If the Supabase redirect URL is
  // misconfigured (e.g. a doubled /auth/reset/auth/reset path), the recovery
  // link lands here instead of the reset screen. The tokens ride in the URL
  // hash, so bounce to the real /auth/reset route with the hash intact — the
  // link keeps working even while the dashboard Site URL is being fixed.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash || "";
    const path = window.location.pathname.replace(/\/+$/, "");
    if (hash.includes("access_token=") && path !== "/auth/reset") {
      setRedirecting(true);
      window.location.replace(`${window.location.origin}/auth/reset${hash}`);
    }
  }, []);

  // Don't flash the 404 while the recovery redirect is in flight.
  if (redirecting) return null;

  return (
    <>
      <Stack.Screen options={{ title: "Denne side eksisterer ikke" }} />
      <AuthScreen
        scrollEnabled={false}
        action={
          <Button onPress={() => router.replace("/")} variant="gold">
            Gå til forsiden
          </Button>
        }
      >
        <AuthHeader
          eyebrow="Fejl 404"
          title="Denne side findes ikke"
          subtitle="Siden er måske flyttet eller findes ikke længere. Gå tilbage til forsiden og prøv igen."
        />
      </AuthScreen>
    </>
  );
}
