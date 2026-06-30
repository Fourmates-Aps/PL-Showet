import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import {
  FormActionType,
  FormProps,
  InputChangeEvent,
  InputRef,
  InputSubmitEvent,
  InputOnChangeValue,
  InputOnSubmitEditing,
  InputOnEndEditing,
  Inputs,
  FormState,
  FormInputProps,
  SelectRef,
} from "./types";
import { validate } from "./validations";
import { focus } from "./focus";
import { reducer } from "./reducer";
import { initializer } from "./initializer";
import { defaultPropsByType } from "./defaultProps";
import { motion } from "@/theme/motion";
import { Keyboard } from "react-native";

export const useForm = <T extends Inputs>({ inputs, onSubmit, config }: FormProps<T>) => {
  const [state, dispatch] = useReducer(reducer, inputs, initializer);
  const refs = useRef<(InputRef | SelectRef)[]>([]);

  const { autoFocus, autoFocusDelay = motion.duration.form.autoFocusDelay, autoFocusNext = true } = config || {};

  useEffect(() => {
    if (!autoFocus) return;

    if (refs.current[0] === undefined) {
      console.error("[useForm]: Ref is not assigned\n\n");
      return;
    }

    /**
     * Setting this instead of autoFocus prop
     * since autoFocus prop prevents correct auto-fill
     */
    setTimeout(() => {
      const firstFieldWithoutInitialValue = inputs.findIndex((input) => input.initialValue === undefined) ?? 0;
      focus(refs, firstFieldWithoutInitialValue);
    }, autoFocusDelay);
  }, [refs]);

  const onChangeValue = useCallback(
    ({ type, name, value, callback }: InputChangeEvent<T>) => {
      callback?.(value);

      const { errorMessage, valid } = validate({ type, value });

      dispatch({ type: FormActionType.ON_CHANGE_VALUE, name, payload: { value, errorMessage, valid } });
    },
    [validate, dispatch],
  );

  const onEndEditing = useCallback(
    ({ name, value, type, callback }: InputChangeEvent<T>) => {
      callback?.(value);

      const { errorMessage, valid } = validate({ type, value });

      dispatch({ type: FormActionType.ON_END_EDITING_VALUE, name, payload: { value, errorMessage, valid } });
    },
    [validate, dispatch],
  );

  const onSubmitEditing = useCallback(
    ({ name, callback }: InputSubmitEvent<T>) => {
      callback?.();

      const currentIndex = inputs.findIndex((input) => input.name === name);

      const nextIndex = currentIndex + 1;

      if (nextIndex < inputs.length && autoFocusNext) {
        if (autoFocusNext) focus(refs, nextIndex);

        return;
      }

      handleSubmit();
    },
    [inputs, onSubmit],
  );

  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();

    /* Convert string of number to number */
    // const values = Object.fromEntries(
    //   objectEntries(state).reduce(
    //     (acc, [key, item]) => {
    //       const input = inputs.find((input) => input.name === key);
    //       const value: InputState = input?.type === "numeric" && Number(item.value) ? { ...item, value: Number(item.value) } : item;

    //       acc.push([key, value]);

    //       return acc;
    //     },
    //     [] as [string, InputState][],
    //   ),
    // );

    onSubmit(state as FormState<T>);
  }, [onSubmit, state]);

  const fields = useMemo(
    () =>
      inputs.reduce((acc, { name, type, required, disabled, ...input }, index): FormInputProps<T> => {
        return {
          ...acc,
          [name]: {
            ...defaultPropsByType[type],
            type,
            name,
            value: state[name as keyof FormState<T>].value,
            errorMessage: state[name as keyof FormState<T>].errorMessage,
            valid: state[name as keyof FormState<T>].valid,
            ref: (ref: InputRef) => {
              if (refs.current[index] === null) return;
              refs.current[index] = ref;
            },
            onChangeValue: (value: InputOnChangeValue) =>
              onChangeValue({
                type,
                name,
                value,
                callback: input.onChangeValue,
              }),
            onEndEditing: (event: InputOnEndEditing) =>
              onEndEditing({
                type,
                name,
                value: event.nativeEvent.text,
                callback: input.onEndEditing,
              }),
            onSubmitEditing: (event: InputOnSubmitEditing) =>
              onSubmitEditing({
                name,
                value: event.nativeEvent.text,
                callback: input.onSubmitEditing,
              }),
            returnKeyType: index === inputs.length - 1 || !autoFocusNext ? "done" : "next",
            required,
            disabled,
          },
        };
      }, {} as FormInputProps<T>),
    [inputs, state, refs],
  );

  return { field: fields, onChangeValue, handleSubmit, ref: refs };
};
