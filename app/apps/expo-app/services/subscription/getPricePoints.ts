import { isAndroid } from "@/utils/isIOS";
import { Packages } from "./types";

/* Won't actually be shown, its just for figuring out the best deal */
const placeholderPricing = { lowestPricePerMonth: 99999, highestPricePerMonth: 0 };

const micro = 1000000

export const getPriceFromMicro = (value?: number) => {
  return (value ?? micro) / micro;
}

export const getNativePrice = (value: number | null) => {
  if (isAndroid && value) {
    return Math.round(getPriceFromMicro(value));
  }

  return value ?? 0;
}

/**
 * Get the lowest and highest price per month from packages
 */
export const getPricePoints = (packages?: Packages) => {
  if (!packages || packages.length === 0) {
    return placeholderPricing;
  }
  
  return packages.reduce((acc, pkg) => {
    if ("webBillingProduct" in pkg) {
      const price = getPriceFromMicro(pkg.webBillingProduct.defaultSubscriptionOption?.base.pricePerMonth?.amountMicros);

      return {
        lowestPricePerMonth: Math.min(acc.lowestPricePerMonth, price),
        highestPricePerMonth: Math.max(acc.highestPricePerMonth, price),
      };
    } else if ("product" in pkg) {
      return {
        lowestPricePerMonth: Math.min(acc.lowestPricePerMonth, getNativePrice(pkg.product.pricePerMonth)),
        highestPricePerMonth: Math.max(acc.highestPricePerMonth, getNativePrice(pkg.product.pricePerMonth)),
      };
    };

    return acc;
  }, placeholderPricing);
}