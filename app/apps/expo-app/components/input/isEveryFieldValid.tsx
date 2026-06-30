import { FormInputProps, Inputs } from "./types";

export const isEveryFieldValid = (inputs: FormInputProps<Inputs>) => {
  return Object.values(inputs).every((input) => !input.required || input.valid);
};
