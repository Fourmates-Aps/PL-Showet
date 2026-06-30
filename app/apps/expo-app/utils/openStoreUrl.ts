import { config } from "@/config";
import { Linking } from "react-native";
import { isIOS } from "./isIOS";

export const openStoreUrl = () => Linking.openURL(isIOS ? config.appStoreUrl : config.playStoreUrl);