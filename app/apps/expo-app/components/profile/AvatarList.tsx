import { useMemo } from "react";
import { Avatar, AvatarProfile } from "../Avatar";
import { Row } from "../Row";
import { StyleSheet } from "react-native-unistyles";
import { page } from "@/theme/dimension/page";
import { breakpoints } from "@/theme/breakpoints";
import { Text } from "../text/Text";

const MAX_AVATARS = page.width > breakpoints.xs ? 6 : 5;

interface AvatarListProps {
  profiles: AvatarProfile[];
}

export function AvatarList({ profiles }: AvatarListProps) {
  const { avatars, surplus } = useMemo(() => {
    const surplus = profiles.length - MAX_AVATARS;
    const avatars = surplus > 0 ? profiles.slice(0, MAX_AVATARS - 1) : profiles;
    return { avatars, surplus };
  }, [profiles, MAX_AVATARS]);

  return (
    <Row style={styles.container}>
      {avatars.map((profile, index) => (
        <Avatar key={profile.id} size="m" profile={profile} shouldDisplayMembersIcon={false} style={[styles.avatar, { zIndex: 10 - index }]} />
      ))}

      {surplus > 0 && (
        <Text variant="bold" size={4} color="tertiary" style={styles.surplus}>
          +{surplus + 1}
        </Text>
      )}
    </Row>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    // paddingLeft: theme.spacing.core[100],
    // flexDirection: "row-reverse",
    alignItems: "center",
  },
  avatar: {
    marginRight: -theme.spacing.core[50],
  },
  surplus: {
    marginLeft: theme.spacing.core[100],
  },
}));
