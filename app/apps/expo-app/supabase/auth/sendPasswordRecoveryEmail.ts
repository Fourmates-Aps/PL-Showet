import { Platform } from "react-native";
import { supabase } from "../client";
import { AuthPayload } from "./types";

const getResetRedirectUrl = (): string | undefined => {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.origin}/auth/reset`;
  }
  return undefined;
};

export const sendPasswordRecoveryEmail = ({ email }: Pick<AuthPayload, "email">) =>
  supabase.auth.resetPasswordForEmail(email, { redirectTo: getResetRedirectUrl() });
