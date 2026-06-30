import { log } from "@/logging";
import { isAndroid } from "@/utils/isIOS";
import { useEffect, useMemo } from "react";
import { useState } from "react";
import { getOfferings } from "./getOfferings";
import { getAvailablePackages } from "./getAvailablePackages";
import { Packages } from "./types";
import { RadioGroupProps, RadioGroupVariant } from "@/components/radioGroup/types";
import { getProductItems } from "./getProductItems";

export const usePackages = () => {
  const [packages, setPackages] = useState<Packages>();
  const [selectedPackage, setSelectedPackage] = useState<string>();
  const [isFetchingPackages, setIsFetchingPackages] = useState(false);

  useEffect(() => {
    const getPackages = async () => {
      setIsFetchingPackages(true);

      try {
        const availablePackages = await getAvailablePackages();

        if (availablePackages.length > 0) {
          setPackages(availablePackages);
          setSelectedPackage(availablePackages[0].identifier);
        }
      } catch (error) {
        log(error);
      } finally {
        setIsFetchingPackages(false);
      }
    };

    getPackages();
  }, []);

  const items: RadioGroupProps<string, RadioGroupVariant.Vertical>["items"] = useMemo(() => getProductItems(packages), [packages]);

  return { packages, selectedPackage, setSelectedPackage, isFetchingPackages, items };
}