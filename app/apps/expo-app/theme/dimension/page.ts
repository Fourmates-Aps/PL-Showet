import { Dimensions } from "react-native";
import * as dimension from "./core";

const { width, height } = Dimensions.get("window");

export const page = {
  width,
  height,
  maxWidth: dimension.core[3200],
};
