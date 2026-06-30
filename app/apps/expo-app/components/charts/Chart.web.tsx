import { WithSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { version } from "canvaskit-wasm/package.json";
import { ComponentProps } from "react";
import { LoadingPrimaryLarge } from "../Loading";
import CartesianChart from "./CartesianChart";

type ChartProps = ComponentProps<typeof CartesianChart>;

export const Chart = (props: ChartProps) => (
  <WithSkiaWeb
    opts={{ locateFile: (file) => `https://cdn.jsdelivr.net/npm/canvaskit-wasm@${version}/bin/full/${file}` }}
    getComponent={() => import("@/components/charts/CartesianChart")}
    fallback={<LoadingPrimaryLarge />}
    {...(props as any)}
  />
);
