import { useProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import { Content } from "@/components/Content";
import { RoundRankings } from "@/components/fixtures/RoundRankings";
import { LifetimeStats } from "@/components/fixtures/stats/LifetimeStats";
import { StatsOverview } from "@/components/fixtures/stats/StatsOverview";
import { ProfileHeader, ProfileHeaderProps } from "@/components/profile/ProfileHeader";
import { Text } from "@/components/text/Text";
import { isIOS, isWeb } from "@/utils/isIOS";
import { useIsMember } from "@/utils/useUserProfile";
import { useSelectRound } from "@/utils/useSelectRound";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { router, useNavigation } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { HeaderButton, HeaderButtons } from "react-navigation-header-buttons";
import { Icon } from "../icon/Icon";
import { ProfileMatches } from "./ProfileMatches";

export function Profile({ id, isAccountRoute }: ProfileHeaderProps) {
  const { isError, data: { public_name } = {} } = useProfile(id);
  const isMember = useIsMember();
  const shouldDisplayRoundRankings = !isWeb && isAccountRoute;
  const navigation = useNavigation();
  const { SelectSeasonHeaderRightButton, SelectSeasonModal, SelectSeasonButton, seasonId } = useSelectSeason({
    shouldSetHeaderRightButton: false,
  });
  const { SelectRound, roundIndex, roundNumber } = useSelectRound({ seasonId, activeOnly: true });

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderButtons preset="stackHeader">
          <SelectSeasonHeaderRightButton />

          {isAccountRoute && (
            <HeaderButton
              title="settings"
              onPress={() => router.navigate("/settings")}
              renderButton={() => <Icon name="Settings" size="xs" style={styles.settingsIcon} />}
            />
          )}
        </HeaderButtons>
      ),
      headerTitle: public_name,
    });
  }, [isAccountRoute, navigation, public_name]);

  return (
    <>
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
  settingsIcon: {
    marginRight: isIOS ? -theme.spacing.page.horizontal : 0,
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
