import Purchases from "react-native-purchases";

export const getIsConfigured = async () => await Purchases.isConfigured();