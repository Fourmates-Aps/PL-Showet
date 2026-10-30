import z from "npm:zod";
import { publicClubSchema, publicFixturesMatchesRowSchema, publicFixturesRoundsRowSchema } from "../_types/database.schemas.ts";

const fixturesRoundsUpdateSchema = z.object({
  table: z.literal("fixtures_rounds"),
  type: z.literal("UPDATE"),
  record: publicFixturesRoundsRowSchema,
  old_record: publicFixturesRoundsRowSchema,
});

const fixturesRoundsInsertSchema = z.object({
  table: z.literal("fixtures_rounds"),
  type: z.literal("INSERT"),
  record: publicFixturesRoundsRowSchema,
  old_record: z.null(),
});

const fixturesRoundsSchema = z.discriminatedUnion("type", [
  fixturesRoundsInsertSchema,
  fixturesRoundsUpdateSchema,
]);

const fixturesMatchesUpdateSchema = z.object({
  table: z.literal("fixtures_matches"),
  record: publicFixturesMatchesRowSchema,
  old_record: publicFixturesMatchesRowSchema,
});

const fixturesDeadlineSchema = z.object({
  table: z.literal("cron"),
  type: z.literal("fixtures_deadline"),
});

export type FixturesRoundsInsert = z.infer<typeof fixturesRoundsInsertSchema>;
export type FixturesRoundsUpdate = z.infer<typeof fixturesRoundsUpdateSchema>;
export type FixturesMatchesUpdate = z.infer<typeof fixturesMatchesUpdateSchema>;

export const validateRequestBody = (body: unknown) => {
  const parsedBody = z.discriminatedUnion("table", [
    fixturesRoundsSchema,
    fixturesMatchesUpdateSchema,
    fixturesDeadlineSchema,
  ]).parse(body);

  if (parsedBody.table === "fixtures_rounds") {
    if (parsedBody.type === "UPDATE" && parsedBody.old_record?.published === true || parsedBody.record.published === false) {
      return {
        type: "fixtures_new_round",
        data: parsedBody,
      };
    }

    if (parsedBody.type === "INSERT" && !parsedBody.record.published) {
      return {
        type: "fixtures_round_summary",
        data: parsedBody,
      };
    }
  }

  if (parsedBody.table === "fixtures_matches") {
    return {
      type: "fixtures_correct_result",
      data: parsedBody,
    };
  }

  if (parsedBody.table === "cron") {
    if (parsedBody.type === "fixtures_deadline") {
      return {
        type: "fixtures_deadline",
        data: null,
      };
    }
  }

  return {
    shouldSendNotifications: false,
  }
}

export type ValidateRequestResponse = ReturnType<typeof validateRequestBody>;


export const sendCustomNotificationParamsSchema = z.object({
  club: publicClubSchema.optional(),
  // Optional: omit to broadcast to everyone in the audience regardless of their
  // notification-preference toggles (the "every user" option).
  type: z.union([z.literal("new_episode"), z.literal("promotional")]).optional(),
  // Membership audience filter: everyone, paying members, or free users.
  audience: z.union([z.literal("all"), z.literal("paid"), z.literal("free")]).optional().default("all"),
  title: z.string(),
  body: z.string(),
  data: z.record(z.string(), z.any()).optional(),
});