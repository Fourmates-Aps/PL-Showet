import { events } from "./events";
import { mixpanel as client, Properties } from "@/mixpanel/client";

// export const track = (event: (typeof events)[number], properties: Properties) => client.track(event, properties);
export const track = (event: (typeof events)[number], properties: Properties) => {
  if (__DEV__) return;
  client.track(event, properties);
};

export const initialize = () => {
  if (__DEV__) return;
  client.init();
};

export const identify = (distinctId: string) => client.identify(distinctId);