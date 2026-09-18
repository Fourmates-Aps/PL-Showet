import { isIOS } from "@/utils/isIOS";

/** Anton's natural line height: hhea ascender 2409 + descender 674, over 2048 units per em. */
const ANTON_LINE_HEIGHT = (2409 + 674) / 2048;

/**
 * Puts Anton set with a tight `lineHeight` where the website and Android draw it, and stops iOS
 * slicing the tops off the letters.
 *
 * When `lineHeight` is below the font's natural height, iOS skips React Native's centring
 * (`RCTApplyBaselineOffsetForRange` returns early) and TextKit keeps the descender, so the glyphs
 * ride up by half the missing leading and whatever passes the view's top edge is cut off. Android's
 * `CustomLineHeightSpan` splits the leading evenly the way CSS does, so it already matches the site.
 *
 * On iOS this moves the glyphs down by that half-leading with `paddingTop` and hands the same amount
 * back through `marginBottom`, so the box the layout sees is unchanged. Pass the style's own
 * `marginBottom` in rather than setting it beside the spread. Elsewhere it returns just that margin.
 */
export const antonLineBox = (fontSize: number, lineHeight: number, marginBottom = 0) => {
  const halfLeading = (fontSize * ANTON_LINE_HEIGHT - lineHeight) / 2;
  // Nothing to give back and nothing to fix: return no keys at all, so a style composed after this
  // one still decides its own `marginBottom`.
  if (!isIOS || halfLeading <= 0) return marginBottom === 0 ? {} : { marginBottom };
  return { paddingTop: halfLeading, marginBottom: marginBottom - halfLeading };
};
