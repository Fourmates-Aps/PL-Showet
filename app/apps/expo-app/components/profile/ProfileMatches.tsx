import { useFixturesMatches } from "@/api/fixtures";
import { Content } from "@/components/Content";
import { Fixture } from "@/components/fixtures/Fixture";
import { RoundRankings } from "@/components/fixtures/RoundRankings";
import { Gradient } from "@/components/Gradient";
import { Message } from "@/components/Message";
import { isWeb } from "@/utils/isIOS";
import { useConfig } from "@/utils/useConfig";
import { useIsMember } from "@/utils/useUserProfile";
import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";

interface ProfileMatchesProps {
  userId: string | null;
  roundNumber?: number;
  seasonId?: string;
}

export const ProfileMatches = ({ userId, roundNumber, seasonId }: ProfileMatchesProps) => {
  const isMember = useIsMember();
  const { shouldDisplayProfileSubmissions } = useConfig();
  const { data = [], isFetched } = useFixturesMatches({ roundNumber, seasonId, userId });

  const fixtures = isMember ? data : data.slice(0, 2);

  return (
    <>
      {isFetched && (
        <>
          {shouldDisplayProfileSubmissions && fixtures.length > 0 && (
            <>
              <Content style={styles.content(isMember)}>
                {fixtures.map((fixture) => (
                  <Fixture key={fixture.id} match={fixture} userId={userId} />
                ))}

                {!isMember && <Gradient.BottomOverlay style={styles.gradient} />}
              </Content>

              {!isMember && fixtures.length > 0 && (
                <Message
                  status="info"
                  title="Begrænset adgang"
                  iconProps={{ name: "Lock" }}
                  buttonProps={{ children: "Se fuld profil", onPress: () => router.push("/member") }}
                >
                  Medlemmer af PL Klubben kan se andre spilleres stats og bud for kampe så snart de er startet
                </Message>
              )}
            </>
          )}

          {!isWeb && isMember && <RoundRankings userId={userId} seasonId={seasonId} />}
        </>
      )}
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  content: (isMember: boolean) => ({
    opacity: !isMember ? 0.6 : 1,
  }),
  gradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: theme.dimension.core[1200],
  },
  title: {
    marginBottom: theme.spacing.core[100],
  },
}));
