import { Stack } from "expo-router";

export default function MemberLayout() {
  return (
    <Stack screenOptions={{ headerShown: true, contentStyle: {} }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="payment"
        options={{
          headerShown: false,
          headerTitle: "Bliv medlem",
          presentation: "modal",
          gestureEnabled: __DEV__,
        }}
      />
      <Stack.Screen name="success" options={{ headerShown: false, presentation: "fullScreenModal" }} />
      <Stack.Screen name="cancel" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="card" options={{ headerShown: true, headerTitle: "Medlemskort" }} />
    </Stack>
  );
}
