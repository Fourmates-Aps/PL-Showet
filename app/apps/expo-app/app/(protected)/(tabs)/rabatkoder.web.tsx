import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconCheck, IconCopy, IconGiftFilled, IconStarFilled } from "@tabler/icons-react-native";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

interface Deal {
  key: string;
  name: string;
  image: { uri: string };
  imageMode: "cover" | "contain";
  imageBg?: string;
  headline: string;
  goldWord?: string;
  code?: string;
}

// Real partner deals — codes/percentages are live business content, not
// placeholder copy. Din Hjemmebane + Old Irish Pub use the real sponsor
// crests (public/images/app/sponsors/); PL Shoppen reuses the real jersey
// photo already used on the landing page's member-benefits section.
const DEALS: Deal[] = [
  {
    key: "dhb",
    name: "DIN HJEMMEBANE",
    image: { uri: "/images/app/sponsors/dinhjemmebane.png" },
    imageMode: "contain",
    imageBg: "#2D0539",
    headline: "Spar 10% på alt hos Din Hjemmebane.",
    code: "PLSHOWET",
  },
  {
    key: "shop",
    name: "PL SHOPPEN",
    image: { uri: "/images/app/win-shirts.png" },
    imageMode: "cover",
    headline: "Spar 20% i PL Shoppen.",
    code: "Itcantgoonitcan",
  },
  {
    key: "oip",
    name: "OLD IRISH PUB",
    image: { uri: "/images/app/sponsors/Shop-designs.png" },
    imageMode: "contain",
    imageBg: "#0D0013",
    headline: "PS. Du får første øl/vand gratis på Old Irish Pub hver lørdag inden kl 13!",
    goldWord: "gratis",
  },
];

const Headline = ({ text, goldWord }: { text: string; goldWord?: string }) => {
  if (!goldWord) return <Text style={styles.dealHeadline}>{text}</Text>;
  const idx = text.indexOf(goldWord);
  if (idx === -1) return <Text style={styles.dealHeadline}>{text}</Text>;
  return (
    <Text style={styles.dealHeadline}>
      {text.slice(0, idx)}
      <Text style={styles.dealHeadlineGold}>{goldWord}</Text>
      {text.slice(idx + goldWord.length)}
    </Text>
  );
};

const DealCard = ({ deal, isDesktop, copied, onCopy }: { deal: Deal; isDesktop: boolean; copied: boolean; onCopy: () => void }) => (
  <View style={[styles.dealCard, isDesktop && styles.dealCardDesktop]}>
    <View style={[styles.dealImageWrap, isDesktop && styles.dealImageWrapDesktop, deal.imageBg && { backgroundColor: deal.imageBg }]}>
      <Image
        source={deal.image}
        style={[styles.dealImage, deal.imageMode === "contain" && styles.dealImageContain]}
        resizeMode={deal.imageMode}
      />
    </View>

    <View style={styles.dealBody}>
      <Text style={styles.dealLabel}>{deal.name}</Text>
      <Headline text={deal.headline} goldWord={deal.goldWord} />

      {deal.code ? (
        <Pressable style={styles.codePill} onPress={onCopy}>
          <Text style={styles.codeLabel}>Kode:</Text>
          <Text style={styles.codeValue}>{deal.code}</Text>
          <View style={styles.codeIconBtn}>{copied ? <IconCheck size={16} color={GOLD} /> : <IconCopy size={16} color={GOLD} />}</View>
        </Pressable>
      ) : (
        <View style={styles.giftBtn}>
          <IconGiftFilled size={20} color={GOLD} />
        </View>
      )}
    </View>
  </View>
);

export default function RabatkoderPage() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyCode = (key: string, code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1600);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / RABATKODER</Text>
        <Text style={styles.h1}>Rabatkoder</Text>
        <Text style={styles.subtitle}>Som medlem af PL Showet får du adgang til eksklusive rabatter hos vores samarbejdspartnere.</Text>

        <View style={styles.dealsList}>
          {DEALS.map((deal) => (
            <DealCard
              key={deal.key}
              deal={deal}
              isDesktop={isDesktop}
              copied={copiedKey === deal.key}
              onCopy={() => deal.code && copyCode(deal.key, deal.code)}
            />
          ))}
        </View>

        <View style={styles.notice}>
          <View style={styles.noticeIcon}>
            <IconStarFilled size={18} color={GOLD} />
          </View>
          <View style={styles.noticeTextWrap}>
            <Text style={styles.noticeTitle}>Flere rabatter er på vej!</Text>
            <Text style={styles.noticeSub}>Vi arbejder løbende på at få endnu flere eksklusive fordele til dig som medlem.</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  innerDesktop: {
    _web: {
      maxWidth: 900,
      marginHorizontal: "auto" as any,
      width: "100%",
      paddingHorizontal: 40,
      paddingTop: 32,
    },
  },
  breadcrumb: {
    fontFamily: "LatoBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 10,
  },
  h1: {
    fontFamily: "GoboldBold",
    fontSize: 32,
    color: CLOUD,
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: "Lato",
    fontSize: 14,
    color: GRAY,
    lineHeight: 22,
    marginBottom: 32,
    maxWidth: 560,
  },

  dealsList: {
    flexDirection: "column",
    gap: 16,
    marginBottom: 32,
  },
  dealCard: {
    flexDirection: "column",
    backgroundColor: PANEL,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  dealCardDesktop: {
    flexDirection: "row",
  },
  dealImageWrap: {
    width: "100%",
    height: 160,
    backgroundColor: "#12001a",
    alignItems: "center",
    justifyContent: "center",
  },
  dealImageWrapDesktop: {
    width: 260,
    height: "auto" as any,
    flexShrink: 0,
  },
  dealImage: {
    width: "100%",
    height: "100%",
  },
  dealImageContain: {
    width: "72%" as any,
    height: "72%" as any,
  },
  dealBody: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    gap: 10,
  },
  dealLabel: {
    fontFamily: "LatoBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
  },
  dealHeadline: {
    fontFamily: "LatoBold",
    fontSize: 19,
    lineHeight: 26,
    color: CLOUD,
  },
  dealHeadlineGold: {
    color: GOLD,
  },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.35)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    _web: { cursor: "pointer" as any },
  },
  codeLabel: {
    fontFamily: "Lato",
    fontSize: 13,
    color: GRAY,
  },
  codeValue: {
    fontFamily: "LatoBold",
    fontSize: 14,
    color: GOLD,
    letterSpacing: 0.5,
  },
  codeIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  giftBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 20,
  },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    fontFamily: "LatoBold",
    fontSize: 14,
    color: CLOUD,
    marginBottom: 2,
  },
  noticeSub: {
    fontFamily: "Lato",
    fontSize: 12.5,
    color: GRAY,
  },
});
