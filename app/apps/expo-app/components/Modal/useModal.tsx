import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useCallback, useRef } from "react";
import { Keyboard } from "react-native";
import { dismissToast } from "../Toast";

export function useModal() {
  const ref = useRef<BottomSheetModal>(null);

  const showModal = useCallback(() => {
    dismissToast();
    Keyboard.dismiss();
    ref.current?.present();
  }, []);

  const hideModal = useCallback(() => {
    ref.current?.dismiss();
    // return wait(motion.duration.modal.inOut + motion.duration.modal.hideModalDelay);
  }, []);

  return { ref, showModal, hideModal } as const;
}
