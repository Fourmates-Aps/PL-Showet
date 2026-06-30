import { spacing } from "@/theme/spacing";
import { TouchableOpacity } from "@gorhom/bottom-sheet";
import { Icon } from "./icon/Icon";

export const DrawerButton = ({ onPress }: { onPress: () => void }) => {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={{ marginLeft: spacing.page.horizontal }}>
      <Icon name="Menu2" variant="outline" color="primary" />
    </TouchableOpacity>
  );
};
