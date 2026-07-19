import { wait } from "@/utils/wait";
import { InputRef, SelectRef } from "./types";

export const focus = async (refs: React.RefObject<(InputRef | SelectRef)[]>, index: number) => {
  if (refs.current?.[index] === null) return;

  await wait(100);
  (refs.current?.[index] as any)?.focus();
};
