import { IconRewindBackward10, IconRewindBackward15, IconRewindForward10, IconRewindForward15 } from "@tabler/icons-react-native";
import { useIsMember } from "@/utils/useUserProfile";
import { AirPlayButton } from "./AirPlayButton.web";
import { CastButton } from "./CastButton.web";
import { usePlayer } from "./usePlayer";
import type { PlayerApi } from "./usePlayer";

const GOLD = "#DFB50C";
const GOLD_SOFT = "#F4D77A";

const fmt = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const timeStyle = { fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" as const };

const upgradeBanner = (onUpgrade: () => void, dark = false) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, width: "100%" }}>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 700, fontSize: 14, color: dark ? "#FAF9FB" : undefined }}>Forhåndsvisningen er slut</div>
      <div style={{ fontSize: 12, opacity: 0.6, color: dark ? "#FAF9FB" : undefined }}>Bliv medlem for at se hele afsnittet.</div>
    </div>
    <button
      type="button"
      onClick={onUpgrade}
      style={{ background: GOLD, color: "#0D0013", border: "none", borderRadius: 3, padding: "10px 18px", fontWeight: 700, fontSize: 12, letterSpacing: 1, cursor: "pointer", textTransform: "uppercase", flexShrink: 0 }}
    >
      Bliv medlem
    </button>
  </div>
);

/**
 * Full-screen "now playing" view — rendered when `view === "full"`. Audio branch
 * ports the circular art + sonar sound-wave UI from `PodcastAudioPlayer.web.tsx`;
 * video branch hosts the provider's shared `videoEl` (rendered by
 * `PlayerProvider.web.tsx`, filled into the theater when `view === "full" &&
 * format === "video"`) and layers transport controls as an overlay on top of it —
 * this component never renders a `<video>` of its own.
 */
export const FullNowPlaying = () => {
  const player = usePlayer();
  const isMember = useIsMember();
  const { current, view, format } = player;

  if (view !== "full" || !current) return null;

  return format === "video" ? <VideoTheater player={player} /> : <AudioNowPlaying player={player} isMember={isMember} />;
};

