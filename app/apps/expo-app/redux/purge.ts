import { PURGE } from "redux-persist";
import { ActionReducerMapBuilder } from "@reduxjs/toolkit";

export const purgeReducers = <T>(initialState: T, builder: ActionReducerMapBuilder<T>) => {
  builder.addCase(PURGE, () => {
    return initialState;
  });
};
