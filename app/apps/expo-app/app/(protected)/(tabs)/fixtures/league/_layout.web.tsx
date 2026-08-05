import { Stack } from "expo-router";

// Web override for the native league Stack layout. The native layout shows a
// purple `headerPrimary` bar with a drawer button on every league screen; on web
// the parent fixtures/_layout.web.tsx already renders the dark pill-tab shell, so
// the league sub-routes (index / create / find / join / [id]) just render as
// plain cards inside it with no native header.
export default function LeaguesLayoutWeb() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
