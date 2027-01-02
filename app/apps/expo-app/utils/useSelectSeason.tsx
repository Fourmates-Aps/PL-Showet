import { useFixturesSeasons } from "@/api/fixtures";
import { Icon } from "@/components/icon/Icon";
import { SelectModal } from "@/components/input/select/SelectModal";
import { SelectRef } from "@/components/input/types";
import { Pressable } from "@/components/Pressable";
import { RadioButtonValue } from "@/components/radioGroup/types";
import { useNavigation } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { HeaderButton, HeaderButtons } from "react-navigation-header-buttons";

interface UseSelectSeasonProps {
  shouldSetHeaderRightButton?: boolean;
}

export const useSelectSeason = ({ shouldSetHeaderRightButton = true }: UseSelectSeasonProps = {}) => {
  const navigation = useNavigation();
  const { data } = useFixturesSeasons();
  const [pickedSeasonId, setPickedSeasonId] = useState<string | undefined>();
  const modalRef = useRef<SelectRef>(null);

  const seasons = useMemo(
    () =>
      data?.map((season) => ({
        title: season.name,
        value: season.id,
        extra: season.active ? "I gang" : undefined,
      })),
    [data],
  );

  /* Until someone picks a season, follow the newest one. Derived rather than stored,
     so an app that stays open when a new season starts moves along with it. */
  const selectedSeasonId = pickedSeasonId ?? data?.[0]?.id;

  const season = useMemo(() => data?.find((season) => season.id === selectedSeasonId), [seasons, selectedSeasonId]);
  const isSeasonActive = !!season?.active;

  const handlePress = () => {
    modalRef.current?.present();
  };

  const selectSeason = (value: RadioButtonValue) => {
    if (!seasons || typeof value !== "string") return;

    setPickedSeasonId(value);
  };

  const SelectSeasonHeaderRightButton = () => (
    <HeaderButton title="seasons" onPress={handlePress} renderButton={() => <Icon name="CalendarWeek" size="xs" />} />
  );

  const SelectSeasonButton = () => (
    <Pressable onPress={handlePress}>
      <Icon name="CalendarWeek" size="xs" />
    </Pressable>
  );

  const SelectSeasonModal = () => (
    <SelectModal
      ref={modalRef}
      onSelect={selectSeason}
      value={selectedSeasonId}
      title="Vælg sæson"
      // onDismiss={hideSelectModal}
      items={seasons ?? []}
    />
  );

  useEffect(() => {
    if (!shouldSetHeaderRightButton) return;

    navigation.setOptions({
      headerRight: () => (
        <HeaderButtons preset="stackHeader">
          <SelectSeasonHeaderRightButton />
        </HeaderButtons>
      ),
    });
  }, [shouldSetHeaderRightButton]);

  return {
    SelectSeasonHeaderRightButton,
    SelectSeasonModal,
    SelectSeasonButton,
    seasonId: selectedSeasonId,
    season,
    isSeasonActive,
  };
};
