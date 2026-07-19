import { RadioGroup } from "@/components/radioGroup/RadioGroup";
import { RadioButtonValue, RadioGroupProps, RadioGroupVariant } from "@/components/radioGroup/types";
import { RefObject } from "react";
import { Modal, ModalProps } from "../../modal/Modal";
import { SelectRef } from "../types";
import { dimension } from "@/theme/dimension";

export interface SelectModalProps extends Omit<RadioGroupProps<RadioButtonValue, RadioGroupVariant.List>, "variant">, Pick<ModalProps, "title"> {
  ref: RefObject<SelectRef>;
  shouldCloseOnSelect?: boolean;
}

export const SelectModal = ({ ref, items, title, onSelect, value, shouldCloseOnSelect = true }: SelectModalProps) => {
  const handleSelect = (value: RadioButtonValue) => {
    onSelect(value);

    if (shouldCloseOnSelect && ref?.current) {
      ref?.current?.dismiss();
    }
  };
  return (
    <Modal ref={ref} title={title} maxDynamicContentSize={dimension.core[2400]} scrollable>
      <RadioGroup
        variant={RadioGroupVariant.List}
        items={items}
        onSelect={handleSelect}
        value={value}
        // contentContainerStyle={styles.listContainer}
        // indicatorStyle="black"
        // estimatedItemSize={ESTIMATED_ITEM_LENGTH}
        // drawDistance={DRAW_DISTANCE}
        // renderScrollComponent={BottomSheetLegendListScrollable}
      />
    </Modal>
  );
};
