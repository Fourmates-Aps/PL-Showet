import { Redirect } from "expo-router";

// The private podcast feed is an app feature: the link is handed to a podcast
// app on the device, and plshowet.dk has no counterpart for it. The route only
// exists here so `podcast-feed.tsx` is the native-only twin the rest of this
// folder uses — nothing on the site links here.
export default function PodcastFeedWeb() {
  return <Redirect href="/settings" />;
}
