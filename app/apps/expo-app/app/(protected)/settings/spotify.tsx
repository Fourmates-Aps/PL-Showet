import { View } from "react-native";
import { Text } from "@/components/text/Text";
import { Screen } from "@/components/Screen";
import { Content } from "@/components/Content";

/**
 * Native placeholder for the Spotify link screen. The linking flow is web-first
 * (its OAuth redirect returns to a web URL); native SOA linking is a later ticket.
 * This base route exists so expo-router registers `settings/spotify` and its
 * `.web.tsx` override loads on web.
 */
export default function SpotifyLink() {
  return (
    <Screen variant="bare">
      <Content>
        <Text variant="h2">Spotify</Text>
        <Text variant="body" color="secondary">
          Forbind din Spotify-konto på plshowet.dk for at lytte til premium Forecasts i Spotify.
        </Text>
        <View />
      </Content>
    </Screen>
  );
}
