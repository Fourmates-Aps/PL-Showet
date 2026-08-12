import { IconRewindBackward15, IconRewindForward15 } from "@tabler/icons-react-native";
import { CSSProperties, useEffect, useState } from "react";
import { spacing } from "@/theme/spacing";
import { useIsMember } from "@/utils/useUserProfile";
import { AirPlayButton } from "./AirPlayButton.web";
import { CastButton } from "./CastButton.web";
import { usePlayer } from "./usePlayer";

/** Below this width the single control row can't fit; the dock stacks instead. */
const NARROW_BP = 720;

const GOLD = "#DFB50C";
const GOLD_SOFT = "#F4D77A";

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

/**
 * Persistent dock above the tab bar — visible only in the "mini" view. Ports the
 * visual language of the old `WebPlayerBar` dock, but reads all state from
 * `usePlayer()` instead of owning its own `<audio>`/`<video>` element.
 */
export const MiniBar = () => {
  const player = usePlayer();
  const isMember = useIsMember();
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < NARROW_BP);

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < NARROW_BP);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const { current, view, format, isPlaying, isLoading, position, seekMax, previewEnded, speed } = player;

  if (view !== "mini" || !current) return null;

  const artwork = current.image ?? `https://image.mux.com/${current.playback_id}/thumbnail.jpg`;
  const collection = current.collection ?? (format === "video" ? "Video" : "Podcast");
  const iconColor = isMember ? GOLD_SOFT : "#FAF9FB";

  const art = (
    <img
      src={artwork}
      alt=""
      width={44}
      height={44}
      style={{
        borderRadius: 8,
        objectFit: "cover",
        background: "#1a1020",
        flexShrink: 0,
        ...(isMember ? { border: `1.5px solid ${GOLD}`, boxShadow: "0 0 12px rgba(223,181,12,0.35)" } : null),
      }}
    />
  );

  const meta = (
    <div style={{ minWidth: 0, flex: "0 1 220px" }}>
      <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{current.title}</div>
      {isMember ? (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3, minWidth: 0 }}>
          <img src="/images/pllogo.png" alt="" width={13} height={13} style={{ objectFit: "contain", flexShrink: 0 }} />
          <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.2, color: GOLD }}>MEDLEM</span>
          <span style={{ fontSize: 11, opacity: 0.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>· {collection}</span>
        </div>
      ) : (
        <div style={{ fontSize: 12, opacity: 0.6 }}>{collection}</div>
      )}
    </div>
  );

  const nowPlaying = (
    <div
      onClick={player.expand}
      role="button"
      aria-label="Åbn afspiller"
      style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: isNarrow ? 1 : "0 1 auto", cursor: "pointer" }}
    >
      {art}
      {meta}
    </div>
  );

  const skipBack = (
    <button
      type="button"
      onClick={() => player.skip(-15)}
      aria-label="15 sekunder tilbage"
      style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, border: "none", background: "transparent", color: iconColor, cursor: "pointer", flexShrink: 0 }}
    >
      <IconRewindBackward15 size={22} color={iconColor} />
    </button>
  );

  const playBtn = (
    <button
      type="button"
      onClick={previewEnded ? player.onUpgrade : player.toggle}
      aria-label={previewEnded ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
      style={{
        width: 44,
        height: 44,
        borderRadius: "50%",
        border: "none",
        background: isMember ? "radial-gradient(circle at 34% 28%, #F4D77A 0%, #DFB50C 56%, #B8930A 100%)" : "#DFB50C",
        boxShadow: isMember ? "0 0 0 1px rgba(244,215,122,0.7), 0 4px 18px rgba(223,181,12,0.5)" : "none",
        color: "#130019",
        cursor: "pointer",
        fontSize: 18,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {previewEnded ? "🔒" : isLoading ? "…" : isPlaying ? "❚❚" : "►"}
    </button>
  );

  const skipFwd = (
    <button
      type="button"
      onClick={() => player.skip(15)}
      aria-label="15 sekunder frem"
      style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, border: "none", background: "transparent", color: iconColor, cursor: "pointer", flexShrink: 0 }}
    >
      <IconRewindForward15 size={22} color={iconColor} />
    </button>
  );

  const speedBtn = (
    <button
      type="button"
      onClick={player.cycleSpeed}
      aria-label="Afspilningshastighed"
      style={{
        minWidth: 40,
        height: 30,
        border: isMember ? "1px solid rgba(223,181,12,0.5)" : "1px solid rgba(255,255,255,0.22)",
        borderRadius: 15,
        background: "transparent",
        color: isMember ? GOLD_SOFT : "#FAF9FB",
        cursor: "pointer",
        fontSize: 12,
        fontWeight: 700,
        flexShrink: 0,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {`${speed}×`}
    </button>
  );

  const seek = (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 120 }}>
      <span style={{ fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(position)}</span>
      <input
        type="range"
        min={0}
        max={seekMax}
        step={1}
        value={Math.min(position, seekMax)}
        onChange={(e) => player.seek(Math.min(Number(e.target.value), seekMax))}
        style={{ flex: 1, accentColor: "#DFB50C", cursor: "pointer" }}
        aria-label="Søgning"
      />
      <span style={{ fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(seekMax)}</span>
    </div>
  );

  const closeBtn = (
    <button
      type="button"
      onClick={player.stop}
      aria-label="Luk afspiller"
      style={{ background: "transparent", border: "none", color: "#FAF9FB", opacity: 0.6, cursor: "pointer", fontSize: 20, flexShrink: 0 }}
    >
      ✕
    </button>
  );

  const castRow = (
    <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
      <CastButton />
      <AirPlayButton />
    </div>
  );

  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: spacing.navigation.height + spacing.navigation.safeAreaInset,
        zIndex: 1000,
        background: isMember ? "linear-gradient(180deg, #1A0E26 0%, #0D0013 62%)" : "#0D0013",
        borderTop: isMember ? "1px solid rgba(223,181,12,0.55)" : "1px solid #2a1f33",
        color: "#FAF9FB",
        boxShadow: isMember ? "0 -10px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(244,215,122,0.16)" : "0 -8px 24px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {previewEnded && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", maxWidth: 900, width: "100%", margin: "0 auto", boxSizing: "border-box", borderBottom: "1px solid rgba(223,181,12,0.4)" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Forhåndsvisningen er slut</div>
            <div style={{ fontSize: 12, opacity: 0.6 }}>Bliv medlem for at høre hele afsnittet.</div>
          </div>
          <button
            type="button"
            onClick={player.onUpgrade}
            style={{ background: "#DFB50C", color: "#0D0013", border: "none", borderRadius: 3, padding: "10px 18px", fontWeight: 700, fontSize: 12, letterSpacing: 1, cursor: "pointer", flexShrink: 0, textTransform: "uppercase" }}
          >
            Bliv medlem
          </button>
        </div>
      )}

      {isNarrow ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "10px 14px", width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%" }}>
            {nowPlaying}
            {closeBtn}
          </div>
          {seek}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
            {skipBack}
            {playBtn}
            {skipFwd}
            {speedBtn}
            {castRow}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 16px", maxWidth: 900, width: "100%", margin: "0 auto", boxSizing: "border-box" } as CSSProperties}>
          {nowPlaying}
          {skipBack}
          {playBtn}
          {skipFwd}
          {speedBtn}
          {castRow}
          {seek}
          {closeBtn}
        </div>
      )}
    </div>
  );
};
