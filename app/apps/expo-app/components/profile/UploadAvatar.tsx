import { useUpdateUserProfile, useUserProfile } from "@/api/profile";
import { Pressable } from "@/components/Pressable";
import { log } from "@/logging";
import { useDispatch } from "@/redux";
import { uploadImage } from "@/storage";
import { Bucket } from "@/storage/types";
import { supabase } from "@/supabase/client"; // eslint-disable-line no-restricted-imports
import { useBooleanState } from "@/utils/useBooleanState";
import * as ImagePicker from "expo-image-picker";
import { useCallback } from "react";
import { ActivityIndicator, Image, StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Gradient } from "../Gradient";
import { Icon } from "../icon/Icon";

interface UploadAvatarProps {
  style?: StyleProp<ViewStyle>;
  image?: string | null;
  isLoading: boolean;
  pickImage: () => Promise<void>;
  /** "gold" fills the picker with the platform gold instead of the purple primary
   *  gradient — used on the branded auth flow. */
  variant?: "primary" | "gold";
}

export const useUploadAvatar = () => {
  const dispatch = useDispatch();
  const { data } = useUserProfile();
  const [isLoading, showLoading, hideLoading] = useBooleanState(false);
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();

  const pickImage = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
        base64: true,
      });

      showLoading();

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];

      if (!asset) {
        throw new Error("No image selected");
      }

      const session = await supabase.auth.getSession();

      if (session.error || !session.data.session?.user) {
        throw new Error("Kunne ikke hente session");
      }

      const { id } = session.data.session.user;

      const path = `${id}/${Date.now()}.jpg`;

      const uploadImageResult = await uploadImage({ bucket: Bucket.Avatars, path, asset });

      if (!uploadImageResult) {
        throw new Error("Did not receive full path");
      }

      const avatar_url = `https://cbcjdibvxujfpdkqnpsz.supabase.co/storage/v1/object/public/avatars/${path}`;

      await updateUserProfile({ avatar_url });
    } catch (error) {
      log("Fejl ved upload af avatar", { error });
    } finally {
      hideLoading();
    }
  }, [dispatch, hideLoading]);

  return { avatar: data?.avatar_url, isLoading, pickImage };
};

export const UploadAvatar = ({ style, isLoading, pickImage, image: avatar, variant = "primary" }: UploadAvatarProps) => {
  const gold = variant === "gold";
  return (
    <Pressable onPress={pickImage} style={[styles.container, gold && styles.containerGold, style]} containerStyle={styles.outer}>
      {gold ? (
        <View style={[StyleSheet.absoluteFill, styles.goldFill]} pointerEvents="none" />
      ) : (
        <Gradient.ButtonPrimary style={StyleSheet.absoluteFill} pointerEvents="none" />
      )}

      <View style={styles.content}>
        {avatar && <Image source={{ uri: avatar }} style={styles.avatar} />}
        {!avatar && !isLoading && (gold ? <Icon name="CameraUp" size="xl" color="onAccent" /> : <Icon name="CameraUp" size="xl" />)}
        {isLoading && <ActivityIndicator size="large" color={gold ? "#0D0013" : "purple-100"} style={StyleSheet.absoluteFill} />}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  outer: {
    borderRadius: theme.dimension.borderRadius.round,
    overflow: "hidden",

    _web: {
      borderRadius: 0,
      overflow: "visible",
    },
  },
  container: {
    width: theme.dimension.avatar.xxl,
    height: theme.dimension.avatar.xxl,
    backgroundColor: theme.color.background.secondary,
    justifyContent: "center",
    alignItems: "center",

    _web: {
      borderRadius: theme.dimension.borderRadius.round,
      overflow: "hidden",
    },
    // boxShadow: `0 -6px 10px ${core["neutral-400"]}55 inset, 0 2px 5px #ffffff99 inset, 0 1px 0px 0 rgba(0, 0, 0, 0.05), 0 1px 3px 0 ${core["neutral-600"]}11, 0 4px 8px 0 ${core["neutral-500"]}33`,
  },
  containerGold: {
    borderWidth: 2,
    borderColor: "rgba(208,174,85,0.55)",
    _web: { boxShadow: "0 0 40px rgba(208,174,85,0.35)" as unknown as undefined },
  },
  goldFill: {
    backgroundColor: "#D0AE55",
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: theme.dimension.avatar.xxl,
    height: theme.dimension.avatar.xxl,
  },
}));
