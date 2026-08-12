import { IconDeviceTv } from "@tabler/icons-react-native";
import { usePlayer } from "./usePlayer";

/**
 * Safari AirPlay launcher. Rendered only once `PlayerProvider` has confirmed
 * (via `webkitplaybacktargetavailabilitychanged`) that an AirPlay receiver is
 * reachable — hidden entirely on non-Safari browsers or when no target is
 * available.
 */
export const AirPlayButton = () => {
  const { airplayAvailable, showAirPlay } = usePlayer();

  if (!airplayAvailable) return null;

  return (
    <button
      type="button"
      onClick={showAirPlay}
      aria-label="AirPlay til enhed"
      title="AirPlay"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 36,
        height: 36,
        border: "none",
        background: "transparent",
        color: "#FAF9FB",
        opacity: 0.75,
        cursor: "pointer",
        flexShrink: 0,
      }}
    >
      <IconDeviceTv size={20} color="#FAF9FB" />
    </button>
  );
};
