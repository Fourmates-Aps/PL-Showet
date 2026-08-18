import * as yup from "yup";
import { InputState, InputType, InputValidation } from "./types";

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
    /* Only a NEW password is held to the rules. On login the user is typing a
       password they already have: if it predates these rules (or was set before
       they changed) format-checking it here leaves the sign-in button dead
       forever, with nothing they can type to fix it. The server decides whether
       an existing password is right. */
    case "password-new":
      return validatePassword;
    case "password":
      return null;
    case "given-name":
    case "family-name":
    case "name":
      return validateFullName;
    case "year":
      return validateYear;
    default:
      return null;
  }
};

export const validateName = (value: string) =>
  yup
    .string()
    .min(2, "Navnet skal indeholde mindst 2 tegn")
    .matches(/^[a-zA-ZæøåÆØÅ]+$/, "Navnet må ikke indeholde specialtegn eller tal")
    .validateSync(value);

/* Full name: one or more words of letters (incl. Danish), separated by a single
   space or hyphen. Trailing/leading whitespace is tolerated so a real name typed
   with a stray space doesn't read as an error mid-entry. */
export const validateFullName = (value: string) =>
  yup
    .string()
    .transform((v: string) => (typeof v === "string" ? v.trim() : v))
    .min(2, "Navnet skal indeholde mindst 2 tegn")
    .matches(/^[a-zA-ZæøåÆØÅ]+(?:[ -][a-zA-ZæøåÆØÅ]+)*$/, "Skriv dit navn uden tal eller specialtegn")
    .validateSync(value);

const CURRENT_YEAR = new Date().getFullYear();
const MIN_AGE = 13;

/* Birth year: a real four-digit year, not in the future, old enough to join. */
export const validateYear = (value: string) =>
  yup
    .number()
    .typeError("Skriv et gyldigt årstal, fx 1995")
    .integer("Skriv et gyldigt årstal, fx 1995")
    .min(1900, "Skriv et gyldigt årstal, fx 1995")
    .max(CURRENT_YEAR, "Årstal kan ikke være i fremtiden")
    .test("min-age", `Du skal være mindst ${MIN_AGE} år`, (v) => typeof v === "number" && CURRENT_YEAR - v >= MIN_AGE)
    .validateSync(Number(value));

// export const validateFullName = (value: string) =>
//   yup
//     .string()
//     .matches(/^[a-zA-Z]{4,}(?: [a-zA-Z]+){0,2}$/, "Skriv både for- og efternavn")
//     .validateSync(value);

/* The password rules, as data.
 *
 * These drive BOTH the yup validator below and the live checklist the user sees
 * while typing (components/input/PasswordRequirements.tsx). Keeping one list
 * means the tick marks can never disagree with what actually blocks submission
 * — which was the original complaint: the button stayed dead and nothing on
 * screen said why. */
export const passwordRequirements = [
  { id: "length", label: "Mindst 8 tegn", test: (value: string) => value.length >= 8 },
  { id: "letter", label: "Mindst ét bogstav", test: (value: string) => /[a-zA-Z]/.test(value) },
  { id: "digit", label: "Mindst ét tal", test: (value: string) => /\d/.test(value) },
] as const;

export const validatePassword = (value: string) =>
  yup
    .string()
    .test(
      "password-requirements",
      // Fallback only: the checklist is the real feedback. This shows if a
      // password somehow reaches submission still failing a rule.
      "Adgangskoden opfylder ikke alle krav",
      (v) => typeof v === "string" && passwordRequirements.every((rule) => rule.test(v)),
    )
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
