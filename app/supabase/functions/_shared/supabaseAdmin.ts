import { createClient } from "jsr:@supabase/supabase-js@2.57.4";
import type { Database } from "../_types/database.types.ts";

export const supabaseAdmin = createClient<Database>(
  "https://cbcjdibvxujfpdkqnpsz.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNiY2pkaWJ2eHVqZnBka3FucHN6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTk0NjMxOCwiZXhwIjoyMDU3NTIyMzE4fQ.J53jpbAFhI5t22aegG3SfUnP3SSuIh30FAIr_vrd9xg"
);
