import { isEmailRegistered, signInWithEmail } from "@/auth";
import { useSupabaseSignInSuccess } from "@/auth/useSupabaseSignInSuccess";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { isEveryFieldValid } from "@/components/input/isEveryFieldValid";
import { InputOnChangeValue } from "@/components/input/types";
import { useForm } from "@/components/input/useForm";
import { Link } from "@/components/Link";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { motion } from "@/theme/motion";
import { track } from "@/tracking";
import { isWeb } from "@/utils/isIOS";
import { wait } from "@/utils/wait";
import { router } from "expo-router";
import { useState } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

export default function SignInScreen() {
  const [isAwaitingResponse, setIsAwaitingResponse] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [handleSupabaseSignInSuccess] = useSupabaseSignInSuccess();

  const animatedPasswordContainerOpacity = useSharedValue(isPasswordVisible ? 1 : 0.001);

  const animatedPasswordContainerStyle = useAnimatedStyle(() => ({
    /* zero won't cut it for auto-fill */
    opacity: animatedPasswordContainerOpacity.value ?? 0.001,
    transform: [{ translateY: (animatedPasswordContainerOpacity.value - 1) * -16 }],
  }));

  const showPassword = () => {
    setIsPasswordVisible(true);
    animatedPasswordContainerOpacity.value = withTiming(1, {
      duration: motion.duration.form.inputReveal,
      easing: motion.easing.form.inputReveal,
    });
  };

  const hidePassword = () => {
    setIsPasswordVisible(false);
    animatedPasswordContainerOpacity.value = withTiming(0, {
      duration: motion.duration.form.inputReveal,
      easing: motion.easing.form.inputReveal,
    });
  };

  const handleSubmitEditingEmail = async () => {
    const email = form.field.email;

    if (!email.valid || !email.value || isPasswordVisible) {
      return;
    }

    const userAlreadyExists = await isEmailRegistered(form.field);

    if (userAlreadyExists) {
      (form.ref.current[1] as any)?.focus();
      showPassword();
      return;
    }

    /* Reset password in case it's auto-filled */
    form.field.password.onChangeValue("");

    await wait(200);

    router.navigate(`/auth/register?email=${email.value}`);
  };

  const handleChangePassword = (value: InputOnChangeValue) => {
    if (isPasswordVisible) return;
    if (value.length === 0) return;
    else showPassword();
  };

  const handleEndEditingPassword = (value: string) => {
    if (value.length > 0) return;
    hidePassword();
  };

  const form = useForm({
    config: {
      autoFocus: true,
      autoFocusDelay: 500,
      autoFocusNext: false,
    } as const,
    inputs: [
      {
        type: "email-new",
        required: true,
        name: "email",
        onChangeValue: hidePassword,
        onSubmitEditing: handleSubmitEditingEmail,
      },
      {
        type: "password",
        required: true,
        name: "password",
        onChangeValue: handleChangePassword,
        onEndEditing: handleEndEditingPassword,
      },
    ] as const,
    onSubmit: async (credentials) => {
      if (!isPasswordVisible) {
        handleSubmitEditingEmail();
        return;
      }

      if (isSubmitDisabled) return;

      setIsAwaitingResponse(true);

      try {
        const { session } = await signInWithEmail(credentials);

        if (!session?.user.id) {
          throw new Error(isWeb ? 'Forkert adgangskode. Nulstil evt. din adgangskode ved at trykke "Glemt adgangskode"' : "Forkert adgangskode");
        }

        await handleSupabaseSignInSuccess(session.user.id);
      } catch (error) {
        track("AUTH_SIGNIN_ATTEMPT", {
          success: false,
          method: "email",
          error,
        });

        if (!(error instanceof Error)) {
          showToast({ text: "Der opstod en fejl" });
          return;
        }

        showToast({ text: error.message });
      } finally {
        setIsAwaitingResponse(false);
      }
    },
  });

  const isSubmitDisabled = (isPasswordVisible && !isEveryFieldValid(form.field)) || (!isPasswordVisible && !form.field.email.valid);

  return (
    <Screen scrollEnabled={true} keyboardShouldPersistTaps="handled" variant="modal">
      {/* <Text>{form.input}</Text> */}
      <Text variant="smallTitle">Bliv en del af fællesskabet</Text>

      <Input {...form.field.email} label="Email" returnKeyType={isPasswordVisible ? "next" : "done"} submitBehavior="submit" autoFocus={false} />

      <Animated.View style={animatedPasswordContainerStyle} pointerEvents={isPasswordVisible ? "auto" : "none"}>
        <Input {...form.field.password} label="Password" />
        <Link href={`/auth/recover?email=${form.field.email.value}`}>Glemt adgangskode?</Link>
      </Animated.View>
      <BottomOverlay>
        <Button onPress={form.handleSubmit} variant="primary" disabled={isSubmitDisabled} loading={isAwaitingResponse}>
          Kom i gang
        </Button>
        {/* <Link href="/" align="center" size={3} color="secondary">
          Problemer med at logge ind?
        </Link> */}
      </BottomOverlay>
    </Screen>
  );
}
