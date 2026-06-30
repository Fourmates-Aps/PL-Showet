import { dimension } from "../dimension";

export const shadow = {
  input: "0 1px 0px 0 rgba(0, 0, 0, 0.05), 0 1px 3px 0 #3C0A4419",
  button: `0 1px 0px 0 rgba(0, 0, 0, 0.05), 0 1px 3px 0 #3C0A4433, 0 4px 8px 0 #7D298A55`,
  medium: `0 8px ${dimension.core[100]}px #17021C2a`,
  xlarge: `0 8px ${dimension.core[100]}px #17021C4a`,
  navigation: `0 -2px ${dimension.core[200]}px #17021C6A`,
};
