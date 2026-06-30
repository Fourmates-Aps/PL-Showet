import { z } from "zod";
import { cardTypeSchema } from "./Card";

const subscriptionStateSchema = z.enum(["active", "inactivated", "failed", "pending", "deleted"]);

export const subscriptionStateName: Record<SubscriptionState, string> = {
  active: "Aktivt medlemskab",
  inactivated: "Inaktivt medlemskab",
  failed: "Der er opstået en fejl ved dit medlemskab",
  pending: "Afventer betaling",
  deleted: "Medlemskab udløbet",
};

export const subscriptionSchema = z.object({
  subscription: z.object({
    state: subscriptionStateSchema,
    startDate: z.string(),
    endDate: z.string().nullable(),
    isRenewing: z.boolean(),
    isCancelled: z.boolean(),
    isPendingChange: z.boolean(),
  }),
  plan: z
    .object({
      amount: z.number(),
      name: z.string(),
    })
    .nullable(),
  card: z
    .object({
      maskedNumber: z.string(),
      expiryDate: z.string(),
      type: cardTypeSchema,
    })
    .nullable(),
});

export type Subscription = z.infer<typeof subscriptionSchema>;
export type SubscriptionState = z.infer<typeof subscriptionStateSchema>;
