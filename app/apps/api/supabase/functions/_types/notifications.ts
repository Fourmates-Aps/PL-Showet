import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Tables } from "./database.types.ts";

import {
  type ExpoPushReceipt,
  type ExpoPushTicket,
  type ExpoPushMessage,
} from "npm:expo-server-sdk@4.0.0";
import z from "npm:zod";
import { publicFixturesMatchesRowSchema, publicFixturesRoundsRowSchema } from "./database.schemas.ts";

export type {
  ExpoPushMessage,
  ExpoPushReceipt,
  ExpoPushTicket
};

export type NotificationType = keyof Omit<Tables<"notifications">, "user_id" | "expo_push_tokens">;  

export type NotificationRecipient = {
  token: string;
  user_id: string;
};

export type NotificationData = Record<string, unknown>;

export type NotifyProps = {
  type: NotificationType;
  data: NotificationData;
  messages: ExpoPushMessage[];
};

export const fixturesMatchesUpdateSchema = z.object({
  table: z.literal("fixtures_matches"),
  type: z.literal("UPDATE"),
  record: publicFixturesMatchesRowSchema,
  old_record: publicFixturesMatchesRowSchema,
});

export const fixturesRoundsUpdateSchema = z.object({
  table: z.literal("fixtures_rounds"),
  type: z.literal("UPDATE"),
  record: publicFixturesRoundsRowSchema,
  old_record: publicFixturesRoundsRowSchema,
});

export const fixturesRoundsInsertSchema = z.object({
  table: z.literal("fixtures_rounds"),
  type: z.literal("INSERT"),
  record: publicFixturesRoundsRowSchema,
  old_record: z.null(),
});

export const fixturesDeadlineSchema = z.object({
  
});