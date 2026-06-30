import { core } from "@/theme/color/core";
import { Confetti as ConfettiComponent, ConfettiMethods } from "react-native-fast-confetti";

export const Confetti = ({ ref }: { ref: React.RefObject<ConfettiMethods | null> }) => {
  return <ConfettiComponent autoplay={false} ref={ref} count={800} fallDuration={6000} colors={[core["gold-500"], core["gold-700"]]} />;
};
