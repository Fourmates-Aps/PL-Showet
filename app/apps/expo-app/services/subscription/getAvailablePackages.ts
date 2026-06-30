import { getOfferings } from "./getOfferings";
import { Packages } from "./types";

export const getAvailablePackages = async (): Promise<Packages> => {
  const offerings = await getOfferings();

  if (!offerings.all.standard) {
    throw new Error("No current offerings found");
  }

  return offerings.current?.availablePackages ?? [];
}