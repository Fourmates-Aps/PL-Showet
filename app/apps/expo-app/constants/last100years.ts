import { SelectProps } from "@/components/input/types";

export const last100years = Array.from({ length: 100 }, (_, i) => 2025 - i);
export const last100yearsData: SelectProps["data"] = last100years.map((year) => ({ label: `${year}`, value: year }));
