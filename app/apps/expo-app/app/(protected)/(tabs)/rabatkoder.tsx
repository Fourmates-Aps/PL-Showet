import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconGiftFilled, IconStarFilled } from "@tabler/icons-react-native";
import { Redirect } from "expo-router";
import { Content } from "@/components/Content";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { useUserProfile } from "@/api/profile";
import { isMember } from "@/utils/isMember";

const GOLD = "#D0AE55";

interface Deal {
  key: string;
  name: string;
  image: { uri: string };
  imageMode: "cover" | "contain";
  imageBg?: string;
  headline: string;
  code?: string;
}

// Same real partner deals as the web dashboard's rabatkoder.web.tsx.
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
  },
];

const DealCard = ({ deal }: { deal: Deal }) => (
  <View style={styles.dealCard}>
    <View style={[styles.dealImageWrap, deal.imageBg && { backgroundColor: deal.imageBg }]}>
      <Image
        source={deal.image}
        style={[styles.dealImage, deal.imageMode === "contain" && styles.dealImageContain]}
        resizeMode={deal.imageMode}
      />
    </View>
    <View style={styles.dealBody}>
      <Text variant="body" style={styles.dealLabel}>
        {deal.name}
      </Text>
      <Text variant="body" style={styles.dealHeadline}>
        {deal.headline}
      </Text>
      {deal.code ? (
        <View style={styles.codePill}>
          <Text variant="body" style={styles.codeLabel}>
            Kode:
          </Text>
          <Text variant="body" style={styles.codeValue} selectable>
            {deal.code}
          </Text>
        </View>
      ) : (
        <View style={styles.giftBtn}>
          <IconGiftFilled size={20} color={GOLD} />
        </View>
      )}
    </View>
  </View>
);

export default function RabatkoderScreen() {
  const { data: profile } = useUserProfile();

  if (!isMember(profile)) {
    return <Redirect href="/member" />;
  }

  return (
    <Screen variant="bare">
      <Content>
        <Text variant="h2">Rabatkoder</Text>
        <Text variant="body" color="secondary">
          Som medlem af PL Showet får du adgang til eksklusive rabatter hos vores samarbejdspartnere.
        </Text>

        <View style={styles.dealsList}>
          {DEALS.map((deal) => (
            <DealCard key={deal.key} deal={deal} />
          ))}
        </View>

        <View style={styles.notice}>
          <View style={styles.noticeIcon}>
            <IconStarFilled size={18} color={GOLD} />
          </View>
          <View style={styles.noticeTextWrap}>
            <Text variant="body" style={styles.noticeTitle}>
              Flere rabatter er på vej!
            </Text>
            <Text variant="body" color="secondary">
              Vi arbejder løbende på at få endnu flere eksklusive fordele til dig som medlem.
            </Text>
          </View>
        </View>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dealsList: {
    gap: 16,
    marginTop: 24,
    marginBottom: 24,
  },
  dealCard: {
    backgroundColor: "#1C1625",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  dealImageWrap: {
    width: "100%",
    height: 150,
    backgroundColor: "#12001a",
    alignItems: "center",
    justifyContent: "center",
  },
  dealImage: {
    width: "100%",
    height: "100%",
  },
  dealImageContain: {
    width: "70%",
    height: "70%",
  },
  dealBody: {
    padding: 20,
    gap: 8,
  },
  dealLabel: {
    color: GOLD,
    letterSpacing: 1.2,
  },
  dealHeadline: {
    fontWeight: "700",
  },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.35)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 4,
  },
  codeLabel: {
    color: "#9CA3AF",
  },
  codeValue: {
    color: GOLD,
    fontWeight: "700",
  },
  giftBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(208,174,85,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#1C1625",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 20,
  },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(208,174,85,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  noticeTextWrap: {
    flex: 1,
    gap: 2,
  },
  noticeTitle: {
    fontWeight: "700",
  },
});
