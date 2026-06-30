import { core } from "../core";

export const easing = {
  fixtures: {
    slide: core.easing.standard,
  },
  modal: {
    inOut: core.easing.expoInOut,
  },
  form: {
    inputReveal: core.easing.cubicOut,
  },
  text: {
    reveal: core.easing.cubicOut,
  },
  navigation: {
    reveal: core.easing.cubicOut,
  },
  mediaPlayer: {
    playState: core.easing.cubicInOut,
    controlsOpacityIn: core.easing.cubicIn,
    controlsOpacityOut: core.easing.cubicOut,
    controlsPosition: core.easing.cubicInOut,
    matchViewBackground: core.easing.cubicInOut,
  },
  elevatedSection: {
    reveal: core.easing.cubicOut,
  },
} as const;
