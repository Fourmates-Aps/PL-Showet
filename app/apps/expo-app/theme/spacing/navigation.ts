import { core } from "./core";
import { dimension } from "../dimension";
import { cot } from "@/utils/trigonometry";
import { page } from "./page";
import { isIOS } from "@/utils/isIOS";

const paddingHorizontal = page.horizontal;
const height = core[400];

const playButtonInsetWidth = cot(45 + dimension.angle.s) * height;
const playButtonPaddingRight = playButtonInsetWidth / 2;
const playButtonWidth = paddingHorizontal + playButtonPaddingRight + dimension.page.width / 5;

export const navigation = {
  paddingHorizontal,
  safeAreaInset: isIOS ? Math.max(page.bottom - 10, 0) : page.bottom,
  height,
  playButton: {
    width: playButtonWidth,
    insetWidth: playButtonInsetWidth,
    paddingRight: playButtonPaddingRight,
    initialOffset: 0,
    finalOffset: playButtonWidth,
  },
};
