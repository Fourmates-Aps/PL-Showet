import { Slot } from "expo-router";
import { SettingsSidebarLayout } from "@/components/settings/SettingsSidebarLayout";

export default function AccountLayoutWeb() {
  return (
    <SettingsSidebarLayout>
      <Slot />
    </SettingsSidebarLayout>
  );
}
