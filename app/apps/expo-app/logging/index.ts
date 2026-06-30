import * as Sentry from "@sentry/react-native";

export const log = (e: unknown, extra: Record<string, unknown> = {}) => {
  const err = e instanceof Error ? e : typeof e === "string" ? new Error(e) : new Error("Unknown error");

  if (__DEV__) {
    console.error(err);
    return;
  }

  Sentry.captureException(err, { extra });
};