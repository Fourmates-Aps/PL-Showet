import { IconCast } from "@tabler/icons-react-native";
import { usePlayer } from "./usePlayer";

const GOLD = "#DFB50C";

/**
 * Google Cast (Chromecast) launcher. Rendered only once `PlayerProvider` has
 * confirmed a receiver is reachable on the network — hidden entirely on
 * non-Chrome browsers or when no Cast device is available.
 */
export const CastButton = () => {
  const { castAvailable, isCasting, startCast } = usePlayer();

  if (!castAvailable) return null;

  return (
    <button
      type="button"
      onClick={startCast}
      aria-label={isCasting ? "Caster til enhed" : "Cast til enhed"}
      title={isCasting ? "Caster" : "Cast"}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 36,
        height: 36,
        border: "none",
        background: "transparent",
        color: isCasting ? GOLD : "#FAF9FB",
        opacity: isCasting ? 1 : 0.75,
        cursor: "pointer",
        flexShrink: 0,
      }}
    >
      <IconCast size={20} color={isCasting ? GOLD : "#FAF9FB"} />
    </button>
  );
};
