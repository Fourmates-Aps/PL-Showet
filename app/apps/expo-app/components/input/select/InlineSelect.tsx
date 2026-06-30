import { Icon } from "@/components/icon/Icon";
import { Pressable } from "@/components/Pressable";
import { useEffect, useRef } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "../../text/Text";
import { SelectRef } from "../types";
import { SelectModal, SelectModalProps } from "./SelectModal";
import { RadioButtonValue } from "@/components/radioGroup/types";

interface InlineSelectProps extends Omit<SelectModalProps, "onSelect" | "ref" | "value"> {
  onSelect: (value: RadioButtonValue) => void;
  style?: StyleProp<ViewStyle>;
  placeholder?: string;
  value?: RadioButtonValue;
}

export const InlineSelect = ({ onSelect, title, style, items, value, ...props }: InlineSelectProps) => {
  const placeholder = props?.placeholder || "Vælg";

  const modalRef = useRef<SelectRef>(null);

  const selectedTitle = items.find((item) => item.value === value)?.title;
  const hasValidData = !!(items && items.length);

  // const handleValueChange = (value?: string | number) => {
  //   if (!value || !onSelect) return;
  //   // if (typeof value !== "string") {
  //   //   console.error("[Select]: Value is not a string", value);
  //   //   return;
  //   // }

  //   onSelect(value);
  // };

  const handlePress = () => {
    modalRef.current?.present();
  };

  useEffect(() => {
    if (!items || items.length === 0 || (value && items.find((item) => item.value === value))) return;

    const newValue = items.at(-1)?.value;

    if (!newValue) return;

    onSelect(newValue);
  }, [items, onSelect, value]);

  if (!hasValidData) return null;

  return (
    <>
      <View>
        <Pressable scale={0.9} onPress={handlePress} style={styles.pressable}>
          {/* {icon && <Icon name={icon} size={3} style={styles.icon} />} */}
          {selectedTitle ? <Text>{selectedTitle}</Text> : <Text color="placeholder">{placeholder}</Text>}
          {/* <View accessible={false} style={formStyles.iconContainer}>
                <Icon name="chevron" size={3} style={styles.arrow} />
              </View> */}
          <Icon name="ChevronDown" size="xs" color="dimmed" style={styles.icon} />
        </Pressable>
      </View>

      <SelectModal
        ref={modalRef}
        onSelect={onSelect}
        value={value}
        title={title}
        // onDismiss={hideSelectModal}
        items={items}
      />
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  icon: {
    // marginRight: Spacing[2],
  },
  arrow: {
    transform: [{ rotate: "-90deg" }],
  },
  text: {
    alignSelf: "center",
  },
  pressable: {
    flexDirection: "row",
    flexGrow: 1,
    paddingHorizontal: theme.spacing.form.input.paddingHorizontal,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.core[25],
  },
  submit: {
    // marginTop: Spacing[5],
  },
}));
