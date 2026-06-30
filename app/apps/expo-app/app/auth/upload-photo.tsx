import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { TOTAL_DURATION } from "@/components/onboarding/Universe";
import { UploadAvatar, useUploadAvatar } from "@/components/profile/UploadAvatar";
import { RevealText } from "@/components/Reveal";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { useDispatch } from "@/redux";
import { userActions } from "@/redux/user.slice";
import { track } from "@/tracking";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const UploadPhoto = () => {
  const dispatch = useDispatch();
  const { pickImage, avatar, isLoading } = useUploadAvatar();

  const image = typeof avatar === "string" && avatar.includes("plshowet.dk") ? null : avatar;

  const handlePrimaryButtonPress = () => {
    if (image) handleContinue();
    else pickImage();
  };

  const handleContinue = () => {
    track("ONBOARDING_UPLOAD_AVATAR", {
      did_upload: !!image,
    });
    dispatch(userActions.setDidCompleteOnboarding());
  };

  return (
    <Screen contentContainerStyle={styles.screen} scrollEnabled={false} variant="modal">
      <RevealText delay={TOTAL_DURATION} textProps={{ align: "center", variant: "bold" }}>
        {["Upload et profilbillede", "og vis hvordan du støtter dit hold"]}
      </RevealText>
      <View style={styles.content}>
        {/* <Universe /> */}
        <UploadAvatar image={image} isLoading={isLoading} pickImage={pickImage} />
      </View>

      <BottomOverlay>
        <Button onPress={handlePrimaryButtonPress}>{image ? "Fortsæt" : "Upload"}</Button>
        {!image && (
          <PressableText align="center" onPress={handleContinue}>
            Fortsæt uden billede
          </PressableText>
        )}
      </BottomOverlay>
    </Screen>
  );
};

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingTop: theme.spacing.core[250],
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
}));

export default UploadPhoto;
