import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { UploadAvatar, useUploadAvatar } from "@/components/profile/UploadAvatar";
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
    <AuthScreen
      scrollEnabled={false}
      action={
        <View style={styles.actions}>
          <Button onPress={handlePrimaryButtonPress} variant="gold">
            {image ? "Fortsæt" : "Upload"}
          </Button>
          {!image && (
            <PressableText align="center" onPress={handleContinue} style={styles.skipLink}>
              Fortsæt uden billede
            </PressableText>
          )}
        </View>
      }
    >
      <AuthHeader eyebrow="Sidste trin" title="Vis dit ansigt" subtitle="Upload et profilbillede og vis, hvem du hepper på." />
      <View style={styles.content}>
        <UploadAvatar image={image} isLoading={isLoading} pickImage={pickImage} variant="gold" />
      </View>
    </AuthScreen>
  );
};

const styles = StyleSheet.create((theme) => ({
  content: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: theme.spacing.core[300],
  },
  actions: {
    width: "100%",
    gap: theme.spacing.core[150],
  },
  skipLink: {
    marginTop: theme.spacing.core[50],
  },
}));

export default UploadPhoto;
