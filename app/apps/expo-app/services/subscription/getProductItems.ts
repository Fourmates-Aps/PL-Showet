import { RadioGroupElement, RadioGroupVariant } from "@/components/radioGroup/types";
import { getNativePrice, getPriceFromMicro, getPricePoints } from "./getPricePoints";
import { Packages } from "./types";
import { isAndroid } from "@/utils/isIOS";

type ProductItem = RadioGroupElement<string, RadioGroupVariant.Vertical>;

const roundToNearest5 = (value: number) => {
  return Math.round(value / 5) * 5;
}

const getProductItemTitle = (title: string) => {
  if (isAndroid && title.includes("Måned")) {
    return "Månedlig";
  }
  if (isAndroid && title.includes("Årlig")) {
    return "Årlig";
  }

  return title;
}



export const getProductItems = (packages?: Packages) => {
  const { lowestPricePerMonth, highestPricePerMonth } = getPricePoints(packages);
  
  return packages?.reduce((acc, pkg) => {
    if ("webBillingProduct" in pkg) {
      const product = pkg.webBillingProduct;
      
      const price = product.defaultSubscriptionOption?.base.pricePerMonth;
      const pricePerMonth = getPriceFromMicro(price?.amountMicros);
      const currency = price?.currency;
      
      const discountAmount = roundToNearest5((1 - pricePerMonth / highestPricePerMonth) * 100);
      const discount = discountAmount > 10 ? `Spar over ${discountAmount}%` : undefined;
      const bestDeal = lowestPricePerMonth === pricePerMonth ? "Bedste deal" : undefined;

      const headline = bestDeal && discount ? [bestDeal, discount].join(" – ") : undefined;
      const isDKK = currency === "DKK";

      const totalAmount = Math.round(getPriceFromMicro(product.price?.amountMicros));
      const monthlyAmount = Math.round(pricePerMonth);
      // Monthly plans bill exactly what they cost per month; anything else is billed for a longer period (yearly).
      const isYearly = totalAmount !== monthlyAmount;
      const monthlyPrice = isDKK && pricePerMonth ? `${monthlyAmount} kr.` : price?.formattedPrice;
      const totalPrice = isDKK ? `${totalAmount},-` : product.price.formattedPrice;

      const item: ProductItem = {
        value: pkg.identifier,
        title: isYearly ? "Årlig" : "Månedlig",
        description: `Total: ${totalPrice} (${isYearly ? "betales årligt" : "betales månedligt"})`,
        extra: monthlyPrice,
        headline,
      }

      return [...acc, item];
    } else if ("product" in pkg) {
      const product = pkg.product;

      const pricePerMonth = getNativePrice(product.pricePerMonth);

      const discountAmount = roundToNearest5((1 - pricePerMonth / highestPricePerMonth) * 100);
      const discount = discountAmount > 10 ? `Spar over ${discountAmount}%` : undefined;
      const bestDeal = lowestPricePerMonth === pricePerMonth ? "Bedste deal" : undefined;

      const headline = bestDeal || discount ? [bestDeal, discount].join(" – ") : undefined;
      const isDKK = product.currencyCode === "DKK";

      const monthlyPrice = isDKK && pricePerMonth ? `${Math.round(pricePerMonth)} kr.` : product.pricePerMonthString;
      const totalPrice = isDKK ? `${Math.round(product.price)} kr.` : product.priceString;

      const item: ProductItem = {
        value: pkg.identifier,
        title: getProductItemTitle(product.title),
        description: `Total: ${totalPrice}`,
        extra: `${monthlyPrice} / mdr`,
        headline,
      }
      return [
        ...acc,
        item
      ];
    }

    return acc;
  }, [] as RadioGroupElement<string, RadioGroupVariant.Vertical>[]) ?? [];
}