import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { router, Stack } from "expo-router";

/**
 * The 404 screen on iOS and Android. Same screen as `+not-found.tsx`, which the
 * website keeps, without its password-recovery redirect.
 *
 * That redirect reads `window.location`, a browser-only object. Its guard,
 * `typeof window === "undefined"`, never trips on a phone because React Native
 * defines `window` as the global object, so the screen threw
 * "Cannot read property 'hash' of undefined" the moment it opened. iOS opens
 * plshowet.dk/auth/* links in the app, so any auth link with a path the app has
 * no screen for landed here and crashed.
 */
export default function NotFoundScreen() {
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
