import { FormState, Inputs } from "./types";

export const initializer = <T extends Inputs>(inputs: T): FormState<T> =>
  inputs.reduce(
    (acc, input) => ({
      ...acc,
      [input.name]: {
        value: input.initialValue || "",
        errorMessage: "",
        valid: !input.required,
        onChangeValue: input.onChangeValue,
        onSubmitEditing: input.onSubmitEditing,
        onEndEditing: input.onEndEditing,
      },
    }),
    {} as FormState<T>,
  );
