import { isIOS } from "@/utils/isIOS";
import * as dimension from "./page";

export const bottomOverlay = {
  buffer: dimension.page.height / 2,
  minHeight: isIOS ? 120 : 100,
} as const;
