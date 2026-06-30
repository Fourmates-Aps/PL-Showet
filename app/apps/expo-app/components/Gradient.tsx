import { LinearGradient } from "expo-linear-gradient";
import { withUnistyles } from "react-native-unistyles";

export const Gradient = {
  ButtonPrimary: withUnistyles(LinearGradient, (theme) => theme.color.gradient.buttonPrimary),
  ButtonSecondary: withUnistyles(LinearGradient, (theme) => theme.color.gradient.buttonSecondary),
  ButtonDisabled: withUnistyles(LinearGradient, (theme) => theme.color.gradient.buttonDisabled),
  EmptyFixtures: withUnistyles(LinearGradient, (theme) => theme.color.gradient.emptyFixtures),
  Card: withUnistyles(LinearGradient, (theme) => theme.color.gradient.card),
  Promotion: withUnistyles(LinearGradient, (theme) => theme.color.gradient.promotion),
  Elevated: withUnistyles(LinearGradient, (theme) => theme.color.gradient.elevated),
  BottomOverlay: withUnistyles(LinearGradient, (theme) => theme.color.gradient.bottomOverlay),
  Input: withUnistyles(LinearGradient, (theme) => theme.color.gradient.input),
  MediaPlayer: withUnistyles(LinearGradient, (theme) => theme.color.gradient.mediaPlayer),
} as const;
