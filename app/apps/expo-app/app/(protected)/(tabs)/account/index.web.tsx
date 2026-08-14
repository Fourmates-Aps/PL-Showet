import { Redirect } from "expo-router";

// On web the home page (`/`, "Profil" in the sidebar) is now the member
// dashboard/profile, so the old standalone account dashboard is redundant.
// Send `/account` to the home layout instead of rendering a duplicate.
export default function AccountWeb() {
  return <Redirect href="/" />;
}
