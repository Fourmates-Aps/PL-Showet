import { useIsMember } from "@/utils/useUserProfile";
import { Message } from "../Message";
import { router } from "expo-router";
import { userActions, userSelectors } from "@/redux/user.slice";
import { useDispatch, useSelector } from "@/redux";
import { useConfig } from "@/utils/useConfig";
import { isWeb } from "@/utils/isIOS";

export const NotificationsNudging = () => {
  const isMember = useIsMember();
  const dispatch = useDispatch();
  const { isNotificationsEnabled } = useConfig();

  const currentTime = new Date().getTime();
  const displayInterval = (isMember ? 28 : 14) * 1000 * 60 * 60 * 24;

  const permission = useSelector(userSelectors.selectNotificationsPermission);
  const dismissed = useSelector(userSelectors.selectNotificationsNudgingDismissed);

  const hasIntervalPassed = dismissed ? currentTime > dismissed + displayInterval : true;
  const shouldDisplayNudging = hasIntervalPassed && !permission?.granted;

  const handlePress = () => {
    router.push("/(protected)/settings/notifications");
  };

  const handleClose = () => {
    setTimeout(() => {
      dispatch(userActions.dismissNotificationsNudging());
    }, 1000);
  };

  if (!shouldDisplayNudging || !isNotificationsEnabled || isWeb) {
    return null;
  }

  return (
    <Message
      status="info"
      title="Nyhed!"
      iconProps={{ name: "Bell", variant: "filled" }}
      buttonProps={{ onPress: handlePress, children: "Bliv påmindet", size: "small" }}
      onClose={handleClose}
    >
      Få påmindelser så du aldrig glemmer at sætte dine Fixtures igen!
    </Message>
  );
};
