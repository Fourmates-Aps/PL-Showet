import { useRef, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { UnistylesRuntime } from "react-native-unistyles";
import { Text } from "../../text/Text";
import { InputBase } from "../InputBase";
import { SelectProps, SelectRef } from "../types";
import { SelectModal } from "./SelectModal";

const theme = UnistylesRuntime.getTheme();

export const Select = ({ label, onChangeValue, style, data, defaultValue, ...props }: SelectProps) => {
  const placeholder = props?.placeholder || "Vælg";

  const modalRef = useRef<SelectRef>(null);

  const [selectedValue, setSelectedValue] = useState(defaultValue);

  const selectedText = data.find((item) => item.value === selectedValue)?.label;
  const hasValidData = !!(data && data.length);

  const handleValueChange = (value?: string | number) => {
    if (!value) return;
    if (typeof value !== "string") {
      console.error("[Select]: Value is not a string", value);
      return;
    }

    setSelectedValue(value);
    setImmediate(() => onChangeValue(value));
  };

  const selectSeason = (value) => {
    if (!seasons || typeof value !== "string") return;

    if (!seasons.find((season) => season.value === value)) {
      setSelectedSeasonId(value);
      return;
    }

    setSelectedSeasonId(value);
  };

  const handlePress = () => {
    modalRef.current?.present();
  };

  if (!hasValidData) return null;

  return (
    <>
      <InputBase label={label} style={style} {...props}>
        <TouchableOpacity accessible={false} activeOpacity={0.65} onPress={handlePress} style={styles.pressable}>
          {/* {icon && <Icon name={icon} size={3} style={styles.icon} />} */}
          <View>{selectedText ? <Text style={{ lineHeight: 40 }}>{selectedText}</Text> : <Text color="placeholder">{placeholder}</Text>}</View>
          {/* <View accessible={false} style={formStyles.iconContainer}>
            <Icon name="chevron" size={3} style={styles.arrow} />
          </View> */}
        </TouchableOpacity>
      </InputBase>

      <SelectModal
        ref={modalRef}
        onSelect={}
        // title={label}
        // onDismiss={hideSelectModal}
        items={items}
      />
    </>
  );
};

const styles = StyleSheet.create({
  icon: {
    alignSelf: "center",
    // marginRight: Spacing[2],
  },
  arrow: {
    transform: [{ rotate: "-90deg" }],
  },
  pressable: {
    flexDirection: "row",
    height: "100%",
    flexGrow: 1,
    paddingHorizontal: theme.spacing.form.input.paddingHorizontal,
  },
  submit: {
    // marginTop: Spacing[5],
  },
});
