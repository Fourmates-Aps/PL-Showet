import { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { webAsset } from "@/utils/webAsset";

// Web plays the compressed MP4 progressively. The file is encoded with
// +faststart (moov atom at the front) so playback starts before the whole file
// has downloaded, `preload="metadata"` avoids pulling the bytes until the user
// opens it, and a tiny poster shows instantly — the right behaviour on a slow
// or flaky connection.
const SRC = "/images/hairplant/om-hairplant/om-hairplant.mp4";
const POSTER = "/images/hairplant/om-hairplant/om-hairplant-poster.jpg";
const LOGO = "/images/hairplant/hairplant-wordmark-white.png";

// Hairplant brand theme.
const TEAL = "#1E3233";
const OLIVE = "#DADC9D";

export function OmVideo({ visible, onClose, onBook }: { visible: boolean; onClose: () => void; onBook?: () => void }) {
  if (!visible || typeof document === "undefined") return null;
  // Portal to <body>: on the public page this renders inside PageShell's
  // ScrollView, whose transform would otherwise trap position:fixed inside the
  // scroll content (you'd have to scroll up to see it). The portal anchors the
  // overlay to the viewport so it pops over everything, wherever you've scrolled.
  return createPortal(
    <div style={backdrop} onClick={onClose} role="button" aria-label="Luk">
      <div style={card} onClick={(e) => e.stopPropagation()}>
        <div style={header}>
          <img src={webAsset(LOGO)} alt="Hairplant" style={logo} />
          <button style={close} onClick={onClose} aria-label="Luk">
            ✕
          </button>
        </div>
        <video
          src={webAsset(SRC)}
          poster={webAsset(POSTER)}
          controls
          autoPlay
          muted
          playsInline
          preload="metadata"
          style={video}
        />
        {onBook && (
          <div style={footer}>
            <button style={cta} onClick={onBook}>
              <span style={ctaTitle}>BOOK EN TID I DAG</span>
              <span style={ctaSub}>Gratis &amp; uforpligtende snak med Team Hairplant</span>
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

const backdrop: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  background: "rgba(5,8,9,0.92)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};
const card: CSSProperties = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  width: "100%",
  maxWidth: 420,
  maxHeight: "94%",
  borderRadius: 20,
  overflow: "hidden",
  background: TEAL,
  border: `2px solid ${OLIVE}`,
  boxShadow: "0 24px 60px -20px rgba(0,0,0,0.8), 0 0 0 4px rgba(218,220,157,0.12)",
};
const header: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  position: "relative",
  padding: "12px 14px",
  background: TEAL,
  borderBottom: `1px solid rgba(218,220,157,0.28)`,
};
const logo: CSSProperties = { height: 22, width: "auto", objectFit: "contain" };
const video: CSSProperties = {
  width: "100%",
  flex: 1,
  minHeight: 0,
  aspectRatio: "9 / 16",
  objectFit: "contain",
  background: "#0A0710",
  display: "block",
};
const close: CSSProperties = {
  position: "absolute",
  top: "50%",
  right: 10,
  transform: "translateY(-50%)",
  width: 30,
  height: 30,
  borderRadius: 999,
  border: "none",
  cursor: "pointer",
  color: TEAL,
  fontSize: 15,
  fontWeight: 700,
  background: OLIVE,
};
const footer: CSSProperties = { padding: 12, background: TEAL, borderTop: `1px solid rgba(218,220,157,0.28)` };
const cta: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 2,
  width: "100%",
  padding: "12px 14px",
  borderRadius: 12,
  border: "none",
  cursor: "pointer",
  background: OLIVE,
  color: TEAL,
};
const ctaTitle: CSSProperties = { fontFamily: "Anton, sans-serif", fontSize: 16, letterSpacing: 0.4, textTransform: "uppercase" };
const ctaSub: CSSProperties = { fontSize: 11.5, fontWeight: 600, opacity: 0.85 };
