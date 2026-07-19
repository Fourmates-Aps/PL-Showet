import { Slot } from "expo-router";
import { SettingsSidebarLayout } from "@/components/settings/SettingsSidebarLayout";

export default function SettingsLayoutWeb() {
  return (
    <SettingsSidebarLayout>
      <Slot />
    </SettingsSidebarLayout>
  );
}
