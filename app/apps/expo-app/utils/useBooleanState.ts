import { useState } from "react";

export const useBooleanState = (initialValue: boolean): [boolean, () => void, () => void] => {
  const [value, setValue] = useState(initialValue);

  return [value, () => setValue(true), () => setValue(false)];
};
