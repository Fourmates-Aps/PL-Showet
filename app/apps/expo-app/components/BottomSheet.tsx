import { BottomSheetBackdrop, BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { ParamListBase, TabNavigationState } from "@react-navigation/native";
import {
  BottomSheetNavigationEventMap,
  BottomSheetNavigationOptions,
  createBottomSheetNavigator,
} from "@th3rdwave/react-navigation-bottom-sheet";
import { withLayoutContext } from "expo-router";

const { Navigator } = createBottomSheetNavigator();

export const BottomSheet = withLayoutContext<
  BottomSheetNavigationOptions,
  typeof Navigator,
  TabNavigationState<ParamListBase>,
  BottomSheetNavigationEventMap
>(Navigator);

export const renderBackdrop = (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />;
