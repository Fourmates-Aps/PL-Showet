import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { IconFilled } from "../icon/list";
import { MembersIcon } from "../MembersIcon";
import { Text } from "../text/Text";

export interface ListItemProps {
  id: string | number;
  title?: string;
  description?: string;
  number?: number;
  icon?: "PLKlubben" | IconFilled;
  textIcon?: string;
}

export const ListItem = ({ title, description, number, icon, textIcon }: ListItemProps) => {
  // const shouldDisplayIcon = !!icon;
  // const shouldDisplayNumber = !shouldDisplayIcon && !!number;
  // const shouldDisplayBullet = !icon && !shouldDisplayNumber;
  const shouldDisplayIcon = !!icon;
  const shouldDisplayNumber = !shouldDisplayIcon && !!number;
  const shouldDisplayTextIcon = !shouldDisplayIcon && !!textIcon;
  const shouldDisplayBullet = !icon && !shouldDisplayNumber && !shouldDisplayTextIcon;

  return (
    <View style={styles.container}>
      {/* {shouldDisplayIcon && <Icon name={icon} size={4} color={iconColor} style={styles.icon} />} */}

      {shouldDisplayNumber && (
        <Text variant="bold" align="center" size={4} style={styles.number}>
          {number}.
        </Text>
      )}

      {shouldDisplayIcon && (
        <View style={styles.icon}>
          {icon === "PLKlubben" ? (
            <MembersIcon size="xxs" />
          ) : (
            <Icon variant="filled" name={icon} size="xxs" color={icon === "AlertSquareRounded" ? "attention" : "primary"} />
          )}
        </View>
      )}

      {shouldDisplayTextIcon && (
        <Text variant="bold" align="center" size={4} style={styles.number}>
          {textIcon}
        </Text>
      )}

      {shouldDisplayBullet && (
        <Text variant="bold" align="center" size={4} style={styles.number}>
          ●
        </Text>
      )}

      <View style={styles.textContainer}>
        {!!title && (
          <Text size={4} variant="bold" style={styles.heading}>
            {title}
          </Text>
        )}
        {!!description && <Text style={styles.description}>{description}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: { flexDirection: "row" },
  textContainer: { flexGrow: 1, flexShrink: 1 },
  heading: { marginBottom: 0, marginTop: 0 },
  description: { marginTop: theme.spacing.core[50] },
  icon: {
    marginRight: theme.spacing.core[75],
    marginLeft: theme.spacing.core[75],
    top: 2,
  },
  number: { marginRight: theme.spacing.core[25], width: theme.dimension.icon.s },
  bullet: {
    width: 4,
    height: 4,
    backgroundColor: theme.color.foreground.onTertiary,
    borderRadius: 2,
  },
}));
