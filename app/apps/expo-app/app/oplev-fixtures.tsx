import { Redirect } from 'expo-router';

// Native stub — marketing page is web-only.
export default function OplevFixturesNative() {
  return <Redirect href="/welcome" />;
}
