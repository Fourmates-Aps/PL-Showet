import { Tables } from "auth/supabase/database.types";

export type Notification = Omit<Tables<"notifications">, "user_id">;