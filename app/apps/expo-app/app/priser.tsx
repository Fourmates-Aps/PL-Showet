import { Redirect } from 'expo-router';

// Native stub — the public pricing page is web-only.
export default function PriserNative() {
  return <Redirect href="/welcome" />;
}
