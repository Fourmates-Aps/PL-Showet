import { font } from "@/theme/font";
import { wait } from "@/utils/wait";
import { useState } from "react";
import { FocusEvent, TextInput as RNTextInput } from "react-native";
import { StyleSheet, UnistylesRuntime } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { Icon } from "../icon/Icon";
import { InputBase } from "./InputBase";
import { InputOnEndEditing, InputOnSubmitEditing, InputProps } from "./types";

const theme = UnistylesRuntime.getTheme();

export const Input = ({
  errorMessage,
  label,
  type,
  style,
  onChangeValue,
  onEndEditing,
  onSubmitEditing,
  onFocus,
  value,
  required,
  disabled,
  ref,
  ...props
}: InputProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isPasswordType = ["password", "password-new"].includes(type);

  const toggleIsPasswordVisible = () => {
    if (!isPasswordVisible) {
      showPassword();
    } else {
      setIsPasswordVisible(false);
    }
  };

  const showPassword = async () => {
    setIsPasswordVisible(true);
    await wait(1500);
    setIsPasswordVisible(false);
  };

  const handleFocus = (e: FocusEvent) => {
    if (typeof onFocus === "function") onFocus(e);

    setIsFocused(true);
  };

  const handleEndEditing = (e: InputOnEndEditing) => {
    if (isPasswordType) setIsPasswordVisible(false);

    onEndEditing(e);

    setIsFocused(false);
  };

  const handleSubmitEditing = (e: InputOnSubmitEditing) => {
    if (isPasswordType) setIsPasswordVisible(false);

    onSubmitEditing(e);

    setIsFocused(false);
  };

  const accessibilityState = {
    selected: isFocused,
    disabled,
  };

  return (
    <InputBase
      label={label}
      errorMessage={errorMessage}
      required={required}
      disabled={disabled}
      focused={isFocused}
      style={style}
      // onExplanationButtonPress={onExplanationButtonPress}
      accessibilityState={accessibilityState}
    >
      <RNTextInput
        ref={ref}
        // style={formStyles.input}
        onFocus={handleFocus}
        style={styles.input}
        onChangeText={onChangeValue}
        onEndEditing={handleEndEditing}
        onSubmitEditing={handleSubmitEditing}
        selectionColor={theme.color.foreground.input}
        cursorColor={theme.color.foreground.input}
        placeholderTextColor={theme.color.foreground.placeholder}
        secureTextEntry={isPasswordType && !isPasswordVisible}
        maxFontSizeMultiplier={font.multiplier.input}
        value={value}
        {...props}
      />

      {isPasswordType && !!value && value.length > 0 && (
        <Pressable onPress={toggleIsPasswordVisible} style={styles.eyeContainer}>
          <Icon name={isPasswordVisible ? "EyeClosed" : "Eye"} size="xs" color="input" />
        </Pressable>
      )}
    </InputBase>
  );
};

const styles = StyleSheet.create((theme) => ({
  input: {
    fontFamily: theme.font.family.Lato,
    fontSize: theme.font.size[4],
    flexGrow: 1,
    flexBasis: 1,
    height: "100%",
    color: theme.color.foreground.input,
    paddingHorizontal: theme.spacing.form.input.paddingHorizontal,
    borderRadius: theme.dimension.borderRadius.medium,
    overflow: "hidden",
  },
  eyeContainer: {
    marginHorizontal: theme.spacing.form.input.paddingHorizontal,
  },
}));
