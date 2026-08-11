import { font } from "@/theme/font";
import { useState } from "react";
import { FocusEvent, TextInput as RNTextInput } from "react-native";
import { StyleSheet, UnistylesRuntime } from "react-native-unistyles";
import { InputBase } from "./InputBase";
import { InputOnEndEditing, InputOnSubmitEditing, TextareaProps } from "./types";

const theme = UnistylesRuntime.getTheme();

export const Textarea = ({
  errorMessage,
  label,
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
}: TextareaProps) => {
  const [isFocused, setIsFocused] = useState(false);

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
      contentStyle={styles.content}
      label={label}
      errorMessage={errorMessage}
      required={required}
      disabled={disabled}
      focused={isFocused}
      style={style}
      accessibilityState={accessibilityState}
    >
      <RNTextInput
        ref={ref}
        onFocus={handleFocus}
        style={styles.input}
        onChangeText={onChangeValue}
        onEndEditing={handleEndEditing}
        onSubmitEditing={handleSubmitEditing}
        selectionColor={theme.color.foreground.input}
        cursorColor={theme.color.foreground.input}
        placeholderTextColor={theme.color.foreground.placeholder}
        maxFontSizeMultiplier={font.multiplier.input}
        value={value}
        multiline
        numberOfLines={6}
        textAlignVertical="top"
        {...props}
      />
    </InputBase>
  );
};

const styles = StyleSheet.create((theme) => ({
  content: {
    height: theme.dimension.core[1200],
  },
  input: {
    fontFamily: theme.font.family.Inter,
    fontSize: theme.font.size[4],
    flexGrow: 1,
    flexBasis: 1,
    height: "100%",
    color: theme.color.foreground.input,
    paddingHorizontal: theme.spacing.form.input.paddingHorizontal,
    paddingVertical: theme.spacing.form.input.paddingVertical,
    boxSizing: "border-box",
    borderRadius: theme.dimension.borderRadius.medium,
    overflow: "hidden",
  },
}));
