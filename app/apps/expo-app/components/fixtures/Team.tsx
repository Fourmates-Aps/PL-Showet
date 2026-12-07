import { queryClient } from "@/api/client";
import { getFixturesSubmissions, getFixturesSubmissionsQueryKey, Location, useFixturesLatestRound } from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { Text } from "@/components/text/Text";
import { useDispatch, useSelector } from "@/redux";
import { userActions, userSelectors } from "@/redux/user.slice";
import { ClubName, resolveClubCode } from "@/types/club";
import { getClub } from "@/utils/getClub";
import { FixturesMatch } from "@/types/Fixtures";
import { canSubmitGuess } from "@/utils/didMatchStart";
import { didRoundStart } from "@/utils/didRoundStart";
import { isWeb } from "@/utils/isIOS";
import { Direction, setFixturesFocus, setFixturesFocusWeb } from "@/utils/setFixturesFocus";
import { useIsMember } from "@/utils/useUserProfile";
import * as Haptics from "expo-haptics";
import { ReactNode, useRef, useState } from "react";
import { Keyboard, NativeSyntheticEvent, Pressable, TextInput, TextInputKeyPressEventData } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { showToast } from "../Toast";
import { Background } from "./Background";
import { Guess } from "./Guess";
import { Score } from "./Score";

interface TeamProps {
  location: Location;
  match: FixturesMatch;
  guess?: number | null;
  children?: ReactNode;
  index: number;
  userId: string | null;
}

