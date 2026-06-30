import { FormState, FormActionType, FormActions, Inputs } from "./types";

/*
 * Not fully typed
 */

export function reducer<T extends Inputs>(state: FormState<T>, action: FormActions<T>): FormState<T> {
  switch (action.type) {
    case FormActionType.ON_CHANGE_VALUE: {
      /*
       * Only update the error onChangeValue if it already has an error,
       * otherwise the error would show too early and disrupt/confuse the user
       */
      const errorMessage = state[action.name].errorMessage ? action.payload.errorMessage : "";

      return {
        ...state,
        [action.name]: {
          value: action.payload.value,
          valid: action.payload.valid,
          errorMessage,
        },
      };
    }
    case FormActionType.ON_END_EDITING_VALUE: {
      return {
        ...state,
        [action.name]: {
          ...state[action.name],
          ...action.payload,
        },
      };
    }
    // case "reset_field": {
    //   return {
    //     ...state,
    //     [action.name]: {
    //       value: "",
    //       errorMessage: "",
    //       valid: false,
    //     },
    //   };
    // }
    // case "reset_form": {
    //   return {
    //     name: action.nextName,
    //     age: state.age,
    //   };
    // }
    default: {
      return state;
    }
  }
}
