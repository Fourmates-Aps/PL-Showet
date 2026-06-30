import { Mixpanel } from "mixpanel-react-native";
export { MixpanelProperties as Properties } from "mixpanel-react-native";

const trackAutomaticEvents = false;
const useNative = false;

const mixpanelToken = process.env.EXPO_PUBLIC_MIXPANEL_PROJECT_TOKEN;

if (!mixpanelToken) throw Error("Env values for Mixpanel config missing");

export const mixpanel = new Mixpanel(mixpanelToken, trackAutomaticEvents, useNative);
