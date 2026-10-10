// eslint-disable-next-line no-restricted-imports -- mirrors the web page, which styles RN primitives directly.
import { Image, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { PageHero, PageShell } from "@/components/landing/PageShell";
import { MemberBenefits } from "@/components/landing/MemberBenefits";
import { webAsset } from "@/utils/webAsset";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Native twin of `om-pl-showet.web.tsx`. Same copy, same section order, same
 * type scale; the story photo's CSS scrim is drawn with `expo-linear-gradient`
 * from the same three stops, and both images resolve through `webAsset`.
 */

const STORY = [
  "PL Showet er fan-dækning af Premier League - leveret af fans, for fans.\nVi har eksisteret siden 2021 og har til formål at skabe en faglig seriøs dækning af verdens bedste liga med et tvist af underholdning og hygge.",
  "Vi går meget op i at samtalen omkring den liga vi alle elsker skal foregå i øjenhøjde med vores ligesindede, nemlig andre Premier League-fans, hvorfor vi gør en dyd ud af at afholde events, komme afsted på halvårlige grupperejser & i det hele taget bare snakke og dyrke passionen med vores medfans.",
  "Vores mission er at skabe det fedeste klubhus for fans af engelsk fodbold på dansk grund.",
  "Vi håber du vil være med ombord!",
];

/* linear-gradient(180deg, rgba(13,0,19,0.9) 0%, rgba(13,0,19,0.78) 45%, rgba(13,0,19,0.85) 100%) */
const SCRIM_COLORS: readonly [string, string, ...string[]] = ["rgba(13,0,19,0.9)", "rgba(13,0,19,0.78)", "rgba(13,0,19,0.85)"];
const SCRIM_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.45, 1];

const Story = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.section}>
      {/* The source photo is 6802×4535 (~118 MB decoded). Android decodes network images at full size
          unless told to resize, and refuses to draw a bitmap over 100 MB — so without this the page crashes
          there. "resize" decodes at the view's size instead. iOS ignores the prop; it already downsamples. */}
      <Image source={{ uri: webAsset("/images/app/om-pl-showet.JPG") }} style={styles.storyBg} resizeMode="cover" resizeMethod="resize" />
      <LinearGradient
        colors={SCRIM_COLORS}
        locations={SCRIM_LOCATIONS}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.storyScrim}
      />
      <View style={styles.storyInner}>
        <Text style={styles.kicker}>VORES HISTORIE</Text>
        <Text style={[styles.storyHeading, isDesktop && styles.storyHeadingDesktop]}>FANPERSPEKTIVET PÅ PREMIER LEAGUE</Text>
        {STORY.map((p) => (
          <Text key={p.slice(0, 24)} style={styles.storyText}>
            {p}
          </Text>
        ))}
      </View>
    </View>
  );
};

export default function OmPlShowetPage() {
  return (
    <PageShell
      metaTitle="Om PL Showet"
      metaDescription="PL Showet er Danmarks hyggeligste Premier League-klubhus — for dig, der lever og ånder for engelsk fodbold."
    >
      {/* IAP disabled: `hideCta` suppresses PageHero's default "BLIV MEDLEM"
          button, which led to /priser — a page that no longer sells anything in
          the app. The web twin keeps it, since the site still sells there. */}
      <PageHero
        eyebrow="OM OS"
        title={"OM\nPL SHOWET"}
        subtitle="Danmarks hyggeligste PL-klubhus — for dig, der lever og ånder for engelsk fodbold."
        bgImage="/images/app/become-member-3.jpg"
        hideCta
      />
      <Story />
      <MemberBenefits />
    </PageShell>
  );
}

const styles = StyleSheet.create({
  section: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0D0013",
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },
  storyBg: {
    ...StyleSheet.absoluteFillObject,
  },
  storyScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  kicker: {
    fontFamily: "InterBold",
    fontSize: 11,
    color: "#D0AE55",
    letterSpacing: 2,
    marginBottom: 14,
  },
  storyInner: {
    position: "relative",
    zIndex: 1,
    /* The web file adds this gutter inside its centred column, and unistyles
       `_web` blocks are not breakpoint-scoped — so it applies at phone width too.
       Native has no centred column, so the gutter has to be stated explicitly or
       the content sits closer to the screen edge than it does on the site. */
    paddingHorizontal: 16,
  },
  storyHeading: {
    fontFamily: "Anton",
    fontSize: 30,
    color: "#FAF9FB",
    lineHeight: 38,
    ...antonLineBox(30, 38, 24),
  },
  storyHeadingDesktop: {
    fontSize: 42,
    lineHeight: 50,
  },
  storyText: {
    fontFamily: "Inter",
    fontSize: 16,
    color: "rgba(250,249,251,0.6)",
    lineHeight: 28,
    marginBottom: 18,
    maxWidth: 680,
  },
});
