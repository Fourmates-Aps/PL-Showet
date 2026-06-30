import { useFixturesLeagueSearch } from "@/api/fixtures";
import { Content } from "@/components/Content";
import { Icon } from "@/components/icon/Icon";
import { Input } from "@/components/input/Input";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { FixturesLeague } from "@/types/Fixtures";
import { router } from "expo-router";
import { useState } from "react";
import { Keyboard, ScrollView, TouchableOpacity } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function FindLeague() {
  const [search, setSearch] = useState("");
  const { data: results } = useFixturesLeagueSearch(search);

  const handleItemPress = (id: FixturesLeague["id"]) => {
    if (!results) return;

    const name = results?.find((result) => result.id === id)?.name;
    router.navigate(`/fixtures/league/join?id=${id}&name=${name}`);
  };

  const shouldDisplayResults = results && results.length > 0;

  return (
    <Screen variant="bare" scrollEnabled={false}>
      <Content>
        <Input
          // {...defaultPropsByType["search"]}
          type="search"
          name="search"
          value={search}
          placeholder="Søg efter liga..."
          autoFocus
          returnKeyType="search"
          autoComplete="off"
          autoCorrect={false}
          autoCapitalize="none"
          onEndEditing={() => {}}
          onSubmitEditing={() => {}}
          onChangeValue={setSearch}
        />
      </Content>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollView} onScroll={() => Keyboard.dismiss()}>
        <Content>
          {shouldDisplayResults &&
            results.map((result) => (
              <TouchableOpacity key={result.id} onPress={() => handleItemPress(result.id)} style={styles.row} activeOpacity={0.8}>
                <Text size={5} style={styles.item} numberOfLines={1} ellipsizeMode="tail">
                  {result.name}
                </Text>

                <Icon variant="outline" name="ArrowRight" size="xs" />
              </TouchableOpacity>
            ))}
        </Content>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  item: {
    lineHeight: theme.dimension.core["300"],
    maxWidth: "90%",
  },
  scrollView: {
    paddingBottom: theme.spacing.page.insets.bottom,
  },
}));
