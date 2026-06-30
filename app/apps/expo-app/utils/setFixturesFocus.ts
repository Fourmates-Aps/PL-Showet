import { Location } from "@/api/fixtures";
import { KeyboardController } from "react-native-keyboard-controller";

export type Direction = "prev" | "next";

export const setFixturesFocus = (direction: Direction) => {
  if (direction === "prev") {
    KeyboardController.setFocusTo("prev");
  } else {
    KeyboardController.setFocusTo("next");
  }
}

export const setFixturesFocusWeb = (currentIndex: number, currentLocation: Location, direction: Direction) => {

  const newLocation = currentLocation === Location.HOME ? Location.AWAY : Location.HOME;

  if (direction === "prev") {
    const newIndex = currentLocation === Location.HOME ? currentIndex - 1 : currentIndex;

    const elementToFocusId = `${newIndex}-${newLocation}`;

    document.getElementById(elementToFocusId)?.focus();
  } else {
    const newIndex = currentLocation === Location.HOME ? currentIndex : currentIndex + 1;

    const elementToFocusId = `${newIndex}-${newLocation}`;

    document.getElementById(elementToFocusId)?.focus();
  }
}