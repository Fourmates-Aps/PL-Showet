import { List } from "@/components/list/List";
import { Message } from "@/components/Message";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { isIOS } from "@/utils/isIOS";
import { StyleSheet } from "react-native-unistyles";

export default function FixturesRules() {
  return (
    <Screen variant="modal">
      <Text variant="h2">Regler</Text>

      <Text variant="body">Pointsystemet hænger således sammen:</Text>

      <Text variant="body">
        Hvis man har lavet følgende bud: <Text variant="bold">Man City 3-1 West Ham.</Text>
      </Text>

      <Text variant="body">Kampen ender 3-1</Text>

      <Text variant="body">Så får man point for:</Text>

      <List
        type="unordered"
        items={[
          { title: "Korrekt resultat (5)", id: "1", textIcon: "+" },
          { title: "Korrekt udfald (3)", id: "2", textIcon: "+" },
          { title: "Korrekt margin (1)", id: "3", textIcon: "+" },
          { title: "9 point", id: "4", textIcon: "=" },
        ]}
      />

      <Text variant="body">Kampen ender 2-0</Text>

      <List
        type="unordered"
        items={[
          { title: "Korrekt udfald (3)", id: "1", textIcon: "+" },
          { title: "Korrekt margin (1)", id: "2", textIcon: "+" },
          { title: "4 point", id: "3", textIcon: "=" },
        ]}
      />

      <Text variant="body">Kampen ender 3-0</Text>

      <List
        type="unordered"
        items={[
          { title: "Korrekt udfald (3)", id: "1", textIcon: "+" },
          { title: "3 point", id: "3", textIcon: "=" },
        ]}
      />

      <Text variant="body">Kampen ender 2-2</Text>

      <List style={styles.list} type="unordered" items={[{ title: "Ingen point", id: "3", textIcon: "=" }]} />

      <Text variant="h3" style={styles.h3}>
        Præmier
      </Text>
      <Text variant="body">Vinderen findes efter sidste spillerunde af 2026/27-sæsonen.</Text>

      <Text variant="h3" style={styles.h3}>
        Ved pointlighed
      </Text>

      <Text variant="body">
        Hvis to eller flere Fixtures-spillere ender på det samme antal point, afgøres placeringen efter følgende kriterier - og i nedenstående
        rækkefølge:
      </Text>

      <List
        items={[
          { title: "Korrekt resultat (%)", id: "1" },
          { title: "Korrekt 1-X-2 (%)", id: "2" },
          { title: "Flest point i seneste runde", id: "3" },
        ]}
      />
      <Text variant="body">Dette gælder både når en samlet vinder skal findes og når der dystes om præmier i udvalgte runder.</Text>

      {isIOS && (
        <Message iconProps={{ name: "AlertSquareRounded" }} title="Bemærk" style={styles.message}>
          Apple Inc. er hverken sponsor, partner eller på anden måde involveret i denne konkurrence.
        </Message>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  h3: {
    marginTop: theme.spacing.core[100],
  },
  list: {
    marginBottom: theme.spacing.core[100],
  },
  message: {
    marginHorizontal: 0,
  },
}));
