import { font } from "@/theme/font";
import { useState } from "react";
import { FocusEvent, TextInput as RNTextInput, View } from "react-native";
import { StyleSheet, UnistylesRuntime } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { Icon } from "../icon/Icon";
import { InputBase } from "./InputBase";
import { PasswordRequirements } from "./PasswordRequirements";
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
  valid,
  ref,
  ...props
}: InputProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isPasswordType = ["password", "password-new"].includes(type);
  /* Only when SETTING a password. On login the user is typing one they already
     have, and listing rules at them there would be noise.

     Appears as soon as the field is touched and stays while it holds a value, so
     the rules arrive with the first keystroke rather than sitting on the form
     before the user has got to it. */
  const showRequirements = type === "password-new" && (isFocused || !!value);
  /* Affirm a completed field once it passes validation. Password fields keep the
     eye toggle in the trailing slot instead, so they opt out. */
  const showValidCheck = !isPasswordType && !!valid && !errorMessage && !!value && value.length > 0;

  /* Plain persistent toggle: reveal stays until the user taps the eye again. */
  const toggleIsPasswordVisible = () => setIsPasswordVisible((visible) => !visible);

  const handleFocus = (e: FocusEvent) => {
    if (typeof onFocus === "function") onFocus(e);

    setIsFocused(true);
  };

  const handleEndEditing = (e: InputOnEndEditing) => {
    onEndEditing(e);

    setIsFocused(false);
  };

  const handleSubmitEditing = (e: InputOnSubmitEditing) => {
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
      footer={showRequirements ? <PasswordRequirements value={value ?? ""} /> : undefined}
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
        selectionColor={theme.color.foreground.secondary}
        cursorColor={theme.color.foreground.primary}
        placeholderTextColor={theme.color.foreground.placeholder}
        maxFontSizeMultiplier={font.multiplier.input}
        value={value}
        {...props}
        /* Must come after {...props}: defaultPropsByType hard-codes
           secureTextEntry:true for password fields, so the toggle only takes
           effect when the computed value wins the spread. */
        secureTextEntry={isPasswordType && !isPasswordVisible}
      />

      {isPasswordType && !!value && value.length > 0 && (
        <Pressable onPress={toggleIsPasswordVisible} style={styles.eyeContainer}>
          <Icon name={isPasswordVisible ? "EyeClosed" : "Eye"} size="xs" color="tertiary" />
        </Pressable>
      )}

      {showValidCheck && (
        <View style={styles.validContainer}>
          <Icon name="Check" size="xs" color="success" strokeWidth={2.4} />
        </View>
      )}
    </InputBase>
  );
};

const styles = StyleSheet.create((theme) => ({
  input: {
    fontFamily: theme.font.family.Inter,
    fontSize: theme.font.size[4],
    flexGrow: 1,
    flexBasis: 1,
    height: "100%",
    color: theme.color.foreground.primary,
    paddingHorizontal: theme.spacing.core[100],
    borderRadius: theme.dimension.borderRadius.medium,
    overflow: "hidden",
  },
  eyeContainer: {
    marginHorizontal: theme.spacing.form.input.paddingHorizontal,
  },
  validContainer: {
    marginHorizontal: theme.spacing.form.input.paddingHorizontal,
  },
}));