const AudioNowPlaying = ({ player, isMember }: { player: PlayerApi; isMember: boolean }) => {
  const { current, isPlaying, position, seekMax, previewEnded, speed } = player;
  if (!current) return null;

  const artwork = current.image ?? `https://image.mux.com/${current.playback_id}/thumbnail.jpg`;
  const collection = current.collection ?? "Podcast";
  const ringColor = isMember ? "rgba(223,181,12,0.6)" : "rgba(140,120,230,0.55)";
  const artBorder = isMember ? GOLD : "#FAF9FB";
  const iconColor = isMember ? GOLD_SOFT : "#FAF9FB";
  const ART = "clamp(200px, 52vw, 300px)";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1400,
        display: "flex",
        flexDirection: "column",
        background: "radial-gradient(120% 80% at 50% 0%, #1D1029 0%, #0D0013 58%)",
        color: "#FAF9FB",
      }}
    >
      <style>{`
        @keyframes plsSonar { 0% { transform: translate(-50%, -50%) scale(0.72); opacity: 0.55; } 100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0; } }
        @keyframes plsArtPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
        @keyframes plsGlowSpin { to { transform: rotate(360deg); } }
      `}</style>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 20px" }}>
        <span style={{ fontSize: 11, letterSpacing: 1.6, fontWeight: 700, opacity: 0.55, textTransform: "uppercase" }}>Afspiller nu</span>
        <button
          type="button"
          onClick={player.collapse}
          aria-label="Minimer afspiller"
          style={{ width: 40, height: 40, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.16)", background: "rgba(255,255,255,0.05)", color: "#FAF9FB", cursor: "pointer", fontSize: 22, lineHeight: 1 }}
        >
          ⌄
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, padding: "0 24px", overflowY: "auto" }}>
        <div style={{ position: "relative", width: ART, height: ART, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                border: `2px solid ${ringColor}`,
                transform: "translate(-50%, -50%)",
                animation: `plsSonar 2.8s ease-out ${i * 0.9}s infinite`,
                animationPlayState: isPlaying ? "running" : "paused",
                opacity: isPlaying ? undefined : 0,
              }}
            />
          ))}
          <div
            style={{
              position: "absolute",
              width: "112%",
              height: "112%",
              borderRadius: "50%",
              background: `conic-gradient(from 0deg, transparent 0deg, ${isMember ? "rgba(223,181,12,0.5)" : "rgba(140,120,230,0.5)"} 120deg, transparent 260deg)`,
              filter: "blur(8px)",
              animation: "plsGlowSpin 9s linear infinite",
              animationPlayState: isPlaying ? "running" : "paused",
            }}
          />
          <img
            src={artwork}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              objectFit: "cover",
              border: `4px solid ${artBorder}`,
              background: "#1a1020",
              boxShadow: isMember ? "0 0 44px rgba(223,181,12,0.4)" : "0 20px 44px rgba(0,0,0,0.6)",
              position: "relative",
              zIndex: 2,
              animation: isPlaying ? "plsArtPulse 3.4s ease-in-out infinite" : "none",
            }}
          />
        </div>

        <div style={{ textAlign: "center", maxWidth: 560 }}>
          <div style={{ fontSize: 11, letterSpacing: 1.5, fontWeight: 700, color: isMember ? GOLD : "#9CA3AF", textTransform: "uppercase", marginBottom: 8 }}>{collection}</div>
          <div style={{ fontFamily: "Anton", fontSize: "clamp(22px, 5vw, 30px)", lineHeight: 1.15, marginBottom: 12 }}>{current.title}</div>
          {current.description ? (
            <div style={{ fontSize: 13.5, lineHeight: 1.6, opacity: 0.6, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{current.description}</div>
          ) : null}
        </div>
      </div>

      <div style={{ padding: "16px 24px calc(26px + env(safe-area-inset-bottom))", maxWidth: 620, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
        {previewEnded && <div style={{ marginBottom: 18 }}>{upgradeBanner(player.onUpgrade)}</div>}

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={timeStyle}>{fmt(position)}</span>
          <input
            type="range"
            min={0}
            max={seekMax}
            step={1}
            value={Math.min(position, seekMax)}
            onChange={(e) => player.seek(Math.min(Number(e.target.value), seekMax))}
            style={{ flex: 1, accentColor: GOLD, cursor: "pointer" }}
            aria-label="Søgning"
          />
          <span style={timeStyle}>{fmt(seekMax)}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginTop: 22 }}>
          <button
            type="button"
            onClick={player.cycleSpeed}
            aria-label="Afspilningshastighed"
            style={{ minWidth: 46, height: 34, border: isMember ? "1px solid rgba(223,181,12,0.5)" : "1px solid rgba(255,255,255,0.22)", borderRadius: 17, background: "transparent", color: isMember ? GOLD_SOFT : "#FAF9FB", cursor: "pointer", fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
          >
            {`${speed}×`}
          </button>
          <button
            type="button"
            onClick={() => player.skip(-15)}
            aria-label="15 sekunder tilbage"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, border: "none", background: "transparent", color: iconColor, cursor: "pointer" }}
          >
            <IconRewindBackward15 size={30} color={iconColor} />
          </button>
          <button
            type="button"
            onClick={previewEnded ? player.onUpgrade : player.toggle}
            aria-label={previewEnded ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
            style={{
              width: 74,
              height: 74,
              borderRadius: "50%",
              border: "none",
              background: isMember ? "radial-gradient(circle at 34% 28%, #F4D77A 0%, #DFB50C 56%, #B8930A 100%)" : "#DFB50C",
              boxShadow: isMember ? "0 0 0 1px rgba(244,215,122,0.7), 0 6px 26px rgba(223,181,12,0.55)" : "0 6px 20px rgba(0,0,0,0.4)",
              color: "#130019",
              cursor: "pointer",
              fontSize: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {previewEnded ? "🔒" : player.isLoading ? "…" : isPlaying ? "❚❚" : "►"}
          </button>
          <button
            type="button"
            onClick={() => player.skip(15)}
            aria-label="15 sekunder frem"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, border: "none", background: "transparent", color: iconColor, cursor: "pointer" }}
          >
            <IconRewindForward15 size={30} color={iconColor} />
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <CastButton />
            <AirPlayButton />
          </div>
        </div>
      </div>
    </div>
  );
};

const VideoTheater = ({ player }: { player: PlayerApi }) => {
  const { current, isPlaying, position, seekMax, previewEnded, speed, muted } = player;
  if (!current) return null;

  const isPreview = !!previewEnded;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1600, pointerEvents: "none" }}>
      {/* Top scrim: title + collapse. The video itself sits behind this, owned by
          PlayerProvider — clicks on the transparent middle fall through to it. */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          padding: "14px 16px 40px",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.7), rgba(0,0,0,0))",
          pointerEvents: "auto",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "InterSemiBold", fontSize: 16, color: "#FFFFFF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{current.title}</div>
          <div style={{ fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1, color: "rgba(255,255,255,0.6)", marginTop: 3 }}>{current.tag ?? "VIDEO"}</div>
        </div>
        <button
          type="button"
          onClick={player.collapse}
          aria-label="Minimer afspiller"
          style={{ width: 40, height: 40, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.3)", color: "#FFFFFF", cursor: "pointer", fontSize: 22, lineHeight: 1, flexShrink: 0 }}
        >
          ⌄
        </button>
      </div>

      {/* Paywall overlay. */}
      {isPreview && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            padding: 24,
            background: "rgba(13,0,19,0.82)",
            backdropFilter: "blur(3px)",
            pointerEvents: "auto",
          }}
        >
          <div style={{ maxWidth: 420, width: "100%" }}>{upgradeBanner(player.onUpgrade, true)}</div>
        </div>
      )}

      {/* Bottom scrim: seek bar + transport. */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "32px 16px 24px",
          background: "linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0))",
          pointerEvents: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <span style={{ ...timeStyle, color: "#FFFFFF" }}>{fmt(position)}</span>
          <input
            type="range"
            min={0}
            max={seekMax}
            step={1}
            value={Math.min(position, seekMax)}
            onChange={(e) => player.seek(Math.min(Number(e.target.value), seekMax))}
            style={{ flex: 1, accentColor: "#FF3366", cursor: "pointer" }}
            aria-label="Søgning"
          />
          <span style={{ ...timeStyle, color: "#FFFFFF" }}>{fmt(seekMax)}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
          <button
            type="button"
            onClick={player.cycleSpeed}
            aria-label="Afspilningshastighed"
            style={{ minWidth: 44, height: 32, border: "1px solid rgba(255,255,255,0.28)", borderRadius: 16, background: "transparent", color: "#FFFFFF", cursor: "pointer", fontSize: 12, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
          >
            {`${speed}×`}
          </button>
          <button type="button" onClick={() => player.skip(-10)} aria-label="10 sekunder tilbage" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, border: "none", background: "transparent", color: "#FFFFFF", cursor: "pointer" }}>
            <IconRewindBackward10 size={26} color="#FFFFFF" />
          </button>
          <button
            type="button"
            onClick={isPreview ? player.onUpgrade : player.toggle}
            aria-label={isPreview ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
            style={{ width: 60, height: 60, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.94)", color: "#0D0013", cursor: "pointer", fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            {isPreview ? "🔒" : player.isLoading ? "…" : isPlaying ? "❚❚" : "►"}
          </button>
          <button type="button" onClick={() => player.skip(10)} aria-label="10 sekunder frem" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, border: "none", background: "transparent", color: "#FFFFFF", cursor: "pointer" }}>
            <IconRewindForward10 size={26} color="#FFFFFF" />
          </button>
          <button
            type="button"
            onClick={player.toggleMute}
            aria-label={muted ? "Slå lyd til" : "Slå lyd fra"}
            style={{ minWidth: 44, height: 32, border: "1px solid rgba(255,255,255,0.28)", borderRadius: 16, background: "transparent", color: "#FFFFFF", cursor: "pointer", fontSize: 12, fontWeight: 700 }}
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <CastButton />
          <AirPlayButton />
        </div>
      </div>
    </div>
  );
};
