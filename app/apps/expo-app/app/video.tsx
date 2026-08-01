import { Redirect } from 'expo-router';

// Native stub — marketing page is web-only.
export default function VideoNative() {
  return <Redirect href="/welcome" />;
}
