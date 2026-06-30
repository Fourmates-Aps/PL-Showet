import { useFixturesRoundPrizes } from "@/api/fixtures";
import { Content } from "@/components/Content";
import { FixturesLogo } from "@/components/fixtures/FixturesLogo";
import { Prize } from "@/components/fixtures/Prize";
import { Message } from "@/components/Message";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { spacing } from "@/theme/spacing";
import { isIOS } from "@/utils/isIOS";
import { Linking, View } from "react-native";

export default function FixturesPrizes() {
  const { data: roundPrizes } = useFixturesRoundPrizes();

  return (
    <Screen variant="bare">
      <FixturesLogo />

      <Content>
        <Text align="center" variant="h2">
          Hovedpræmier forår 2026
        </Text>

        <Text align="center" variant="body">
          Der er hovedpræmier på højkant for forårssæsonen 2026 til de 3 bedst placerede spillere i den samlede stilling.
        </Text>

        <Prize
          source="https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize1.png"
          number={1}
          name='Cepter 55" 4K UHD Google TV'
          link="https://www.power.dk/tv-og-lyd/tv/cepter-55-4k-uhd-google-tv-cr55eu6002a/p-4119759/"
          price="5.499 kr."
        />
        <Prize
          source="https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize2.png"
          number={2}
          name='Cepter Atilius X1 27" QHD gamingskærm'
          link="https://www.power.dk/cepter-atilius-x1-27-qhd-gamingskaerm/p-4110017/"
          price="2.499 kr."
        />
        <Prize
          source="https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize3.png"
          number={3}
          name="Cepter Soundbar 3"
          link="https://www.power.dk/cepter-soundbar-3-21-soundbar-graa/p-3076355/"
          price="1.499 kr."
        />
      </Content>

      {!!roundPrizes && roundPrizes.length > 0 && (
        <>
          <Text align="center" variant="h2">
            Rundepræmier forår 2026
          </Text>

          <Text align="center" variant="body">
            Som noget helt nyt, er der nu, udover de tre hovedpræmier, også en præmie på højkant hver eneste runde til den spiller med flest
            point i den pågældende runde. Disse præmier bliver løbende offentliggjort.
          </Text>

          {roundPrizes.map((prize) => (
            <View key={prize.round_number} style={{ marginBottom: spacing.core[100] }}>
              <Text variant="bold" align="center">
                Runde {prize.round_number}
              </Text>

              {prize.link ? (
                <PressableText variant="link" align="center" onPress={() => Linking.openURL(prize.link!)}>
                  {prize.name}
                </PressableText>
              ) : (
                <Text align="center">{prize.name}</Text>
              )}

              {!!prize.price && (
                <Text variant="body" align="center">
                  Værdi: {prize.price}
                </Text>
              )}
            </View>
          ))}
        </>
      )}

      {isIOS && (
        <Message iconProps={{ name: "AlertSquareRounded" }} title="Bemærk">
          Apple Inc. er hverken sponsor, partner eller på anden måde involveret i denne konkurrence.
        </Message>
      )}
    </Screen>
  );
}
