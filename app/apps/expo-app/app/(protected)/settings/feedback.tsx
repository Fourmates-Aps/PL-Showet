import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";

export default function Feedback() {
  return (
    <Screen variant="modal">
      {/* {__DEV__ && (
        <PressableText
          align="center"
          onPress={() => dispatch(api.util.invalidateTags(["Fixtures", "Followers", "Following", "Profile", "User"]))}
        >
          Invalidate tags
        </PressableText>
      )} */}
      <Text variant="body">Har du ris, ros eller noget andet på hjertet?</Text>
      <Text variant="body">Vi arbejder konstant på at udivkle PL Showet og vi vil mægtig gerne netop høre din mening.</Text>
    </Screen>
  );
}
