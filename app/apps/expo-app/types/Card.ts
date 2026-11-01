import { z } from "zod";

export const cardTypeSchema = z.enum([
  "unknown",
  "visa",
  "mc",
  "dankort",
  "visa_dk",
  "ffk",
  "visa_elec",
  "maestro",
  "laser",
  "amex",
  "diners",
  "discover",
  "jcb",
]);

export type CardType = z.infer<typeof cardTypeSchema>;

export const cardTypeName: Record<CardType, string> = {
  unknown: "Ukendt",
  visa: "Visa",
  mc: "Mastercard",
  dankort: "Dankort",
  visa_dk: "Visa Dankort",
  ffk: "FFK",
  visa_elec: "Visa Electron",
  maestro: "Maestro",
  laser: "Laser",
  amex: "American Express",
  diners: "Diners",
  discover: "Discover",
  jcb: "JCB",
};


