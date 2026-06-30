/* eslint-disable no-restricted-imports */
import { supabase } from "@/supabase/client";

export const getSession = () => supabase.auth.getSession();
