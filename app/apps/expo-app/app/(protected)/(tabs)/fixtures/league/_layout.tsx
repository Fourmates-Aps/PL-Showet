import { DrawerButton } from "@/components/DrawerButton";
import { headerPrimary } from "@/constants/headerOptions";
import { isWeb } from "@/utils/isIOS";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { ParamListBase } from "@react-navigation/native";
import { Stack } from "expo-router";

export default function LeaguesLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={({ navigation }) => ({
          ...headerPrimary,
          title: "Venneligaer",
          headerShown: true,
          headerLeft: () => <DrawerButton onPress={() => (navigation as unknown as DrawerNavigationProp<ParamListBase>).openDrawer()} />,
        })}
      />
      <Stack.Screen
        name="create"
        options={{
          ...headerPrimary,
          title: "Opret venneliga",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="find"
        options={{
          ...headerPrimary,
          title: "Find venneliga",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="join"
        options={{
          ...headerPrimary,
          title: "Bliv en del af venneligaen",
          presentation: "modal",
        }}
      />
      <Stack.Screen name="[id]" options={{ ...headerPrimary, headerShown: true, presentation: isWeb ? "card" : "modal" }} />
    </Stack>
  );
}
