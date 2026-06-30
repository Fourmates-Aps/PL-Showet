import React from "react";
import { ViewStyle } from "react-native";
import { IconProps } from "../icon/Icon";

export type RadioButtonValue = string | number;
export type RadioButtonVerticalHeadline<Variant extends RadioGroupVariant> = Variant extends RadioGroupVariant.Vertical ? string : never;
export type RadioButtonVerticalExtra<Variant extends RadioGroupVariant> = Variant extends RadioGroupVariant.Vertical | RadioGroupVariant.List ? string : never;
export type RadioButtonCheckboxIcon<Variant extends RadioGroupVariant> = Variant extends RadioGroupVariant.Checkbox ? IconProps["name"] : never;

export enum RadioGroupVariant {
  Vertical = "vertical",
  Horizontal = "horizontal",
  Checkbox = "checkbox",
  Segmented = "segmented",
  List = "list",
}

export enum RadioButtonStatus {
  Selected = "selected",
  Unselected = "unselected",
  Disabled = "disabled",
}

export interface RadioButtonProps<ValueType, Variant extends RadioGroupVariant> {
  /**
   * Unique value. Not displayed, but used to identify the button in the group
   */
  value: ValueType;

  /**
   * oneOf: 'selected' | 'unselected' | 'disabled'
   */
  status: RadioButtonStatus;
  title: string;
  description?: string;
  onPress: () => void;
  testID?: string;
  style?: ViewStyle;
  headline?: RadioButtonVerticalHeadline<Variant>;
  extra?: RadioButtonVerticalExtra<Variant>;
  icon?: RadioButtonCheckboxIcon<Variant>;
}

export interface RadioGroupElement<ValueType, Variant extends RadioGroupVariant>
  extends Pick<RadioButtonProps<ValueType, Variant>, "title" | "description" | "testID" | "style" | "headline" | "extra" | "icon"> {
  value: ValueType;
}

export interface RadioGroupProps<ValueType, Variant extends RadioGroupVariant> {
  /**
   * An item must have `value`, `title` and `description` properties.
   */
  items: RadioGroupElement<ValueType, Variant>[];

  /**
   * The selected value
   */
  value?: RadioGroupElement<ValueType, Variant>["value"];

  /**
   * Returns the selected value.
   */
  onSelect: (value: RadioGroupElement<ValueType, Variant>["value"]) => void;

  /**
   * Style for the wrapping container
   */
  containerStyle?: ViewStyle;

  /**
   * Presentation style
   */
  variant: Variant;
}

export type Variants = {
  [Variant in RadioGroupVariant]: <ValueType extends string | number>(props: RadioButtonProps<ValueType, Variant>) => React.JSX.Element;
};
