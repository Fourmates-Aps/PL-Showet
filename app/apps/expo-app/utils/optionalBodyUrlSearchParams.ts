import { InputState } from "@/components/input/types";

export type ValueOrString = Pick<InputState, "value"> | string;

export const extractValues = (args: Record<string, ValueOrString>) => {
  return Object.entries(args).reduce(
    (acc, [key, rawValue]) => {
      const value = typeof rawValue === "object" && "value" in rawValue ? rawValue.value : rawValue;

      if (!value || value === "") return acc;
      return { ...acc, [key]: value };
    },
    {} as Record<string, string>,
  );
};

export const getBodyUrlSearchParams = (args: Record<string, ValueOrString>) => {
  return new URLSearchParams(extractValues(args)).toString();
};
