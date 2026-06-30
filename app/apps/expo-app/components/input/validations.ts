import * as yup from "yup";
import { InputState, InputType, InputValidation } from "./types";
const passwordPattern = /(?=.*\d)(?=.*[a-z]).{2,}/;

export const validate = ({ type, value }: InputValidation): Pick<InputState, "errorMessage" | "valid"> => {
  try {
    if (value.length === 0) {
      return {
        valid: false,
      };
    }

    const validator = validations(type);

    if (validator) {
      validator(value);
    }

    return {
      errorMessage: "",
      valid: true,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    return {
      errorMessage,
      valid: false,
    };
  }
};

export const validations = (type: InputType) => {
  switch (type) {
    case "email":
    case "email-new":
      return validateEmail;
    case "password":
    case "password-new":
      return validatePassword;
    case "given-name":
    case "family-name":
      return validateName;
    default:
      return null;
  }
};

export const validateName = (value: string) =>
  yup
    .string()
    .min(2, "Navnet skal indeholde mindst 2 tegn")
    .matches(/^[a-zA-Z]+$/, "Navnet må ikke indeholde specialtegn eller tal")
    .validateSync(value);

export const validateFullName = (value: string) =>
  yup
    .string()
    .matches(/^[a-zA-Z]{4,}(?: [a-zA-Z]+){0,2}$/, "Skriv både for- og efternavn")
    .validateSync(value);

export const validatePassword = (value: string) =>
  yup
    .string()
    .min(8, "Adgangskoden skal indeholde mindst 8 tegn")
    .matches(passwordPattern, "Adgangskoden skal indeholde både bogstaver og tal")
    .validateSync(value);

// const validatePassword = useCallback(
//   (text: string) => {
//     const isValidLength = validateLength(text, 8);
//     const isStrongPassword = validatePasswordStrength(text);

//     if (isValidLength && isStrongPassword) return null;

//     return "symphony:validate.password.error";
//   },
//   [t],
// );

export const validateEmail = (value: string) =>
  yup
    .string() //
    .matches(
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
      "Ugyldig email",
    )
    .required("Du skal indtaste en email")
    .validateSync(value);
