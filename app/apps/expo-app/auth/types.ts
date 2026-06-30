import { User as SupabaseUser, Session as SupabaseSession } from "@supabase/supabase-js";

export interface User extends SupabaseUser {}

export interface Session extends SupabaseSession {}
