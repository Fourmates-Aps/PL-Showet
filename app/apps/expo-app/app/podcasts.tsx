import { Redirect } from 'expo-router';

// Native stub — marketing page is web-only.
export default function PodcastsNative() {
  return <Redirect href="/welcome" />;
}
