import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { PickerItemProps, PickerProps } from "@react-native-picker/picker";
import { Ref } from "react";
import {
  AccessibilityState,
  NativeSyntheticEvent,
  StyleProp,
  TextInput,
  TextInputEndEditingEventData,
  TextInputProps,
  TextInputSubmitEditingEventData,
  ViewStyle,
} from "react-native";

export interface InputBaseProps {
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  errorMessage?: string;
  label?: string;
  children?: React.ReactNode;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  required?: boolean;
  disabled?: boolean;
  focused?: boolean;
  /** Rendered under the field, e.g. the live password checklist. */
  footer?: React.ReactNode;
}

export type TextInputType =
  | "email"
  | "email-new"
  | "password"
  | "password-new"
  | "given-name"
  | "family-name"
  | "name"
  | "text"
  | "username"
  | "numeric"
  | "year";
export type InputType = TextInputType | "select" | "search" | "textarea";
// export type InputType = TextInputType;

export type InputRef = TextInput | null;
export type SelectRef = BottomSheetModal | null;

type InputEventCallback = { callback?: () => void };
type InputEventCallbackWithValue = { callback?: (value: string) => void };
export type InputOnChangeValue = string;
export type InputOnEndEditing = NativeSyntheticEvent<TextInputEndEditingEventData>;
export type InputOnSubmitEditing = NativeSyntheticEvent<TextInputSubmitEditingEventData>;

export type InputChangeEvent<T extends Inputs> = Pick<Input, "type"> & {
  name: T[number]["name"];
  value: InputOnChangeValue;
} & InputEventCallbackWithValue;

export type InputSubmitEvent<T extends Inputs> = Pick<InputChangeEvent<T>, "name" | "value"> & InputEventCallback;
export type InputValidation = Pick<Input, "type"> & { value: InputOnChangeValue };

export enum FormActionType {
  ON_CHANGE_VALUE = "ON_CHANGE_VALUE",
  ON_END_EDITING_VALUE = "ON_END_EDITING_VALUE",
}

export type FormValue = Record<string, string>;

export type Input = Pick<InputBaseProps, "required" | "disabled"> & {
  name: string;
  type: InputType;
  initialValue?: string;
  onChangeValue?: (value: string) => void;
  onEndEditing?: (value: string) => void;
  onSubmitEditing?: () => void;
};

export type Inputs = readonly Input[];

export type FormConfig = {
  autoFocus?: boolean;
  autoFocusDelay?: number;
  autoFocusNext?: boolean;
};

export type FormProps<T extends Inputs> = {
  inputs: T;
  onSubmit: (values: FormState<T>) => void;
  config?: FormConfig;
};

export type FormState<T extends Inputs> = {
  [K in T[number]["name"]]: InputState & {
    onChangeValue: () => void;
    onSubmitEditing: () => void;
  };
};

export type FormAction<T extends Inputs> = {
  type: FormActionType;
  name: keyof FormState<T>;
  payload: InputState;
};

export type FormActionOnChangeValue<T extends Inputs> = FormAction<T> & {
  type: FormActionType.ON_CHANGE_VALUE;
};

export type FormActionOnEndEditingValue<T extends Inputs> = FormAction<T> & {
  type: FormActionType.ON_END_EDITING_VALUE;
};

// Combine all action types
export type FormActions<T extends Inputs> = FormActionOnChangeValue<T> | FormActionOnEndEditingValue<T>;

// Commented code preserved for reference
// type FormActionResetField = {
//   type: "reset_field";
//   name: string;
// };

// type FormActionResetForm = {
//   type: "reset_form";
// };

export type InputState = Pick<InputBaseProps, "errorMessage"> & {
  value: string;
  valid: boolean;
};

export interface InputProps
  extends Omit<InputBaseProps, "children">,
    Omit<TextInputProps, "style" | "status" | "onChangeText" | "contentStyle"> {
  name: string;
  multiline?: undefined;
  secureTextEntry?: undefined;
  type: InputType;
  /** Whether the current value passes validation — drives the inline valid affirmation. */
  valid?: boolean;
  onEndEditing: (event: InputOnEndEditing) => void;
  onSubmitEditing: (event: InputOnSubmitEditing) => void;
  onChangeValue: (event: InputOnChangeValue) => void;
  ref?: Ref<TextInput>;
}

export interface TextareaProps
  extends Omit<InputBaseProps, "children">,
    Omit<TextInputProps, "style" | "status" | "onChangeText" | "contentStyle"> {
  name: string;
  onEndEditing: (event: InputOnEndEditing) => void;
  onSubmitEditing: (event: InputOnSubmitEditing) => void;
  onChangeValue: (event: InputOnChangeValue) => void;
  ref?: Ref<TextInput>;
}

export type SelectItemProps = Required<Pick<PickerItemProps<string | number>, "label" | "value">>;

export interface SelectProps extends Omit<InputBaseProps, "children" | "contentStyle">, Pick<PickerProps, "testID"> {
  name: string;
  type: InputType;
  ref?: Ref<SelectRef>;
  defaultValue?: SelectItemProps["value"];
  data: SelectItemProps[];
  placeholder?: string;
  onChangeValue: (event: InputOnChangeValue) => void;
}

export type InputPropsByType = {
  [K in InputType]: InputProps;
};

export type FormInputProps<T extends Inputs> = {
  [K in T[number]["name"]]: InputProps & {
    value: string;
    valid: boolean;
    ref: (ref: InputRef | SelectRef) => void;
  };
};
