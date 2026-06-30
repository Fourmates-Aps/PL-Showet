import { Stack } from "expo-router";

export default function CollectionLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: {} }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
