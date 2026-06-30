import { publicContentRowSchema } from "auth/supabase/database.schemas";
import { z } from "zod";

export type Content = z.infer<typeof publicContentRowSchema>;
