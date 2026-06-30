import { useEffect, useState } from "react";
import { Keyboard, KeyboardEventListener } from "react-native";
import { useSharedValue, withSpring } from "react-native-reanimated";
import { isAndroid, isIOS } from "./isIOS";

export const useKeyboardHeight = () => {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const animatedKeyboardHeight = useSharedValue(0);

  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(isIOS ? "keyboardWillShow" : "keyboardDidShow", handleKeyboardWillShow);
    const keyboardWillHide = Keyboard.addListener(isIOS ? "keyboardWillHide" : "keyboardDidHide", handleKeyboardWillHide);

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  const handleKeyboardWillShow: KeyboardEventListener = (frames) => {
    const height = frames?.endCoordinates?.height;

    if (!height || isAndroid) return;

    setKeyboardHeight(height);

    animatedKeyboardHeight.value = withSpring(height, {
      damping: 12,
      mass: 0.25,
      overshootClamping: true,
    });
  };

  const handleKeyboardWillHide: KeyboardEventListener = () => {
    if (isAndroid) return;

    setKeyboardHeight(0);

    animatedKeyboardHeight.value = withSpring(0, {
      damping: 12,
      mass: 0.25,
      overshootClamping: true,
    });
  };

  return { keyboardHeight, animatedKeyboardHeight };
};
