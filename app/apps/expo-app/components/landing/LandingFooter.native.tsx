// eslint-disable-next-line no-restricted-imports -- mirrors the web LandingFooter, which styles RN primitives directly.
import { Image, Linking, Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, type Href } from "expo-router";

/**
 * Native twin of `LandingFooter.tsx` (see `NavBar.native.tsx`). The only change
 * is the crest, resolved through `webAsset`.
 *
 * Beyond navigation this carries the trader identity a Danish webshop is
 * required to make available (markedsføringsloven § 4 / e-handelsloven):
 * company name, CVR, physical address and contact email. Mobile-first — one
 * stacked column that opens into columns from ~720px up.
 */

/* Bundled, like the header's — see NavBar.native.tsx. Same file as the site's
   /images/pllogo.png, so the footer and header can never disagree. */
const CREST = require("@/assets/images/pllogo.png");
const EMAIL = "info@plshowet.dk";

const openMail = () => Linking.openURL(`mailto:${EMAIL}`);
const go = (href: Href) => () => router.push(href);

/** A labelled column of navigation links. */
const LinkColumn = ({ title, links }: { title: string; links: { label: string; onPress: () => void }[] }) => (
  <View style={styles.col}>
    <Text style={styles.colTitle}>{title}</Text>
    {links.map((l) => (
      <Pressable key={l.label} onPress={l.onPress} style={styles.linkHit}>
        <Text style={styles.link}>{l.label}</Text>
      </Pressable>
    ))}
  </View>
);

export const LandingFooter = () => {
  const { width } = useWindowDimensions();
  const isWide = width >= 720;

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <View style={[styles.top, isWide && styles.topWide]}>
          {/* Brand + contact */}
          <View style={styles.brandCol}>
            <View style={styles.brandRow}>
              <Image source={CREST} style={styles.crest} resizeMode="contain" />
              <Text style={styles.wordmark}>PL SHOWET</Text>
            </View>
            <Text style={styles.tagline}>Danmarks hyggeligste Premier League-klubhus.</Text>
            <Pressable onPress={openMail} style={styles.linkHit}>
              <Text style={styles.email}>{EMAIL}</Text>
            </Pressable>
          </View>

          <View style={[styles.cols, isWide && styles.colsWide]}>
            <LinkColumn
              title="Udforsk"
              links={[
                { label: "Om PL Showet", onPress: go("/om-pl-showet") },
                /* IAP disabled: "Priser" removed. /priser is a backstop in the
                   app that navigates straight back, so the link went nowhere.
                   The website's footer (LandingFooter.tsx) still has it. */
                { label: "Podcasts", onPress: go("/oplev-podcasts") },
                { label: "Rejser", onPress: go("/oplev-rejser") },
                { label: "Fixtures", onPress: go("/oplev-fixtures") },
              ]}
            />
            <LinkColumn
              title="Juridisk"
              links={[
                { label: "Privatlivspolitik", onPress: go("/privatlivspolitik") },
                { label: "Betingelser", onPress: go("/betingelser") },
                { label: "Kontakt", onPress: openMail },
              ]}
            />
          </View>
        </View>

        {/* Legally required trader identity (impressum) */}
        <View style={styles.legalBar}>
          <Text style={styles.legalText}>
            Qvortrup Media{"  ·  "}CVR 34236887{"  ·  "}Torbistvej 13, 2610 Rødovre
          </Text>
          <Text style={styles.copy}>© 2026 PL Showet</Text>
        </View>
      </View>
    </View>
  );
};

const GOLD = "#D0AE55";
const CLOUD = "#FAF9FB";

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#0A0010",
    paddingVertical: 48,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
  },
  inner: {},

  // ── Top: brand + link columns ────────────────────────────────────────────
  top: {
    flexDirection: "column",
    gap: 40,
  },
  topWide: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  brandCol: {
    gap: 14,
    maxWidth: 340,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  crest: {
    width: 40,
    height: 47,
  },
  wordmark: {
    fontFamily: "Anton",
    fontSize: 20,
    letterSpacing: 1,
    color: CLOUD,
    textTransform: "uppercase",
  },
  tagline: {
    fontFamily: "Inter",
    fontSize: 14,
    lineHeight: 22,
    color: "rgba(250,249,251,0.45)",
  },
  email: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: GOLD,
  },

  cols: {
    flexDirection: "row",
    gap: 48,
  },
  colsWide: {
    gap: 72,
  },
  col: {
    gap: 12,
  },
  colTitle: {
    fontFamily: "InterBold",
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: "rgba(250,249,251,0.35)",
    marginBottom: 2,
  },
  linkHit: {},
  link: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "rgba(250,249,251,0.7)",
  },

  // ── Bottom: legal identity bar ───────────────────────────────────────────
  legalBar: {
    marginTop: 40,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  legalText: {
    fontFamily: "Inter",
    fontSize: 12,
    color: "rgba(250,249,251,0.3)",
  },
  copy: {
    fontFamily: "Inter",
    fontSize: 12,
    color: "rgba(250,249,251,0.2)",
  },
});
