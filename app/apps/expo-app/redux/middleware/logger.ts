import { createReduxEnhancer } from "@sentry/react-native";

export const loggerMiddleware = createReduxEnhancer({
  // Optionally pass options listed below
  // actionTransformer: (action) => {
  //   if (action.type === "GOVERNMENT_SECRETS") {
  //     // Return null to not log the action to Sentry
  //     return null;
  //   }
  //   if (action.type === "SET_PASSWORD") {
  //     // Return a transformed action to remove sensitive information
  //     return {
  //       ...action,
  //       password: null,
  //     };
  //   }
  //   return action;
  // },
});