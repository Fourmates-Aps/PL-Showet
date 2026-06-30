import { View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { ListItemProps, ListItem } from "./ListItem";

export interface ListProps extends Pick<ListItemProps, "icon"> {
  items: ListItemProps[];
  style?: ViewStyle;
  type?: "ordered" | "unordered";
}

export const List = ({ items, style, type = "ordered", icon }: ListProps) => (
  <View style={[styles.container, style]}>
    {items.map((item, index) => (
      <ListItem key={item.id} number={type === "ordered" ? index + 1 : undefined} icon={icon} {...item} />
    ))}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  container: {
    marginTop: 0,
    marginBottom: theme.spacing.section.separator,
    maxWidth: "100%",
    gap: theme.spacing.core[25],
  },
}));
