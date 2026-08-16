import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { router } from "expo-router";

function CheckInbox() {
  return (
    <AuthScreen
      scrollEnabled={false}
      action={
        <Button onPress={() => router.replace("/auth")} variant="gold">
          Tilbage til login
        </Button>
      }
    >
      <AuthHeader
        eyebrow="Sendt afsted"
        title="Tjek din indbakke"
        subtitle="Vi har sendt dig en email med et link til at nulstille din adgangskode. Åbn det for at vælge en ny."
      />
    </AuthScreen>
  );
}

export default CheckInbox;
