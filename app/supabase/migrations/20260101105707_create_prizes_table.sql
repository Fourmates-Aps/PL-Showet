-- Create fixtures_prizes table
CREATE TABLE IF NOT EXISTS "public"."fixtures_prizes" (
    "season_id" "uuid" NOT NULL,
    "round_number" smallint NOT NULL,
    "name" "text" NOT NULL,
    "price" "text",
    "link" "text",
    "image" "text",
    CONSTRAINT "fixtures_prizes_pkey" PRIMARY KEY ("season_id", "round_number")
);

ALTER TABLE "public"."fixtures_prizes" OWNER TO "postgres";

-- Add foreign key constraint
ALTER TABLE "public"."fixtures_prizes" 
    ADD CONSTRAINT "fixtures_prizes_season_round_fkey" 
    FOREIGN KEY ("season_id", "round_number") 
    REFERENCES "public"."fixtures_rounds"("season_id", "number") 
    ON UPDATE CASCADE 
    ON DELETE RESTRICT 
    NOT VALID;

-- Validate the constraint
ALTER TABLE "public"."fixtures_prizes" 
    VALIDATE CONSTRAINT "fixtures_prizes_season_round_fkey";

-- Enable Row Level Security
ALTER TABLE "public"."fixtures_prizes" ENABLE ROW LEVEL SECURITY;

-- Create policy to allow read access for all users
CREATE POLICY "Enable read access for all users" ON "public"."fixtures_prizes" FOR SELECT USING (true);

