import { core } from "../core";

export const duration = {
  fixtures: {
    slide: core.duration[400],
    arrowPressDelay: core.duration[50],
    submission: core.duration[800],
  },
  modal: {
    inOut: core.duration[400],
    hideModalDelay: core.duration[200],
  },
  form: {
    autoFocusDelay: core.duration[800],
    inputReveal: core.duration[1000],
  },
  text: {
    delay: core.duration[50],
    reveal: core.duration[1000],
    staggerDelay: core.duration[400],
  },
  navigation: {
    reveal: core.duration[800],
  },
  mediaPlayer: {
    playState: core.duration[1000],
    controlsVisibility: core.duration[600],
    matchViewBackground: core.duration[1200],
    matchViewTextDelay: core.duration[800],
  },
  elevatedSection: {
    delay: core.duration[800],
    reveal: core.duration[1200],
  },
};
