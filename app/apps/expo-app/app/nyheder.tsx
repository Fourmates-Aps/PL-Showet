import { Redirect } from 'expo-router';

// Native stub — marketing page is web-only.
export default function NyhederNative() {
  return <Redirect href="/welcome" />;
}
