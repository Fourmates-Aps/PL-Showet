/* eslint-disable no-restricted-imports */
import { supabase } from "@/supabase/client";

export const getUser = () => supabase.auth.getUser();
