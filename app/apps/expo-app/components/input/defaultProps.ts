import { TextInputProps } from "react-native";
import { InputType } from "./types";
import { PickerItemProps } from "@react-native-picker/picker";

export const defaultPropsByType: Record<InputType, TextInputProps | PickerItemProps> = {
  email: {
    autoCorrect: false,
    autoCapitalize: "none",
    autoComplete: "email",
    keyboardType: "email-address",
    textContentType: "emailAddress",
    placeholder: "email@example.com",
  } as TextInputProps,
  "email-new": {
    autoCorrect: false,
    autoCapitalize: "none",
    autoComplete: "email",
    keyboardType: "email-address",
    textContentType: "emailAddress",
    placeholder: "email@example.com",
  } as TextInputProps,
  username: {
    autoCorrect: false,
    autoCapitalize: "none",
    autoComplete: "email",
    keyboardType: "email-address",
    textContentType: "username",
    placeholder: undefined,
  } as TextInputProps,
  password: {
    autoCorrect: false,
    autoCapitalize: "none",
    autoComplete: "password",
    textContentType: "password",
    placeholder: "••••••••••",
    secureTextEntry: true,
  } as TextInputProps,
  "password-new": {
    autoCorrect: false,
    autoCapitalize: "none",
    autoComplete: "new-password",
    textContentType: "newPassword",
    placeholder: "••••••••••",
    secureTextEntry: true,
  } as TextInputProps,
  "given-name": {
    autoCorrect: false,
    autoCapitalize: "words",
    autoComplete: "given-name",
    textContentType: "givenName",
    placeholder: "Harmony",
  } as TextInputProps,
  "family-name": {
    autoCorrect: false,
    autoCapitalize: "words",
    autoComplete: "family-name",
    textContentType: "familyName",
    placeholder: "Jackson",
  } as TextInputProps,
  name: {
    autoCorrect: false,
    autoCapitalize: "words",
    autoComplete: "name",
    textContentType: "name",
    placeholder: "Jens Jensen",
  } as TextInputProps,
  text: {
    autoCorrect: false,
    autoComplete: "off",
    placeholder: undefined,
  } as TextInputProps,
  numeric: {
    autoCorrect: false,
    autoComplete: "off",
    keyboardType: "number-pad",
    placeholder: undefined,
  } as TextInputProps,
  select: {} as PickerItemProps,
  textarea: {} as TextInputProps,
  search: {
    autoCorrect: false,
    autoComplete: "off",
    placeholder: undefined,
    keyboardType: "web-search",
    returnKeyType: "search",
    enterKeyHint: "search",
    inputMode: "search",
  } as TextInputProps,
} as const;
