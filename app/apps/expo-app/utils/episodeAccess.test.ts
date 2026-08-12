import { accessTypeOf, flagsForAccessType, canPlayFormat, isFormatPremium } from "./episodeAccess";

const ep = (premium: boolean, video_premium: boolean) => ({ premium, video_premium });

test("accessTypeOf maps the three canonical shapes", () => {
  expect(accessTypeOf(ep(false, false))).toBe("free");
  expect(accessTypeOf(ep(true, true))).toBe("member");
  expect(accessTypeOf(ep(false, true))).toBe("audio_free_video_premium");
});

test("accessTypeOf treats premium-audio-only as member (both formats gated)", () => {
  expect(accessTypeOf(ep(true, false))).toBe("member");
});

test("flagsForAccessType round-trips the canonical types", () => {
  expect(flagsForAccessType("free")).toEqual({ premium: false, video_premium: false });
  expect(flagsForAccessType("member")).toEqual({ premium: true, video_premium: true });
  expect(flagsForAccessType("audio_free_video_premium")).toEqual({ premium: false, video_premium: true });
});

test("canPlayFormat gates by format + membership", () => {
  const mixed = ep(false, true);
  expect(canPlayFormat(mixed, "audio", false)).toBe(true); // audio free
  expect(canPlayFormat(mixed, "video", false)).toBe(false); // video premium, not member
  expect(canPlayFormat(mixed, "video", true)).toBe(true); // member
});

test("isFormatPremium reads the right flag", () => {
  expect(isFormatPremium(ep(false, true), "audio")).toBe(false);
  expect(isFormatPremium(ep(false, true), "video")).toBe(true);
});
