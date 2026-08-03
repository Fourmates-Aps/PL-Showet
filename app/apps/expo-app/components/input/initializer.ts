import { FormState, Inputs } from "./types";
import { validate } from "./validations";

export const initializer = <T extends Inputs>(inputs: T): FormState<T> =>
  inputs.reduce((acc, input) => {
    /* Validate a supplied initial value up front so a prefilled field (e.g. the
       email carried over from login) counts as valid and doesn't leave a gated
       submit button stuck disabled. Empty fields fall back to required-ness. */
    const initial = input.initialValue
      ? validate({ type: input.type, value: input.initialValue })
      : { valid: !input.required, errorMessage: "" };

    return {
      ...acc,
      [input.name]: {
        value: input.initialValue || "",
        errorMessage: initial.errorMessage ?? "",
        valid: initial.valid,
        onChangeValue: input.onChangeValue,
        onSubmitEditing: input.onSubmitEditing,
        onEndEditing: input.onEndEditing,
      },
    };
  }, {} as FormState<T>);
