import { Redirect } from 'expo-router';

// Native stub for the public /oplev-rejser route. The travel marketing page is
// web-only (`oplev-rejser.web.tsx`); native users reach travel through the
// member tab, so an unauthenticated native hit is sent to the landing.
export default function OplevRejserNative() {
  return <Redirect href="/welcome" />;
}
