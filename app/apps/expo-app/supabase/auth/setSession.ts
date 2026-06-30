import { supabase } from "../client";

type SetSessionPayload = {
  access_token: string;
  refresh_token: string;
};

export const setSession = ({ access_token, refresh_token }: SetSessionPayload) => supabase.auth.setSession({ access_token, refresh_token });
