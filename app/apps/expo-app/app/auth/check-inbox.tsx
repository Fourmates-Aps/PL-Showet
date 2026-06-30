import { Content } from "@/components/Content";
import { Icon } from "@/components/icon/Icon";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { StyleSheet } from "react-native-unistyles";

function CheckInbox() {
  return (
    <Screen variant="bare" scrollEnabled={false}>
      <Content style={styles.container}>
        <Icon name="CircleCheck" size="xxl" style={styles.icon} />

        <Text variant="h2" align="center">
          Tjek din indbakke
        </Text>

        <Text align="center" style={styles.body}>
          Vi har sendt dig en email med et link til at nulstille din adgangskode.
        </Text>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  body: {
    maxWidth: 260,
  },
  icon: {
    marginBottom: theme.dimension.core[100],
  },
}));

export default CheckInbox;
