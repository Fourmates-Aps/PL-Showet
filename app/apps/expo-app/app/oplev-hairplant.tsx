import { Redirect } from "expo-router";

// The public hairplant page now lives at /hairplant itself (a shared route).
// Keep this path working by redirecting any old /oplev-hairplant links there.
export default function OplevHairplantRedirect() {
  return <Redirect href="/hairplant" />;
}
