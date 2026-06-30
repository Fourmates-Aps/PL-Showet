import { Stack } from "expo-router";

export default function MemberLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: {} }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="benefits" />
    </Stack>
  );
}
