import { supabase } from "../client";
import { AuthPayload } from "./types";

export const sendPasswordRecoveryEmail = ({ email }: Pick<AuthPayload, "email">) => supabase.auth.resetPasswordForEmail(email);