export const Team = ({ location, children, match, index, guess, userId }: TeamProps) => {
  // Resolve UI-only code aliases (e.g. API "CVC" → "COV") for the label, badge and colours.
  const shortName = resolveClubCode(match[location]);
  const isHome = location === Location.HOME;
  const dispatch = useDispatch();
  const isMember = useIsMember();
  const userProfileId = useUserProfileId();
  const isOwnProfile = userProfileId === userId;
  const [isFocused, setIsFocused] = useState(false);
  // Locked for guessing: started, kickoff passed (state can lag), or postponed/TBA.
  const isLocked = !canSubmitGuess(match);
  const isHighlighted = (guess === null || guess === undefined) && index === 0 && !isFocused && isHome && !isLocked && isOwnProfile;
  const shouldDisplayGuessContainer = !isLocked || guess !== null;
  const didDisplayDeleteToast = useSelector(userSelectors.selectDidDisplayDeleteToast);
  const { data: round } = useFixturesLatestRound();

  const inputRef = useRef<TextInput>(null);

  const currentValue = useRef(guess);

  // Unknown/missing codes degrade to a neutral placeholder (see getClub) rather
  // than crashing the whole fixtures render — important on the public web page.
  const setFocusTo = (direction: Direction) => {
    if (isWeb) setFixturesFocusWeb(index, location, direction);
    else setFixturesFocus(direction);
  };

  const handleInput = (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const input = Number(e.nativeEvent.key);
    const value = isNaN(input) ? null : input;

    if (!userProfileId || !isOwnProfile) {
      return;
    }

    const user_id = userProfileId;

    const isNewValueEmpty = value === undefined || value === null;

    /* Deleting */
    if (isNewValueEmpty) {
      /* Deleting on empty field goes back one */
      if (currentValue.current === undefined || currentValue.current === null) {
        setFocusTo("prev");
        return;
      }

      /* Deleting on filled out field shows a toast first time */
      if (!didDisplayDeleteToast) {
        showToast({
          text: "Hey! Det er faktisk ikke nødvendigt at trykke slet før du ændrer dit bud.\nEt nyt nummer overskriver det tidligere!",
          status: "info",
          delay: 500,
          visibilityTime: 6000,
        });
        dispatch(userActions.setDidDisplayDeleteToast());
      }
    }

    const { round_number: roundNumber, season_id: seasonId, id } = match;
    const queryKeyProps = { roundNumber, seasonId, userId: user_id };

    if (!roundNumber || !seasonId) {
      throw new Error(`Missing round round_number or season_id for fixture ${id}`);
    }

    const queryKey = getFixturesSubmissionsQueryKey(queryKeyProps);

    queryClient.cancelQueries({ queryKey });

    queryClient.setQueryData<Awaited<ReturnType<typeof getFixturesSubmissions>>>(queryKey, (draft) => {
      if (!Array.isArray(draft)) {
        throw new Error(`Draft is not an array`);
      }

      if (isNewValueEmpty) {
        return;
      }

      const newData = [...draft];

      const index = newData.findIndex((submission) => submission.match_id === match.id);

      const property = location === Location.HOME ? "home_score" : "away_score";

      if (index === -1 || !newData[index]) {
        newData.push({
          // @ts-expect-error - allow for null
          away_score: null,
          // @ts-expect-error - allow for null
          home_score: null,
          [property]: value,
          match_id: match.id,
          match: {
            starts_at: match.starts_at,
            state: match.state,
            round_number: match.round_number,
            season_id: match.season_id,
          },
          user_id,
          points: 0,
          updated_at: new Date().toISOString(),
        });
      } else {
        const existing = newData[index];
        newData[index] = { ...existing, [property]: value };
      }

      return newData;
    });

    if (isNewValueEmpty) return;

    if (location === Location.AWAY) {
      const fixtures: FixturesMatch[] | undefined = queryClient.getQueryData(["fixtures_matches", match.round_number, match.season_id, userId]);

      const isLastMatch = (fixtures && fixtures.findIndex((f) => f.id === match.id) === fixtures.length - 1) ?? false;

      if (isLastMatch) {
        Keyboard.dismiss();
        return;
      }
    }

    setFocusTo("next");
  };

  const handlePress = async () => {
    if (userId !== userProfileId) {
      return;
    }

    if (didRoundStart(round) && !isMember) {
      showToast({
        text: "Runden er allerede startet.\nBliv en del af PL Klubben for at ændre dit bud helt frem til kampstart",
        status: "error",
        visibilityTime: 6000,
      });
      return;
    }

    if (isLocked) {
      return;
    }

    inputRef.current?.focus();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleFocus = async () => {
    if (isLocked) {
      return;
    }

    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  return (
    <>
      {!isLocked && (
        <TextInput
          ref={inputRef}
          value=""
          style={styles.input}
          onKeyPress={handleInput}
          inputMode="numeric"
          onFocus={handleFocus}
          onBlur={handleBlur}
          id={`${index}-${location}`}
          autoComplete="off"
          autoCorrect={false}
          disableKeyboardShortcuts={true}
          textContentType="oneTimeCode"
        />
      )}
      <Pressable onPress={handlePress} style={styles.container} tabIndex={-1}>
        <Background shortName={shortName} isHome={isHome}>
          <Text variant="fixture" align={isHome ? "left" : "right"} style={[styles.text(shortName), styles.teamName(isHome)]}>
            {shortName}
          </Text>

          {shouldDisplayGuessContainer && (
            <Guess
              location={location}
              isFocused={isFocused}
              value={guess}
              shortName={shortName}
              isHighlighted={isHighlighted}
              isOwnProfile={isOwnProfile}
            />
          )}

          {children}

          <Score match={match} location={location} style={styles.text(shortName)} />
        </Background>
      </Pressable>
    </>
  );
};

export const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    height: theme.dimension.fixtures.height,
  },
  text: (id: string) => ({
    color: getClub(id).colors.foreground,
    lineHeight: theme.dimension.fixtures.height,
    paddingHorizontal: theme.dimension.fixtures.paddingHorizontal,
    fontSize: {
      default: theme.font.size[7],
      xxs: theme.font.size[8],
    } as unknown as number,
  }),
  teamName: (isHome) => ({
    paddingHorizontal: 0,
    [isHome ? "paddingLeft" : "paddingRight"]: theme.dimension.fixtures.paddingHorizontal,
  }),
  input: {
    height: 0,
    width: 0,
    opacity: 0,
    // visibility: "hidden",
    position: "absolute",
  },
}));
