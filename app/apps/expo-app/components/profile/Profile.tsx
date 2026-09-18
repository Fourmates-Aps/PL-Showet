import { useProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import { Content } from "@/components/Content";
import { RoundRankings } from "@/components/fixtures/RoundRankings";
import { LifetimeStats } from "@/components/fixtures/stats/LifetimeStats";
import { StatsOverview } from "@/components/fixtures/stats/StatsOverview";
import { ProfileHeader, ProfileHeaderProps } from "@/components/profile/ProfileHeader";
import { Text } from "@/components/text/Text";
import { isWeb } from "@/utils/isIOS";
import { useIsMember } from "@/utils/useUserProfile";
import { useSelectRound } from "@/utils/useSelectRound";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Pressable } from "../Pressable";
import { Row } from "../Row";
import { ProfileMatches } from "./ProfileMatches";

export function Profile({ id, isAccountRoute }: ProfileHeaderProps) {
  const { isError } = useProfile(id);
  const isMember = useIsMember();
  const shouldDisplayRoundRankings = !isWeb && isAccountRoute;
  const { SelectSeasonModal, SelectSeasonButton, seasonId } = useSelectSeason({
    shouldSetHeaderRightButton: false,
  });
  const { SelectRound, roundIndex, roundNumber } = useSelectRound({ seasonId, activeOnly: true });

  return (
    <>
      {/* The account route used to hang these off the navigation header. That
          header is gone — it sat directly under the app's own top bar — so the
          season picker and the settings shortcut sit on the page instead. */}
      {isAccountRoute && !isWeb && (
        <Row style={styles.accountControls}>
          <SelectSeasonButton />
          <Pressable onPress={() => router.navigate("/settings")} accessibilityRole="button" accessibilityLabel="Indstillinger">
            <Icon name="Settings" size="xs" />
          </Pressable>
        </Row>
      )}

      <ProfileHeader id={id} isAccountRoute={isAccountRoute}>
        {!isAccountRoute && !isWeb && <SelectSeasonButton />}
      </ProfileHeader>

      {isAccountRoute && isMember && (
        <View style={styles.membershipCta}>
          <Button variant="secondary" iconProps={{ name: "ArrowRight", hidden: true }} onPress={() => router.push("/medlemskort")}>
            Vis medlemskort
          </Button>
        </View>
      )}

      <View style={styles.stats}>
        <LifetimeStats userId={id} />
        <SelectRound />
        <StatsOverview roundIndex={roundIndex} userId={id} animated={false} seasonId={seasonId} />
      </View>

      {shouldDisplayRoundRankings && <RoundRankings userId={id} seasonId={seasonId} />}

      {isError && (
        <Content>
          <Text align="center" variant="body">
            Kunne ikke hente profil
          </Text>
        </Content>
      )}

      {!isAccountRoute && <ProfileMatches userId={id} seasonId={seasonId} roundNumber={roundNumber} />}

      <SelectSeasonModal />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  stats: {
    marginTop: theme.dimension.core[150],
    marginBottom: theme.dimension.core[50],
    gap: theme.dimension.core[50],

    _web: {
      width: "100%",
      maxWidth: theme.dimension.page.maxWidth,
      marginHorizontal: "auto",
    },
  },
  accountControls: {
    justifyContent: "flex-end",
    alignItems: "center",
    gap: theme.spacing.core[150],
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingTop: theme.spacing.core[100],
  },
  membershipCta: {
    marginTop: theme.dimension.core[150],
    _web: {
      width: "100%",
      maxWidth: theme.dimension.page.maxWidth,
      marginHorizontal: "auto",
    },
  },
}));
