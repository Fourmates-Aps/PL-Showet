import { Redirect } from "expo-router";

// The public player screen is an app surface: plshowet.dk plays public episodes
// inline on /oplev-podcasts and needs no separate route. This twin exists so the
// native screen stays native-only while still generating a typed route.
export default function PublicPlayerWeb() {
  return <Redirect href="/oplev-podcasts" />;
}
